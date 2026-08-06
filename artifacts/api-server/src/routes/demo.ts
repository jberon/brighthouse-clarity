import { Router, type IRouter } from "express";
import { GetDemoScriptResponse, ResetDemoResponse } from "@workspace/api-zod";
import { DEMO_SCRIPT } from "../lib/clarity/demo";
import { resetDemo } from "../lib/clarity/seed";

const router: IRouter = Router();

router.get("/demo/script", (_req, res) => {
  res.json(GetDemoScriptResponse.parse(DEMO_SCRIPT));
});

router.post("/demo/reset", async (_req, res) => {
  await resetDemo();
  res.json(
    ResetDemoResponse.parse({
      ok: true,
      message:
        "Demo reset. Linda's world is back to its opening state: beneficiary gap open, address change awaiting verification, one shared scenario.",
    }),
  );
});

export default router;
