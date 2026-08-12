/**
 * Per-user world seeding and reset.
 *
 * Every signed-in user owns a fully isolated copy of the synthetic world:
 * the first authenticated request provisions it, and the demo reset only
 * touches the caller's rows. Seeded primary keys are namespaced by owner so
 * worlds never collide.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { sharedExplainersTable, transitionUpdatesTable } from "@workspace/db";
import {
  aiAuditEntriesTable,
  auditEventsTable,
  comprehensionRecordsTable,
  consentsTable,
  conversationsTable,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import { answerQuestion, userMessage, auditFor } from "./assistant";
import { advanceEvidenceEpochs } from "./evidence";
import { runScenario } from "./rules";
import { CUSTOMER_ID } from "./world";

const SEED_CONSENTS = [
  {
    consentId: "share-with-advisor",
    label: "Share my activity with Robert Chen",
    description:
      "Robert can see the scenarios, questions, and requests you choose to share, so conversations start from context instead of from scratch.",
    granted: true,
  },
  {
    consentId: "ai-assistant",
    label: "Use the document assistant",
    description:
      "Allow the assistant to answer your questions using your contract documents. Every answer cites its source and is logged for review.",
    granted: true,
  },
  {
    consentId: "paperless",
    label: "Paperless statements",
    description: "Receive statements and confirmations digitally instead of by mail.",
    granted: true,
  },
  {
    consentId: "usage-analytics",
    label: "Anonymous experience analytics",
    description:
      "Let anonymized usage patterns improve explanations for everyone. Never includes your identity or account details.",
    granted: true,
  },
  {
    consentId: "marketing",
    label: "Product news and offers",
    description: "Occasional messages about new features or products.",
    granted: false,
  },
];

function addressRequest(ownerId: string) {
  return {
    id: `${ownerId}-req-address-0728`,
    ownerId,
    customerId: CUSTOMER_ID,
    intentId: "update-address",
    intentTitle: "Change my address",
    status: "action_needed",
    confirmationNumber: "BH-2026-084213",
    nextAction: "Complete identity verification to finish your address change.",
    payload: {
      street: "220 Harbor View Drive, Apt 304",
      cityStateZip: "Sarasota, FL 34236",
      effectiveDate: "2026-08-15",
    },
    stages: [
      { stage: "Provide new address", state: "complete", date: "2026-07-28", detail: "Submitted online" },
      {
        stage: "Identity verification",
        state: "current",
        date: null,
        detail: "State-to-state moves affect tax forms, so we confirm it's really you.",
      },
      { stage: "Processing", state: "upcoming", date: null, detail: null },
      { stage: "Complete", state: "upcoming", date: null, detail: null },
    ],
    requirements: [
      { id: "need-address", label: "New address details", state: "met", explanation: "Provided July 28." },
      {
        id: "need-idv",
        label: "Identity verification",
        state: "missing",
        explanation: "Verify online in about a minute, or by a short phone call.",
      },
    ],
    events: [
      {
        id: "ev-submit",
        timestamp: "2026-07-28T14:22:00.000Z",
        title: "Request submitted",
        detail: "Confirmation BH-2026-084213 issued.",
      },
      {
        id: "ev-verify",
        timestamp: "2026-07-29T09:05:00.000Z",
        title: "Verification requested",
        detail: "Identity confirmation required for a state-to-state move.",
      },
    ],
    callReady: {
      department: "Contract Services",
      phone: "(800) 555-0192",
      hours: "Monday–Friday, 8:30 AM – 6:30 PM ET",
      verificationItems: ["Contract number BH-448-2210-S2", "Date of birth", "Address currently on file"],
      summary:
        "I'm calling to complete identity verification for my address change, confirmation BH-2026-084213.",
      questionsToAsk: [
        "Is anything else needed after verification?",
        "When will my new address take effect?",
        "Will my state tax withholding forms update automatically?",
      ],
      requestNumber: "BH-2026-084213",
    },
    createdAt: new Date("2026-07-28T14:22:00.000Z"),
    updatedAt: new Date("2026-07-29T09:05:00.000Z"),
  };
}

const SEED_AUDIT_EVENTS = [
  {
    timestamp: new Date("2026-07-15T08:00:00.000Z"),
    actor: "System",
    role: "system",
    action: "Statement issued",
    target: "Quarterly Statement Q2 2026 · contract BH-448-2210-S2",
    detail: "Statement generated and plain-English story prepared.",
    channel: "system",
  },
  {
    timestamp: new Date("2026-07-16T15:12:00.000Z"),
    actor: "Linda Walker",
    role: "customer",
    action: "Viewed statement explanation",
    target: "Quarterly Statement Q2 2026",
    detail: "Opened before/after comparison and 'show me the math'.",
    channel: "digital",
  },
  {
    timestamp: new Date("2026-07-16T15:19:00.000Z"),
    actor: "Clarity Assistant",
    role: "ai_assistant",
    action: "Answered grounded question",
    target: "Conversation: statement change",
    detail: "Answer cited Interim Value Calculation (Prospectus p. 55). Logged to AI audit.",
    channel: "digital",
  },
  {
    timestamp: new Date("2026-07-28T14:22:00.000Z"),
    actor: "Linda Walker",
    role: "customer",
    action: "Submitted service request",
    target: "Address change BH-2026-084213",
    detail: "Move from Dayton, OH to Sarasota, FL effective August 15.",
    channel: "digital",
  },
  {
    timestamp: new Date("2026-07-29T09:05:00.000Z"),
    actor: "Service Operations",
    role: "service",
    action: "Requested identity verification",
    target: "Address change BH-2026-084213",
    detail: "State-to-state move triggers verification per policy AC-114.",
    channel: "service",
  },
  {
    timestamp: new Date("2026-08-03T16:40:00.000Z"),
    actor: "Linda Walker",
    role: "customer",
    action: "Ran scenario",
    target: "Withdrawal estimate ($25,000)",
    detail: "Deterministic estimate generated by rules engine v1.",
    channel: "digital",
  },
  {
    timestamp: new Date("2026-08-03T16:44:00.000Z"),
    actor: "Linda Walker",
    role: "customer",
    action: "Shared scenario with financial professional",
    target: "Withdrawal estimate ($25,000) → Robert Chen",
    detail: "Consent confirmed at time of sharing.",
    channel: "digital",
  },
  {
    timestamp: new Date("2026-08-05T13:02:00.000Z"),
    actor: "Robert Chen",
    role: "advisor",
    action: "Viewed shared scenario",
    target: "Withdrawal estimate ($25,000)",
    detail: "Opened from advisor attention queue.",
    channel: "advisor",
  },
];

export async function isSeeded(ownerId: string): Promise<boolean> {
  const rows = await db
    .select({ id: consentsTable.id })
    .from(consentsTable)
    .where(eq(consentsTable.ownerId, ownerId))
    .limit(1);
  return rows.length > 0;
}

/** Works on the live db or inside a transaction. */
type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function seed(executor: Executor, ownerId: string): Promise<void> {
  // Consents
  await executor.insert(consentsTable).values(
    SEED_CONSENTS.map((c) => ({
      id: `${ownerId}:${c.consentId}`,
      ownerId,
      customerId: CUSTOMER_ID,
      consentId: c.consentId,
      label: c.label,
      description: c.description,
      granted: c.granted,
      updatedAt: new Date("2026-03-14T10:00:00.000Z"),
    })),
  );

  // Open address-change request
  await executor.insert(serviceRequestsTable).values(addressRequest(ownerId));

  // A previously run + shared withdrawal scenario
  const result = runScenario("withdrawal", { amount: "25000" });
  result.calculationTimestamp = "2026-08-03T16:40:00.000Z";
  await executor.insert(scenariosTable).values({
    id: `${ownerId}-scn-withdrawal-0803`,
    ownerId,
    customerId: CUSTOMER_ID,
    scenarioTypeId: "withdrawal",
    result,
    saved: true,
    sharedWithAdvisor: true,
    sharedNote: "Thinking about helping with my granddaughter's tuition. Not urgent.",
    createdAt: new Date("2026-08-03T16:40:00.000Z"),
  });

  // A prior assistant conversation (seeded with the curated engine so
  // provisioning is instant and deterministic — no model call at sign-in).
  const q1 = "Why did my value barely change this quarter?";
  const u1 = userMessage(q1);
  u1.id = "msg-seed-u1";
  u1.createdAt = "2026-07-16T15:14:00.000Z";
  const a1 = answerQuestion(q1);
  a1.id = "msg-seed-a1";
  a1.createdAt = "2026-07-16T15:14:05.000Z";
  const q2 = "Is my money protected if the market keeps falling?";
  const u2 = userMessage(q2);
  u2.id = "msg-seed-u2";
  u2.createdAt = "2026-07-16T15:17:00.000Z";
  const a2 = answerQuestion(q2);
  a2.id = "msg-seed-a2";
  a2.createdAt = "2026-07-16T15:17:04.000Z";
  await executor.insert(conversationsTable).values({
    id: `${ownerId}-conv-seed-1`,
    ownerId,
    customerId: CUSTOMER_ID,
    topic: "Understanding my statement",
    messages: [u1, a1, u2, a2],
    createdAt: new Date("2026-07-16T15:14:00.000Z"),
  });

  // AI audit entries for the seeded conversation (and one refusal example)
  await executor.insert(aiAuditEntriesTable).values([
    {
      ownerId,
      timestamp: new Date("2026-07-16T15:14:05.000Z"),
      ...auditFor(q1, a1),
    },
    {
      ownerId,
      timestamp: new Date("2026-07-16T15:17:04.000Z"),
      ...auditFor(q2, a2),
    },
    {
      ownerId,
      timestamp: new Date("2026-07-21T11:03:00.000Z"),
      question: "Should I move everything to cash before the election?",
      answerSummary:
        "Declined — decision/advice request outside grounded scope. Offered scenario explorer and human handoff.",
      citations: [],
      confidence: "n/a — declined",
      passedValidation: true,
      validationNotes: [
        "Advice boundary enforced: no recommendation given",
        "Human path offered",
      ],
      flagged: false,
      model: "curated-retrieval-v1 (no generative model)",
    },
  ]);

  // Governance/audit trail
  await executor
    .insert(auditEventsTable)
    .values(SEED_AUDIT_EVENTS.map((e) => ({ ...e, ownerId })));
}

