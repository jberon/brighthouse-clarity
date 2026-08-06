import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateServiceRequestBody,
  CreateServiceRequestResponse,
  GetServiceRequestResponse,
  ListIntentsResponse,
  ListServiceRequestsResponse,
  UpdateServiceRequestBody,
  UpdateServiceRequestResponse,
} from "@workspace/api-zod";
import {
  auditEventsTable,
  db,
  interactionEventsTable,
  serviceRequestsTable,
  type ServiceRequestRow,
} from "@workspace/db";
import { newId } from "../lib/clarity/ids";
import { requireOwner } from "../lib/owner";
import { serializeRequest, STATUS_LABELS } from "../lib/clarity/serialize";
import { INTENTS, type WorldIntent } from "../lib/clarity/world";

const router: IRouter = Router();

router.get("/intents", (_req, res) => {
  res.json(ListIntentsResponse.parse(INTENTS));
});

router.get("/customers/:customerId/requests", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const rows = await db
    .select()
    .from(serviceRequestsTable)
    .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.customerId, req.params.customerId)))
    .orderBy(desc(serviceRequestsTable.createdAt));
  res.json(ListServiceRequestsResponse.parse(rows.map(serializeRequest)));
});

function newConfirmationNumber(): string {
  const n = 100_000 + Math.floor(Math.random() * 900_000);
  return `BH-2026-${n}`;
}

function stagesFor(intent: WorldIntent, submitted: boolean) {
  const names = intent.stages;
  const today = new Date().toISOString().slice(0, 10);
  if (!submitted) {
    return names.map((stage, i) => ({
      stage,
      state: (i === 0 ? "current" : "upcoming") as "current" | "upcoming",
      date: null,
      detail: i === 0 ? "In progress — your answers save as you go." : null,
    }));
  }
  const lastIndex = names.length - 1;
  return names.map((stage, i) => ({
    stage,
    state: (i < lastIndex ? "complete" : "current") as "complete" | "current",
    date: i < lastIndex ? today : null,
    detail:
      i === lastIndex
        ? intent.id === "add-beneficiary"
          ? "Being recorded — usually effective the same day."
          : "In progress with the service team."
        : null,
  }));
}

function requirementsFor(intent: WorldIntent, payload: Record<string, string>) {
  return intent.requiredInfo.map((label, i) => {
    const field = intent.fields?.[i];
    const value = field ? payload[field.name] : undefined;
    const provided = field ? Boolean(value && value.trim()) : Object.keys(payload).length > 0;
    return {
      id: `need-${i + 1}`,
      label,
      state: (provided ? "met" : "missing") as "met" | "missing",
      explanation: provided ? "Provided in this request." : "Still needed before submission.",
    };
  });
}

function nextActionFor(intent: WorldIntent, status: string): string {
  switch (status) {
    case "draft":
      return "Finish and submit whenever you're ready — your progress is saved.";
    case "processing":
      return intent.id === "add-beneficiary"
        ? "Nothing needed from you. Your update is being recorded — usually the same day."
        : "Nothing needed from you right now. We'll update this tracker at every step.";
    case "completed":
      return "This request is complete. A confirmation is in your documents.";
    case "cancelled":
      return "This request was cancelled. Nothing further will happen.";
    default:
      return "We'll update this tracker at every step.";
  }
}

router.post("/customers/:customerId/requests", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  const body = CreateServiceRequestBody.parse(req.body);
  const intent = INTENTS.find((i) => i.id === body.intentId);
  if (!intent) {
    res.status(404).json({ error: "Unknown request type" });
    return;
  }
  const isDraft = body.draft === true;
  const status = isDraft ? "draft" : "processing";
  const confirmationNumber = isDraft ? null : newConfirmationNumber();
  const now = new Date();
  const events = [
    {
      id: newId("ev"),
      timestamp: now.toISOString(),
      title: isDraft ? "Draft started" : "Request submitted",
      detail: isDraft
        ? "Your answers are saved. Nothing is sent until you submit."
        : `Confirmation ${confirmationNumber} issued.`,
    },
    ...(isDraft
      ? []
      : [
          {
            id: newId("ev"),
            timestamp: now.toISOString(),
            title: "Processing began",
            detail:
              intent.id === "add-beneficiary"
                ? "Beneficiary designations are typically recorded the same day."
                : "The service team has your request.",
          },
        ]),
  ];

  const [row] = await db
    .insert(serviceRequestsTable)
    .values({
      id: newId(`req-${intent.id}`),
      ownerId,
      customerId,
      intentId: intent.id,
      intentTitle: intent.title,
      status,
      confirmationNumber,
      nextAction: nextActionFor(intent, status),
      payload: body.payload,
      stages: stagesFor(intent, !isDraft),
      requirements: requirementsFor(intent, body.payload),
      events,
      callReady: intent.callReady
        ? { ...intent.callReady, requestNumber: confirmationNumber }
        : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await Promise.all([
    db.insert(interactionEventsTable).values({
      ownerId,
      customerId,
      eventType: isDraft ? "request_created" : "request_submitted",
      route: "/actions",
      metadata: { intentId: intent.id },
    }),
    db.insert(auditEventsTable).values({
      ownerId,
      timestamp: now,
      actor: "Linda Walker",
      role: "customer",
      action: isDraft ? "Started service request draft" : "Submitted service request",
      target: `${intent.title}${confirmationNumber ? ` ${confirmationNumber}` : ""}`,
      detail: isDraft
        ? "Draft saved from the guided workflow."
        : "Submitted through the guided digital workflow with all requirements met.",
      channel: "digital",
    }),
  ]);

  res.status(201).json(CreateServiceRequestResponse.parse(serializeRequest(row!)));
});

router.get("/requests/:requestId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const [row] = await db
    .select()
    .from(serviceRequestsTable)
    .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.id, req.params.requestId)));
  if (!row) {
    res.status(404).json({ error: "Request not found" });
    return;
  }
  res.json(GetServiceRequestResponse.parse(serializeRequest(row)));
});

