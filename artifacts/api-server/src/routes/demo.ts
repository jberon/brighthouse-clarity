import { Router, type IRouter } from "express";
import { GetDemoScriptResponse, ResetDemoResponse } from "@workspace/api-zod";
import { DEMO_SCRIPT } from "../lib/clarity/demo";
import { requireOwner } from "../lib/owner";
import { resetDemo } from "../lib/clarity/seed";

const router: IRouter = Router();

router.get("/demo/script", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetDemoScriptResponse.parse(DEMO_SCRIPT));
});

router.post("/demo/reset", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  await resetDemo(ownerId);
  res.json(
    ResetDemoResponse.parse({
      ok: true,
      message:
        "Demo reset. Your copy of Linda's world is back to its opening state: beneficiary gap open, address change awaiting verification, one shared scenario. Other accounts were untouched.",
    }),
  );
});

export default router;
