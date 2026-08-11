import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateConversationBody,
  CreateConversationResponse,
  CreateHandoffBody,
  CreateHandoffResponse,
  GetConversationResponse,
  GetHandoffResponse,
  ListConversationsResponse,
  ListHandoffsResponse,
  SendMessageBody,
  SendMessageResponse,
} from "@workspace/api-zod";
import {
  aiAuditEntriesTable,
  auditEventsTable,
  conversationsTable,
  db,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import { userMessage } from "../lib/clarity/assistant";
import { respondTo } from "../lib/clarity/assistantAI";
import { requireOwner } from "../lib/owner";
import { newId } from "../lib/clarity/ids";
import {
  buildHandoffData,
  serializeConversation,
  serializeHandoff,
} from "../lib/clarity/serialize";
import type { ChatMessage } from "../lib/clarity/types";
import { ADVISOR_ID } from "../lib/clarity/world";

const router: IRouter = Router();

/* ------------------------------- conversations ------------------------------- */

router.get("/customers/:customerId/conversations", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const rows = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.ownerId, ownerId), eq(conversationsTable.customerId, req.params.customerId)))
    .orderBy(desc(conversationsTable.createdAt));
  res.json(ListConversationsResponse.parse(rows.map(serializeConversation)));
});

router.post("/customers/:customerId/conversations", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const body = CreateConversationBody.parse(req.body ?? {});
  const [row] = await db
    .insert(conversationsTable)
    .values({
      id: newId("conv"),
      ownerId,
      customerId: req.params.customerId,
      topic: body.topic ?? null,
      messages: [],
    })
    .returning();
  res.status(201).json(CreateConversationResponse.parse(serializeConversation(row!)));
});

router.get("/conversations/:conversationId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const [row] = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.ownerId, ownerId), eq(conversationsTable.id, req.params.conversationId)));
  if (!row) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  res.json(GetConversationResponse.parse(serializeConversation(row)));
});

router.post("/conversations/:conversationId/messages", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const body = SendMessageBody.parse(req.body);
  const [row] = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.ownerId, ownerId), eq(conversationsTable.id, req.params.conversationId)));
  if (!row) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const question = body.content.trim();
  const uMsg = userMessage(question);
  const prior = (row.messages ?? []) as ChatMessage[];
  const { message: aMsg, audit } = await respondTo(question, prior, {
    simplify: body.simplify === true,
  });
  const messages = [...prior, uMsg, aMsg];

  await Promise.all([
    db
      .update(conversationsTable)
      .set({ messages, topic: row.topic ?? question.slice(0, 60) })
      .where(eq(conversationsTable.id, row.id)),
    db.insert(aiAuditEntriesTable).values({
      ownerId,
      timestamp: new Date(),
      ...audit,
    }),
    db.insert(interactionEventsTable).values({
      ownerId,
      customerId: row.customerId,
      eventType: aMsg.refused ? "assistant_refusal" : "message_sent",
      route: "/assistant",
      metadata: { refused: String(aMsg.refused) },
    }),
  ]);

  res
    .status(201)
    .json(SendMessageResponse.parse({ userMessage: uMsg, assistantMessage: aMsg }));
});

/* --------------------------------- handoffs --------------------------------- */

router.get("/customers/:customerId/handoffs", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const rows = await db
    .select()
    .from(handoffsTable)
    .where(and(eq(handoffsTable.ownerId, ownerId), eq(handoffsTable.customerId, req.params.customerId)))
    .orderBy(desc(handoffsTable.createdAt));
  res.json(ListHandoffsResponse.parse(rows.map(serializeHandoff)));
});

router.post("/customers/:customerId/handoffs", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  const body = CreateHandoffBody.parse(req.body);
  if (!body.consent) {
    res.status(400).json({
      message: "Creating a handoff requires your explicit consent to share context.",
    });
    return;
  }

  const [scenarios, requests] = await Promise.all([
    db
      .select()
      .from(scenariosTable)
      .where(and(eq(scenariosTable.ownerId, ownerId), eq(scenariosTable.customerId, customerId)))
      .orderBy(desc(scenariosTable.createdAt)),
    db
      .select()
      .from(serviceRequestsTable)
      .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.customerId, customerId)))
      .orderBy(desc(serviceRequestsTable.createdAt)),
  ]);

  const relevantScenarios = body.scenarioIds?.length
    ? scenarios.filter((s) => body.scenarioIds!.includes(s.id))
    : scenarios;

  const data = buildHandoffData({
    question: body.question,
    kind: body.kind ?? "advisor_question",
    urgency: body.urgency ?? "normal",
    scenarios: relevantScenarios,
    requests,
    extraNote: body.extraNote?.trim() || null,
    sourceMessageId: body.sourceMessageId ?? null,
  });

  // Deduplication is atomic at the database boundary: a unique index on
  // (owner, customer, source_message_id) means concurrent duplicate
  // submissions (e.g. a refresh racing the original click) can't both
  // insert. The loser of the race gets back the existing handoff.
  const [handoff] = await db
    .insert(handoffsTable)
    .values({
      id: newId("hoff"),
      ownerId,
      customerId,
      advisorId: ADVISOR_ID,
      sourceMessageId: body.sourceMessageId ?? null,
      data,
    })
    .onConflictDoNothing()
    .returning();

  if (!handoff) {
    // Conflict: a handoff for this message already exists — return it.
    const [existing] = await db
      .select()
      .from(handoffsTable)
      .where(
        and(
          eq(handoffsTable.ownerId, ownerId),
          eq(handoffsTable.customerId, customerId),
          eq(handoffsTable.sourceMessageId, body.sourceMessageId!),
        ),
      );
    if (!existing) {
      res.status(500).json({ error: "Handoff creation failed" });
      return;
    }
    res.status(200).json(CreateHandoffResponse.parse(serializeHandoff(existing)));
    return;
  }

  await Promise.all([
    db.insert(interactionEventsTable).values({
      ownerId,
      customerId,
      eventType: "handoff_created",
      route: "/assistant",
      metadata: { kind: data.kind },
    }),
    db.insert(auditEventsTable).values({
      ownerId,
      timestamp: new Date(),
      actor: "Linda Walker",
      role: "customer",
      action: "Created human handoff brief",
      target: data.destinationTeam,
      detail:
        "Full context brief generated with her consent: question, facts, documents reviewed, scenarios, and service activity.",
      channel: "digital",
    }),
  ]);

  res.status(201).json(CreateHandoffResponse.parse(serializeHandoff(handoff!)));
});

router.get("/handoffs/:handoffId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const [row] = await db
    .select()
    .from(handoffsTable)
    .where(and(eq(handoffsTable.ownerId, ownerId), eq(handoffsTable.id, req.params.handoffId)));
  if (!row) {
    res.status(404).json({ error: "Handoff not found" });
    return;
  }
  res.json(GetHandoffResponse.parse(serializeHandoff(row)));
});

export default router;
