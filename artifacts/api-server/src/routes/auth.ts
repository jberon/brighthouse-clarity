import crypto from 'crypto';

import {
  ExchangeMobileAuthorizationCodeBody,
  ExchangeMobileAuthorizationCodeResponse,
  GetCurrentAuthUserResponse,
  LogoutMobileSessionResponse,
  StartGuestSessionResponse,
} from '@workspace/api-zod';
import { db, usersTable } from '@workspace/db';
import { sql } from 'drizzle-orm';
import { Router, type IRouter, type Request, type Response } from 'express';
import * as oidc from 'openid-client';

import {
  clearSession,
  createSession,
  deleteSession,
  getOidcConfig,
  getSession,
  getSessionId,
  ISSUER_URL,
  SESSION_COOKIE,
  SESSION_TTL,
  type SessionData,
} from '../lib/auth';
import { getEffectiveRole } from '../lib/presenter';

// Comma-separated email allowlist: matching accounts get the presenter role
// (and with it the governance console) on their next login.
function isPresenterEmail(email: unknown): boolean {
  if (typeof email !== 'string' || !email) return false;
  return (process.env.PRESENTER_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

const OIDC_COOKIE_TTL = 10 * 60 * 1000;

const router: IRouter = Router();

function getOrigin(req: Request): string {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host =
    req.headers['x-forwarded-host'] || req.headers['host'] || 'localhost';
  return `${proto}://${host}`;
}

function setSessionCookie(res: Response, sid: string) {
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL,
  });
}

function setOidcCookie(res: Response, name: string, value: string) {
  res.cookie(name, value, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: OIDC_COOKIE_TTL,
  });
}

