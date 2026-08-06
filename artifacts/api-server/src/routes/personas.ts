import { Router, type IRouter } from "express";
import { ListPersonasResponse } from "@workspace/api-zod";
import { PERSONAS } from "../lib/clarity/world";

const router: IRouter = Router();

router.get("/personas", (_req, res) => {
  res.json(ListPersonasResponse.parse(PERSONAS));
});

export default router;