/**
 * Provision the caller's world on their first authenticated touch.
 * The in-memory set only saves a query per request; the DB check is the
 * source of truth, so multiple server restarts stay correct.
 */
const knownSeededOwners = new Set<string>();

export async function ensureSeeded(ownerId: string): Promise<void> {
  if (knownSeededOwners.has(ownerId)) return;
  await db.transaction(async (tx) => {
    // Serialize provisioning (and resets) per owner: a first sign-in fires
    // several API calls at once, and without this lock two of them could both
    // observe "not seeded" and collide on the deterministic primary keys.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`,
    );
    if (await isSeeded(ownerId)) return;
    await seed(tx, ownerId);
  });
  knownSeededOwners.add(ownerId);
}

export async function resetDemo(ownerId: string): Promise<void> {
  // Atomic, and scoped strictly to the caller's world: a failure mid-reset
  // rolls back instead of leaving a partially wiped demo.
  await db.transaction(async (tx) => {
    // Same per-owner lock as ensureSeeded AND evidence sealing, so a reset
    // can't interleave with first-touch provisioning or with a concurrent
    // verify/seal (which would race the epoch advance below and could write
    // back a stale-epoch anchor — a false "chain broken" on the next verify).
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`,
    );
    // A reset is a recorded chain-epoch transition, not a silent wipe: the
    // externally anchored evidence chains advance to a new epoch (appended to
    // the anchor's epoch log) before the audited rows are reseeded. This runs
    // INSIDE the owner lock; the anchor write itself is outside the DB
    // transaction's rollback scope, so if the reset fails after this point the
    // chains show as restarted — loud (the reset request errors) and healed by
    // re-running the reset.
    await advanceEvidenceEpochs(ownerId, "demo reset");
    await tx.delete(interactionEventsTable).where(eq(interactionEventsTable.ownerId, ownerId));
    await tx.delete(comprehensionRecordsTable).where(eq(comprehensionRecordsTable.ownerId, ownerId));
    await tx.delete(handoffsTable).where(eq(handoffsTable.ownerId, ownerId));
    await tx.delete(conversationsTable).where(eq(conversationsTable.ownerId, ownerId));
    await tx.delete(scenariosTable).where(eq(scenariosTable.ownerId, ownerId));
    await tx.delete(sharedExplainersTable).where(eq(sharedExplainersTable.ownerId, ownerId));
    await tx.delete(transitionUpdatesTable).where(eq(transitionUpdatesTable.ownerId, ownerId));
    await tx.delete(serviceRequestsTable).where(eq(serviceRequestsTable.ownerId, ownerId));
    await tx.delete(consentsTable).where(eq(consentsTable.ownerId, ownerId));
    await tx.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, ownerId));
    await tx.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, ownerId));
    await seed(tx, ownerId);
    await tx.insert(auditEventsTable).values({
      ownerId,
      timestamp: new Date(),
      actor: "Demo presenter",
      role: "admin",
      action: "Demo reset",
      target: "This account's synthetic demo state",
      detail: "Your demo data was cleared and reseeded to the opening state. Other accounts were untouched.",
      channel: "demo",
    });
  });
}