/**
 * Allowed transitions (guarded — invalid actions are rejected with 409):
 *   draft         → save (edit payload) | submit (→ processing) | cancel
 *   action_needed → submit (completes verification → processing) | cancel
 *   submitted / in_review → cancel
 *   processing / completed / cancelled → terminal for online changes
 */
const CANCELLABLE = new Set(["draft", "submitted", "in_review", "action_needed"]);

router.patch("/requests/:requestId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const body = UpdateServiceRequestBody.parse(req.body);
  const [row] = await db
    .select()
    .from(serviceRequestsTable)
    .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.id, req.params.requestId)));
  if (!row) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  const action = body.action ?? (body.payload ? "save" : undefined);
  if (!action) {
    res.status(400).json({ error: "Nothing to update — provide a payload or an action." });
    return;
  }

  const intent = INTENTS.find((i) => i.id === row.intentId);
  const now = new Date();
  const events = [
    ...((row.events ?? []) as { id: string; timestamp: string; title: string; detail: string }[]),
  ];
  const patch: Partial<ServiceRequestRow> = { updatedAt: now };
  let auditAction: string | null = null;
  let auditDetail = "";

  if (action === "cancel") {
    if (!CANCELLABLE.has(row.status)) {
      res.status(409).json({
        error:
          row.status === "processing"
            ? "This request is already being processed and can't be cancelled online. The call-ready card on the request page has everything you need to stop it by phone."
            : `This request is already ${STATUS_LABELS[row.status]?.toLowerCase() ?? row.status} — nothing to cancel.`,
      });
      return;
    }
    patch.status = "cancelled";
    patch.nextAction = "This request was cancelled. Nothing further will happen.";
    events.push({
      id: newId("ev"),
      timestamp: now.toISOString(),
      title: "Request cancelled",
      detail: "Cancelled at your direction. No changes were made.",
    });
    auditAction = "Cancelled service request";
    auditDetail = "Cancelled from the request tracker.";
  } else if (action === "submit") {
    if (row.status === "draft") {
      const mergedPayload = {
        ...((row.payload ?? {}) as Record<string, string>),
        ...(body.payload ?? {}),
      };
      patch.payload = mergedPayload;
      patch.status = "processing";
      patch.confirmationNumber = newConfirmationNumber();
      if (intent) {
        patch.stages = stagesFor(intent, true);
        patch.requirements = requirementsFor(intent, mergedPayload);
      }
      patch.nextAction = intent ? nextActionFor(intent, "processing") : "Nothing needed from you.";
      events.push({
        id: newId("ev"),
        timestamp: now.toISOString(),
        title: "Request submitted",
        detail: `Confirmation ${patch.confirmationNumber} issued.`,
      });
      auditAction = "Submitted service request";
      auditDetail = "Draft submitted through the guided workflow.";
    } else if (row.status === "action_needed") {
      // Demo hero path: completing verification on the seeded address change.
      patch.status = "processing";
      patch.requirements = ((row.requirements ?? []) as {
        id: string;
        label: string;
        state: string;
        explanation: string;
      }[]).map((r) =>
        r.state === "missing"
          ? { ...r, state: "met", explanation: "Verified online just now." }
          : r,
      ) as ServiceRequestRow["requirements"];
      patch.stages = ((row.stages ?? []) as {
        stage: string;
        state: string;
        date: string | null;
        detail: string | null;
      }[]).map((s) => {
        if (s.state === "current") {
          return { ...s, state: "complete", date: now.toISOString().slice(0, 10) };
        }
        if (s.stage === "Processing") {
          return { ...s, state: "current", detail: "Typically completes within two business days." };
        }
        return s;
      }) as ServiceRequestRow["stages"];
      patch.nextAction =
        "Nothing needed from you — verification is done. Processing typically completes within two business days.";
      events.push({
        id: newId("ev"),
        timestamp: now.toISOString(),
        title: "Identity verified",
        detail: "Verification completed online. Your request moved to processing.",
      });
      auditAction = "Completed identity verification";
      auditDetail = "Verification step completed digitally; request moved to processing.";
    } else {
      res.status(409).json({
        error: `This request is already ${STATUS_LABELS[row.status]?.toLowerCase() ?? row.status} — there's nothing to submit.`,
      });
      return;
    }
  } else {
    // action === "save"
    if (row.status !== "draft") {
      res.status(409).json({
        error: "Only drafts can be edited. This request has already been submitted.",
      });
      return;
    }
    patch.payload = {
      ...((row.payload ?? {}) as Record<string, string>),
      ...(body.payload ?? {}),
    };
    if (intent) {
      patch.requirements = requirementsFor(intent, patch.payload as Record<string, string>);
    }
    events.push({
      id: newId("ev"),
      timestamp: now.toISOString(),
      title: "Draft updated",
      detail: "Your answers were saved.",
    });
  }

  patch.events = events as ServiceRequestRow["events"];

  const [updated] = await db
    .update(serviceRequestsTable)
    .set(patch)
    .where(eq(serviceRequestsTable.id, row.id))
    .returning();

  if (auditAction) {
    await db.insert(auditEventsTable).values({
      ownerId,
      timestamp: now,
      actor: "Linda Walker",
      role: "customer",
      action: auditAction,
      target: `${row.intentTitle}${updated!.confirmationNumber ? ` ${updated!.confirmationNumber}` : ""}`,
      detail: auditDetail,
      channel: "digital",
    });
  }

  res.json(UpdateServiceRequestResponse.parse(serializeRequest(updated!)));
});

export default router;
