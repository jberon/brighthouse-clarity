import { Router, type IRouter } from "express";
import {
  RecordComprehensionBody,
  RecordComprehensionResponse,
  TrackEventBody,
  TrackEventResponse,
} from "@workspace/api-zod";
import {
  comprehensionRecordsTable,
  db,
  interactionEventsTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import { CUSTOMER_ID } from "../lib/clarity/world";

const router: IRouter = Router();

router.post("/events", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const body = TrackEventBody.parse(req.body);
  await db.insert(interactionEventsTable).values({
    ownerId,
    customerId: CUSTOMER_ID,
    eventType: body.eventType,
    route: body.route ?? null,
    metadata: body.metadata ?? {},
  });
  res.status(201).json(TrackEventResponse.parse({ ok: true }));
});

router.post("/comprehension", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const body = RecordComprehensionBody.parse(req.body);
  await Promise.all([
    db.insert(comprehensionRecordsTable).values({
      ownerId,
      customerId: CUSTOMER_ID,
      context: body.context,
      stage: body.stage,
      score: body.score,
    }),
    db.insert(interactionEventsTable).values({
      ownerId,
      customerId: CUSTOMER_ID,
      eventType: "comprehension_recorded",
      route: null,
      metadata: { context: body.context, stage: body.stage, score: String(body.score) },
    }),
  ]);
  res.status(201).json(RecordComprehensionResponse.parse({ ok: true }));
});

export default router;