function getSafeReturnTo(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    // new URL() treats backslashes like forward slashes, so "/\\evil.example"
    // would resolve cross-origin; control chars get stripped the same way.
    value.includes('\\') ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return '/';
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getErrorStatus(
  value: Record<string, unknown>,
): number | string | undefined {
  if (typeof value.status === 'number' || typeof value.status === 'string') {
    return value.status;
  }
  if (
    typeof value.statusCode === 'number' ||
    typeof value.statusCode === 'string'
  ) {
    return value.statusCode;
  }
  return undefined;
}

function getSafeErrorMetadata(error: unknown) {
  if (!isRecord(error)) {
    return { errorName: typeof error };
  }

  const errorStatus = getErrorStatus(error);
  const causeStatus = isRecord(error.cause)
    ? getErrorStatus(error.cause)
    : undefined;

  return {
    errorName: error instanceof Error ? error.name : 'Error',
    errorStatus: errorStatus ?? causeStatus,
  };
}

export async function upsertUser(claims: Record<string, unknown>) {
  const userData = {
    id: claims.sub as string,
    email: (claims.email as string) || null,
    firstName: (claims.first_name as string) || null,
    lastName: (claims.last_name as string) || null,
    profileImageUrl: (claims.profile_image_url || claims.picture) as
      | string
      | null,
  };

  // The email allowlist seeds the presenter role only when the account is
  // first provisioned. After that, the role stored in the database is the
  // single source of truth, so a grant or revocation made in the governance
  // console's Access tab survives the user's next sign-in instead of being
  // silently overwritten by the allowlist.
  const grantPresenter = isPresenterEmail(userData.email);

  const [user] = await db
    .insert(usersTable)
    .values({ ...userData, ...(grantPresenter ? { role: 'presenter' } : {}) })
    .onConflictDoUpdate({
      target: usersTable.id,
      set: {
        ...userData,
        updatedAt: new Date(),
      },
    })
    .returning();
  return user;
}

router.get('/auth/user', async (req: Request, res: Response) => {
  // Role is resolved fresh on every call (not from the session snapshot) so
  // grants/revocations and the sandbox flag take effect immediately.
  const user = req.isAuthenticated()
    ? { ...req.user, role: await getEffectiveRole(req.user.id) }
    : null;
  res.json(GetCurrentAuthUserResponse.parse({ user }));
});

// ---- Guest access controls ------------------------------------------------
// In-memory limiter — enough to stop casual scripting of the open demo
// endpoint without external infrastructure. Resets on server restart.
const GUEST_RATE_WINDOW_MS = 60_000;
const GUEST_RATE_PER_IP = 5;
const GUEST_RATE_GLOBAL = 30;
const guestMintsByIp = new Map<string, number[]>();
let guestMintsGlobal: number[] = [];

function guestRateLimited(ip: string): boolean {
  const cutoff = Date.now() - GUEST_RATE_WINDOW_MS;
  guestMintsGlobal = guestMintsGlobal.filter((t) => t > cutoff);
  const forIp = (guestMintsByIp.get(ip) ?? []).filter((t) => t > cutoff);
  if (guestMintsGlobal.length >= GUEST_RATE_GLOBAL || forIp.length >= GUEST_RATE_PER_IP) {
    guestMintsByIp.set(ip, forIp);
    return true;
  }
  forIp.push(Date.now());
  guestMintsGlobal.push(Date.now());
  guestMintsByIp.set(ip, forIp);
  if (guestMintsByIp.size > 1000) guestMintsByIp.clear();
  return false;
}

// Guests are throwaway: once their session TTL has lapsed, remove the user,
// any sessions, and every owner-scoped world row (discovered dynamically so
// new world tables are covered automatically). Runs opportunistically at most
// once an hour, after the response, never blocking a mint.
let lastGuestCleanupAt = 0;
async function cleanupStaleGuests(): Promise<void> {
  if (Date.now() - lastGuestCleanupAt < 60 * 60 * 1000) return;
  lastGuestCleanupAt = Date.now();
  await db.execute(sql`
    DO $do$
    DECLARE t text; g record;
    BEGIN
      FOR g IN
        SELECT id FROM users
        WHERE id LIKE 'guest-%'
          AND created_at < now() - make_interval(secs => ${sql.raw(String(Math.floor(SESSION_TTL / 1000)))})
      LOOP
        FOR t IN
          SELECT DISTINCT table_name FROM information_schema.columns
          WHERE column_name = 'owner_id' AND table_schema = 'public'
        LOOP
          EXECUTE format('DELETE FROM %I WHERE owner_id = %L', t, g.id);
        END LOOP;
        DELETE FROM sessions WHERE sess->'user'->>'id' = g.id;
        DELETE FROM users WHERE id = g.id;
      END LOOP;
    END $do$;
  `);
}

// Demo-only guest access: mints a real session for a throwaway user so
// evaluators can explore the prototype without OIDC. Guests get the same
// per-owner private synthetic world as signed-in accounts. No tokens are
// issued; the session never needs refresh (no expires_at) and expires with
// the sessions-table TTL like any other session.
router.post('/auth/guest', async (req: Request, res: Response) => {
  if (guestRateLimited(req.ip ?? 'unknown')) {
    res.status(429).json({ error: 'Too many guest sessions started — try again in a minute.' });
    return;
  }

  const guestId = `guest-${crypto.randomBytes(6).toString('hex')}`;
  const dbUser = await upsertUser({
    sub: guestId,
    first_name: 'Guest',
  });

  const sessionData: SessionData = {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      profileImageUrl: dbUser.profileImageUrl,
      role: dbUser.role === 'presenter' ? 'presenter' : 'viewer',
    },
    access_token: '',
  };

  const sid = await createSession(sessionData);
  setSessionCookie(res, sid);
  // The client adopts this user object directly, so return the effective
  // role (sandbox mode makes every guest a presenter). The token lets
  // cookie-less clients (mobile companion) authenticate via Bearer auth.
  res.json(
    StartGuestSessionResponse.parse({
      user: { ...sessionData.user, role: await getEffectiveRole(dbUser.id) },
      token: sid,
    }),
  );

  cleanupStaleGuests().catch((err) => {
    console.error('Stale-guest cleanup failed:', err);
  });
});

router.get('/login', async (req: Request, res: Response) => {
  const config = await getOidcConfig();
  const callbackUrl = `${getOrigin(req)}/api/callback`;

  const returnTo = getSafeReturnTo(req.query.returnTo);

  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const codeVerifier = oidc.randomPKCECodeVerifier();
  const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);

  const redirectTo = oidc.buildAuthorizationUrl(config, {
    redirect_uri: callbackUrl,
    scope: 'openid email profile offline_access',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'login consent',
    state,
    nonce,
  });

  setOidcCookie(res, 'code_verifier', codeVerifier);
  setOidcCookie(res, 'nonce', nonce);
  setOidcCookie(res, 'state', state);
  setOidcCookie(res, 'return_to', returnTo);

  res.redirect(redirectTo.href);
});

