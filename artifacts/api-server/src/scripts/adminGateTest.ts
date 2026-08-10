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
 *
 * Run: pnpm --filter @workspace/api-server run test:admin-gate
 */
import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { requirePresenter } from "../lib/presenter";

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

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
