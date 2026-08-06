import type { Request, Response } from "express";

/**
 * Every signed-in user owns a fully isolated copy of the synthetic world.
 * Routes call this to resolve the owner id; unauthenticated requests get a
 * clear 401 the frontend turns into the sign-in screen.
 */
export function requireOwner(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Sign in to use Clarity." });
    return null;
  }
  return req.user.id;
}
