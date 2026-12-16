/**
 * Regression test for the presenter-role gate on the governance console.
 *
 * Scenarios:
 *   1. Unauthenticated request        → 401
 *   2. Viewer (default role), locked  → 403 with a clear error
 *   3. Presenter, locked              → allowed
 *   4. Viewer, OPEN_ADMIN_SANDBOX=true → allowed (demo sandbox behavior)
 *   5. PRESENTER_EMAILS-style grant: role flipped to presenter in the DB is
 *      honored on the next check
 *   6. Access-tab role management: presenter can list users, grant and revoke
 *      the presenter role, each change writes an audit entry, self-revocation
 *      is refused with 409, unknown users get 404, viewers get 403
 *      In the open demo (OPEN_ADMIN_SANDBOX=true) a viewer sees only their
 *      own account and cannot change any role
 *   7. Revocation is durable: an allowlisted email seeds the presenter role
 *      only on first provisioning — after a revoke, signing in again does NOT
 *      re-grant it
 *   8. Tamper demo start/restore each write exactly one audit entry —
 *      idempotent re-clicks and no-op restores do not duplicate
 *
 * Run: pnpm --filter @workspace/api-server run test:admin-gate
 */
import express, { type Request, type Response } from "express";
import type { Server } from "http";
import { and, desc, eq } from "drizzle-orm";
import { aiAuditEntriesTable, auditEventsTable, db, usersTable } from "@workspace/db";
import { deleteAnchor } from "../lib/clarity/anchorStore";
import { requirePresenter } from "../lib/presenter";
import adminRouter from "../routes/admin";
import { upsertUser } from "../routes/auth";

let failures = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) console.log(`PASS  ${name}`);
  else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function mockReq(userId: string | null): Request {
  return {
    isAuthenticated: () => userId != null,
    user: userId ? { id: userId } : undefined,
  } as unknown as Request;
}

function mockRes() {
  const state: { status?: number; body?: unknown } = {};
  const res = {
    status(code: number) {
      state.status = code;
      return res;
    },
    json(body: unknown) {
      state.body = body;
      return res;
    },
  };
  return { res: res as unknown as Response, state };
}

