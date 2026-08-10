import type { Request, Response } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

import { requireOwner } from "./owner";

/**
 * Demo sandbox switch. When OPEN_ADMIN_SANDBOX=true, every authenticated
 * session (including throwaway guests) may use the governance console —
 * safe because each visitor owns a fully isolated synthetic world. Leave it
 * unset (the default) for a pilot with real users and shared data: then only
 * users whose `role` is 'presenter' pass the gate.
 */
export function isOpenAdminSandbox(): boolean {
  return process.env.OPEN_ADMIN_SANDBOX === "true";
}

export async function lookupRole(userId: string): Promise<"presenter" | "viewer"> {
  const [row] = await db
    .select({ role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  return row?.role === "presenter" ? "presenter" : "viewer";
}

/** The role a session effectively has, sandbox mode included. */
export async function getEffectiveRole(userId: string): Promise<"presenter" | "viewer"> {
  if (isOpenAdminSandbox()) return "presenter";
  return lookupRole(userId);
}

/**
 * Authorization gate for the governance console (/api/admin/*). Returns the
 * owner id when the session is allowed to act as a presenter, otherwise
 * writes a 401/403 and returns null.
 */
export async function requirePresenter(req: Request, res: Response): Promise<string | null> {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return null;
  if (isOpenAdminSandbox()) return ownerId;
  if ((await lookupRole(ownerId)) === "presenter") return ownerId;
  res.status(403).json({
    error:
      "The governance console is restricted to presenters. Ask an administrator to grant your account the presenter role.",
  });
  return null;
}