// Query params are not validated because the OIDC provider may include
// parameters not expressed in the schema.
router.get('/callback', async (req: Request, res: Response) => {
  const config = await getOidcConfig();
  const callbackUrl = `${getOrigin(req)}/api/callback`;

  const codeVerifier = req.cookies?.code_verifier;
  const nonce = req.cookies?.nonce;
  const expectedState = req.cookies?.state;

  if (!codeVerifier || !expectedState) {
    res.redirect('/api/login');
    return;
  }

  const currentUrl = new URL(
    `${callbackUrl}?${new URL(req.url, `http://${req.headers.host}`).searchParams}`,
  );

  let tokens: oidc.TokenEndpointResponse & oidc.TokenEndpointResponseHelpers;
  try {
    tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: codeVerifier,
      expectedNonce: nonce,
      expectedState,
      idTokenExpected: true,
    });
  } catch {
    res.redirect('/api/login');
    return;
  }

  const returnTo = getSafeReturnTo(req.cookies?.return_to);

  res.clearCookie('code_verifier', { path: '/' });
  res.clearCookie('nonce', { path: '/' });
  res.clearCookie('state', { path: '/' });
  res.clearCookie('return_to', { path: '/' });

  const claims = tokens.claims();
  if (!claims) {
    res.redirect('/api/login');
    return;
  }

  const dbUser = await upsertUser(claims as unknown as Record<string, unknown>);

  const now = Math.floor(Date.now() / 1000);
  const sessionData: SessionData = {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      profileImageUrl: dbUser.profileImageUrl,
      role: dbUser.role === 'presenter' ? 'presenter' : 'viewer',
    },
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: tokens.expiresIn() ? now + tokens.expiresIn()! : claims.exp,
  };

  const sid = await createSession(sessionData);
  setSessionCookie(res, sid);
  res.redirect(returnTo);
});

router.get('/logout', async (req: Request, res: Response) => {
  const origin = getOrigin(req);
  const returnTo = getSafeReturnTo(req.query.returnTo);
  const postLogoutRedirectUrl = new URL(returnTo, `${origin}/`).href;

  const sid = getSessionId(req);
  const session = sid ? await getSession(sid) : null;
  await clearSession(res, sid);

  // Guest sessions have no upstream OIDC session to terminate — bouncing
  // through the provider would only flash a foreign login screen. Redirect
  // with the validated relative path so the target is same-origin by
  // construction.
  if (session?.user?.id?.startsWith('guest-')) {
    res.redirect(returnTo);
    return;
  }

  const config = await getOidcConfig();
  const endSessionUrl = oidc.buildEndSessionUrl(config, {
    client_id: process.env.REPL_ID!,
    post_logout_redirect_uri: postLogoutRedirectUrl,
  });

  res.redirect(endSessionUrl.href);
});

router.post(
  '/mobile-auth/token-exchange',
  async (req: Request, res: Response) => {
    const parsed = ExchangeMobileAuthorizationCodeBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing or invalid required parameters' });
      return;
    }

    const { code, code_verifier, redirect_uri, state, nonce } = parsed.data;

    try {
      const config = await getOidcConfig();

      const callbackUrl = new URL(redirect_uri);
      callbackUrl.searchParams.set('code', code);
      callbackUrl.searchParams.set('state', state);
      callbackUrl.searchParams.set('iss', ISSUER_URL);

      const tokens = await oidc.authorizationCodeGrant(config, callbackUrl, {
        pkceCodeVerifier: code_verifier,
        expectedNonce: nonce ?? undefined,
        expectedState: state,
        idTokenExpected: true,
      });

      const claims = tokens.claims();
      if (!claims) {
        res.status(401).json({ error: 'No claims in ID token' });
        return;
      }

      const dbUser = await upsertUser(
        claims as unknown as Record<string, unknown>,
      );

      const now = Math.floor(Date.now() / 1000);
      const sessionData: SessionData = {
        user: {
          id: dbUser.id,
          email: dbUser.email,
          firstName: dbUser.firstName,
          lastName: dbUser.lastName,
          profileImageUrl: dbUser.profileImageUrl,
          role: dbUser.role === 'presenter' ? 'presenter' : 'viewer',
        },
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: tokens.expiresIn() ? now + tokens.expiresIn()! : claims.exp,
      };

      const sid = await createSession(sessionData);
      res.json(ExchangeMobileAuthorizationCodeResponse.parse({ token: sid }));
    } catch (err) {
      req.log.error(getSafeErrorMetadata(err), 'Mobile token exchange error');
      res.status(500).json({ error: 'Token exchange failed' });
    }
  },
);

router.post('/mobile-auth/logout', async (req: Request, res: Response) => {
  const sid = getSessionId(req);
  if (sid) {
    await deleteSession(sid);
  }
  res.json(LogoutMobileSessionResponse.parse({ success: true }));
});

export default router;