async function main() {
  const userId = `admin-gate-test-${Date.now()}`;
  await db.insert(usersTable).values({ id: userId, firstName: "Gate", role: "viewer" });

  try {
    delete process.env.OPEN_ADMIN_SANDBOX;

    // 1. Unauthenticated
    {
      const { res, state } = mockRes();
      const out = await requirePresenter(mockReq(null), res);
      check("unauthenticated gets 401", out === null && state.status === 401);
    }

    // 2. Viewer, locked mode
    {
      const { res, state } = mockRes();
      const out = await requirePresenter(mockReq(userId), res);
      const err = (state.body as { error?: string } | undefined)?.error ?? "";
      check(
        "viewer gets 403 with clear error",
        out === null && state.status === 403 && err.includes("presenter"),
        `status=${state.status} error=${err}`,
      );
    }

    // 3. Presenter, locked mode
    await db.update(usersTable).set({ role: "presenter" }).where(eq(usersTable.id, userId));
    {
      const { res, state } = mockRes();
      const out = await requirePresenter(mockReq(userId), res);
      check("presenter is allowed", out === userId && state.status === undefined);
    }

    // 4. Viewer with the open-sandbox flag
    await db.update(usersTable).set({ role: "viewer" }).where(eq(usersTable.id, userId));
    process.env.OPEN_ADMIN_SANDBOX = "true";
    {
      const { res, state } = mockRes();
      const out = await requirePresenter(mockReq(userId), res);
      check("OPEN_ADMIN_SANDBOX=true keeps the sandbox open", out === userId && state.status === undefined);
    }

    // 5. Grant honored fresh (no caching)
    delete process.env.OPEN_ADMIN_SANDBOX;
    {
      const { res } = mockRes();
      const before = await requirePresenter(mockReq(userId), res);
      await db.update(usersTable).set({ role: "presenter" }).where(eq(usersTable.id, userId));
      const { res: res2 } = mockRes();
      const after = await requirePresenter(mockReq(userId), res2);
      check("role change takes effect immediately", before === null && after === userId);
    }

    // 6 & 7. Access-tab role management over the real routes
    await testRoleManagement();
  } finally {
    await db.delete(usersTable).where(eq(usersTable.id, userId));
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("\nAll admin-gate checks passed");
  process.exit(0);
}

/** Mounts the real admin router behind a header-driven fake session. */
async function testRoleManagement() {
  const stamp = Date.now();
  const presenterId = `agt-presenter-${stamp}`;
  const targetId = `agt-target-${stamp}`;
  const allowEmail = `agt-allow-${stamp}@example.com`;

  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    const uid = req.headers["x-test-user"];
    (req as unknown as { isAuthenticated: () => boolean }).isAuthenticated = () =>
      typeof uid === "string" && uid.length > 0;
    if (typeof uid === "string" && uid) {
      (req as unknown as { user: { id: string } }).user = { id: uid };
    }
    next();
  });
  app.use(adminRouter);

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address();
  const base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;
  const call = (path: string, userId: string | null, init?: RequestInit) =>
    fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(userId ? { "x-test-user": userId } : {}),
        ...(init?.headers ?? {}),
      },
    });
  const setRole = (actor: string, target: string, role: string) =>
    call(`/admin/access/users/${target}/role`, actor, {
      method: "POST",
      body: JSON.stringify({ role }),
    });

  const savedAllowlist = process.env.PRESENTER_EMAILS;
  try {
    delete process.env.OPEN_ADMIN_SANDBOX;
    await db.insert(usersTable).values([
      { id: presenterId, firstName: "Access", lastName: "Presenter", role: "presenter" },
      { id: targetId, firstName: "Access", lastName: "Target", role: "viewer" },
    ]);

    // Viewer callers are rejected
    {
      const r = await setRole(targetId, presenterId, "viewer");
      check("role endpoint rejects non-presenters with 403", r.status === 403);
    }

    // Listing shows real accounts with roles
    {
      const r = await call("/admin/access/users", presenterId);
      const body = (await r.json()) as { items: { id: string; role: string; isSelf: boolean }[] };
      const me = body.items.find((u) => u.id === presenterId);
      const tgt = body.items.find((u) => u.id === targetId);
      check(
        "access list shows real users with roles",
        r.status === 200 && me?.role === "presenter" && me.isSelf === true && tgt?.role === "viewer",
      );
    }

    // Grant takes effect and lands in the audit log
    {
      const r = await setRole(presenterId, targetId, "presenter");
      const body = (await r.json()) as { role?: string };
      const [row] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
      const [audit] = await db
        .select()
        .from(auditEventsTable)
        .where(
          and(
            eq(auditEventsTable.ownerId, presenterId),
            eq(auditEventsTable.action, "Presenter role granted"),
          ),
        )
        .orderBy(desc(auditEventsTable.timestamp))
        .limit(1);
      check(
        "grant updates the role and writes an audit entry",
        r.status === 200 && body.role === "presenter" && row?.role === "presenter" && !!audit,
      );
    }

    // Revoke takes effect and lands in the audit log
    {
      const r = await setRole(presenterId, targetId, "viewer");
      const [row] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
      const [audit] = await db
        .select()
        .from(auditEventsTable)
        .where(
          and(
            eq(auditEventsTable.ownerId, presenterId),
            eq(auditEventsTable.action, "Presenter role revoked"),
          ),
        )
        .orderBy(desc(auditEventsTable.timestamp))
        .limit(1);
      check(
        "revoke updates the role and writes an audit entry",
        r.status === 200 && row?.role === "viewer" && !!audit,
      );
    }

    // Self-revocation refused; unknown user 404
    {
      const self = await setRole(presenterId, presenterId, "viewer");
      const missing = await setRole(presenterId, `agt-missing-${stamp}`, "presenter");
      const [row] = await db.select().from(usersTable).where(eq(usersTable.id, presenterId));
      check(
        "self-revocation is refused with 409 and role kept",
        self.status === 409 && row?.role === "presenter",
      );
      check("unknown user gets 404", missing.status === 404);
    }

    // Open demo: a viewer passes the gate but must not see or change other accounts
    process.env.OPEN_ADMIN_SANDBOX = "true";
    try {
      const list = await call("/admin/access/users", targetId);
      const body = (await list.json()) as { items: { id: string }[] };
      check(
        "open demo lists only the visitor's own account",
        list.status === 200 && body.items.length === 1 && body.items[0]?.id === targetId,
        `status=${list.status} ids=${body.items?.map((u) => u.id).join(",")}`,
      );
      const grant = await setRole(targetId, targetId, "presenter");
      const demote = await setRole(targetId, presenterId, "viewer");
      const [self] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
      const [other] = await db.select().from(usersTable).where(eq(usersTable.id, presenterId));
      check(
        "open demo cannot change any account's role",
        grant.status === 403 && demote.status === 403 && self?.role === "viewer" && other?.role === "presenter",
        `grant=${grant.status} demote=${demote.status}`,
      );
    } finally {
      delete process.env.OPEN_ADMIN_SANDBOX;
    }

    // 7. Allowlist seeds only on first provisioning — revoke survives re-login
    {
      process.env.PRESENTER_EMAILS = allowEmail;
      const created = await upsertUser({ sub: `agt-allow-${stamp}`, email: allowEmail });
      check("allowlisted email is seeded as presenter on first login", created.role === "presenter");
      await setRole(presenterId, created.id, "viewer");
      const relogged = await upsertUser({ sub: created.id, email: allowEmail });
      check(
        "revocation survives the user signing in again despite the allowlist",
        relogged.role === "viewer",
      );
      await db.delete(usersTable).where(eq(usersTable.id, created.id));
    }

    // 8. Tamper demo start/restore each land exactly one audit entry
    {
      await db.insert(aiAuditEntriesTable).values({
        ownerId: presenterId,
        timestamp: new Date(Date.UTC(2026, 7, 1, 11, 0)),
        question: "Tamper gate test question",
        answerSummary: "Tamper gate test answer",
        citations: [],
        confidence: "high",
        passedValidation: true,
        validationNotes: [],
        flagged: false,
        model: "test-model",
      });
      const tamperEvents = async (action: string) =>
        (
          await db
            .select()
            .from(auditEventsTable)
            .where(
              and(eq(auditEventsTable.ownerId, presenterId), eq(auditEventsTable.action, action)),
            )
        ).length;
      const t1 = await call("/admin/evidence/tamper", presenterId, { method: "POST" });
      const t1body = (await t1.json()) as { active?: boolean };
      check(
        "tamper simulation activates and writes one audit entry",
        t1.status === 200 &&
          t1body.active === true &&
          (await tamperEvents("Tamper simulation started")) === 1,
      );
      const t2 = await call("/admin/evidence/tamper", presenterId, { method: "POST" });
      check(
        "repeat tamper click does not duplicate the audit entry",
        t2.status === 200 && (await tamperEvents("Tamper simulation started")) === 1,
      );
      const r1 = await call("/admin/evidence/restore", presenterId, { method: "POST" });
      check(
        "restore writes one audit entry",
        r1.status === 200 && (await tamperEvents("Tamper simulation restored")) === 1,
      );
      const r2 = await call("/admin/evidence/restore", presenterId, { method: "POST" });
      check(
        "no-op restore does not log a second entry",
        r2.status === 200 && (await tamperEvents("Tamper simulation restored")) === 1,
      );
    }
  } finally {
    if (savedAllowlist === undefined) delete process.env.PRESENTER_EMAILS;
    else process.env.PRESENTER_EMAILS = savedAllowlist;
    server.close();
    await db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, presenterId));
    await deleteAnchor(presenterId, "ai_audit");
    await deleteAnchor(presenterId, "audit_log");
    await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, presenterId));
    await db.delete(usersTable).where(eq(usersTable.id, presenterId));
    await db.delete(usersTable).where(eq(usersTable.id, targetId));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
