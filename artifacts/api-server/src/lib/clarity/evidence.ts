/**
 * Audit evidence: tamper-evident hash chains + CSV export helpers.
 *
 * Every audit row (AI answer audit + governance audit log) is sealed into a
 * per-owner SHA-256 hash chain: each entry's hash covers its own canonical
 * content plus the previous entry's hash. Sealing happens lazily (and
 * idempotently) when evidence endpoints are hit, under the same per-owner
 * advisory lock used by seeding, so concurrent requests can't fork the chain.
 * Once sealed, any edit or deletion of a historical row breaks verification.
 *
 * Synthetic demonstration only — this illustrates a tamper-evidence control,
 * it is not a claim of regulatory compliance.
 */
import { createHash, createHmac } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import {
  db,
  aiAuditEntriesTable,
  auditEventsTable,
  type AiAuditEntryRow,
  type AuditEventRow,
} from "@workspace/db";
import { readAnchor, writeAnchor, type EvidenceAnchor } from "./anchorStore";

export const CHAIN_ALGORITHM = "SHA-256 over canonical row content + previous entry hash";

function sha256(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

function genesis(ownerId: string, epoch: number): string {
  // Epoch 0 keeps the pre-epoch genesis format so chains sealed before
  // epochs were introduced still verify.
  return sha256(epoch === 0 ? `genesis:${ownerId}` : `genesis:${ownerId}:${epoch}`);
}

/**
 * Anchors are signed with a server-side secret so even someone who can read
 * the anchor bucket cannot forge a matching anchor without the secret. The
 * anchor itself lives in App Storage — outside the audited database — so a
 * database writer cannot delete or roll it back.
 */
function anchorSignature(ownerId: string, chain: string, epoch: number, entries: number, headHash: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is required to sign evidence anchors");
  return createHmac("sha256", secret)
    .update(`${ownerId}|${chain}|${epoch}|${entries}|${headHash}`, "utf8")
    .digest("hex");
}

export const EVIDENCE_CHAINS = ["ai_audit", "audit_log"] as const;

/**
 * Advance the chain epoch for every evidence chain of an owner. Used by the
 * audited demo reset: instead of deleting anchors (which would let a reset
 * masquerade as history), the transition is appended to the anchor's
 * epoch log and the chain restarts from the new epoch's genesis.
 */
export async function advanceEvidenceEpochs(ownerId: string, reason: string): Promise<void> {
  const now = new Date().toISOString();
  for (const chain of EVIDENCE_CHAINS) {
    const anchor = await readAnchor(ownerId, chain);
    if (!anchor) continue; // Nothing sealed yet — nothing to transition.
    const epoch = anchor.epoch + 1;
    await writeAnchor({
      ownerId,
      chain,
      epoch,
      entries: 0,
      headHash: genesis(ownerId, epoch),
      signature: anchorSignature(ownerId, chain, epoch, 0, genesis(ownerId, epoch)),
      updatedAt: now,
      epochLog: [...anchor.epochLog, { epoch, reason, at: now }],
    });
  }
}

function canonicalAiAudit(r: AiAuditEntryRow): string {
  return JSON.stringify([
    r.id,
    r.timestamp.toISOString(),
    r.question,
    r.answerSummary,
    r.citations,
    r.confidence,
    r.passedValidation,
    r.validationNotes,
    r.flagged,
    r.model,
  ]);
}

function canonicalAuditEvent(r: AuditEventRow): string {
  return JSON.stringify([
    r.id,
    r.timestamp.toISOString(),
    r.actor,
    r.role,
    r.action,
    r.target,
    r.detail,
    r.channel,
  ]);
}

export interface ChainStatus {
  label: string;
  entries: number;
  chainIntact: boolean;
  headHash: string | null;
  firstBreakAt: string | null;
  issue: string | null;
  algorithm: string;
}

interface SealResult<Row> {
  rows: Row[];
  status: ChainStatus;
}

async function sealTable<Row extends { id: number; prevHash: string | null; entryHash: string | null; timestamp: Date }>(
  ownerId: string,
  chainKey: string,
  label: string,
  fetchRows: (tx: Tx) => Promise<Row[]>,
  canonical: (row: Row) => string,
  persist: (tx: Tx, id: number, prevHash: string, entryHash: string) => Promise<void>,
): Promise<SealResult<Row>> {
  return db.transaction(async (tx) => {
    // The SAME per-owner advisory lock as seeding/reset (not a namespaced
    // variant): sealing reads the anchor and walks the rows, and a demo reset
    // advances the epoch and reseeds those rows. If the two ran under
    // different locks, a seal racing a reset could write a stale-epoch anchor
    // after the epoch advanced — making the next verification report a
    // truncated/rewritten chain that nobody tampered with.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`);
    // Signed chain-head anchor from App Storage — outside this database, so
    // a database writer cannot delete or roll it back alongside the rows.
    const anchor = await readAnchor(ownerId, chainKey);
    const epoch = anchor?.epoch ?? 0;
    const rows = await fetchRows(tx);
    let prev = genesis(ownerId, epoch);
    let intact = true;
    let firstBreakAt: string | null = null;
    let issue: string | null = null;
    // Running hash after each entry (position i+1), for checkpoint comparison.
    const runningHashes: string[] = [];
    for (const row of rows) {
      const expected = sha256(`${prev}|${canonical(row)}`);
      if (row.entryHash === null) {
        await persist(tx, row.id, prev, expected);
        row.prevHash = prev;
        row.entryHash = expected;
      } else if (row.entryHash !== expected || row.prevHash !== prev) {
        if (intact) {
          intact = false;
          firstBreakAt = row.timestamp.toISOString();
          issue = "Entry content no longer matches its sealed hash — a sealed entry was edited, removed, or reordered.";
        }
      }
      prev = row.entryHash ?? expected;
      runningHashes.push(prev);
    }

    // Compare against the signed chain-head anchor: catches deletion of the
    // chain tail and wholesale chain rewrites, which the row hashes alone
    // cannot reveal. The anchor cannot be removed by a database writer.
    if (anchor) {
      if (anchor.signature !== anchorSignature(ownerId, chainKey, anchor.epoch, anchor.entries, anchor.headHash)) {
        intact = false;
        issue ??= "Anchor signature invalid — the sealed chain-head anchor was altered.";
      } else if (rows.length < anchor.entries) {
        intact = false;
        issue ??= `Chain truncated: ${anchor.entries} entries were sealed at the last anchor, only ${rows.length} remain.`;
      } else if (anchor.entries > 0 && runningHashes[anchor.entries - 1] !== anchor.headHash) {
        intact = false;
        issue ??= "Chain rewritten: the recomputed chain no longer passes through the signed anchor head.";
      }
    }

    const headHash = rows.length > 0 ? prev : null;
    // Advance the anchor only when everything verified.
    if (intact && headHash && (!anchor || anchor.entries !== rows.length || anchor.headHash !== headHash)) {
      const updated: EvidenceAnchor = {
        ownerId,
        chain: chainKey,
        epoch,
        entries: rows.length,
        headHash,
        signature: anchorSignature(ownerId, chainKey, epoch, rows.length, headHash),
        updatedAt: new Date().toISOString(),
        epochLog: anchor?.epochLog ?? [],
      };
      await writeAnchor(updated);
    }

    return {
      rows,
      status: {
        label,
        entries: rows.length,
        chainIntact: intact,
        headHash,
        firstBreakAt,
        issue,
        algorithm: CHAIN_ALGORITHM,
      },
    };
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function sealAiAuditChain(ownerId: string): Promise<SealResult<AiAuditEntryRow>> {
  return sealTable<AiAuditEntryRow>(
    ownerId,
    "ai_audit",
    "AI answer audit trail",
    (tx) =>
      tx
        .select()
        .from(aiAuditEntriesTable)
        .where(eq(aiAuditEntriesTable.ownerId, ownerId))
        .orderBy(asc(aiAuditEntriesTable.timestamp), asc(aiAuditEntriesTable.id)),
    canonicalAiAudit,
    async (tx, id, prevHash, entryHash) => {
      await tx
        .update(aiAuditEntriesTable)
        .set({ prevHash, entryHash })
        .where(eq(aiAuditEntriesTable.id, id));
    },
  );
}

export async function sealAuditLogChain(ownerId: string): Promise<SealResult<AuditEventRow>> {
  return sealTable<AuditEventRow>(
    ownerId,
    "audit_log",
    "Governance audit log",
    (tx) =>
      tx
        .select()
        .from(auditEventsTable)
        .where(eq(auditEventsTable.ownerId, ownerId))
        .orderBy(asc(auditEventsTable.timestamp), asc(auditEventsTable.id)),
    canonicalAuditEvent,
    async (tx, id, prevHash, entryHash) => {
      await tx
        .update(auditEventsTable)
        .set({ prevHash, entryHash })
        .where(eq(auditEventsTable.id, id));
    },
  );
}

/* ------------------------------------------------------------------ */
/* Tamper demo                                                         */
/* ------------------------------------------------------------------ */

/**
 * Presenter-facing "simulate tampering" control. Appends a loud, clearly
 * synthetic marker to one sealed AI-audit entry's answer summary — an
 * in-place edit of a sealed row, exactly the attack the chain detects.
 * Restoring strips the marker, so re-verification recomputes the original
 * hash and the chain flips back to verified. Everything is scoped to the
 * caller's own synthetic world, and the demo reset reseeds these rows,
 * clearing any leftover tamper.
 */
export const TAMPER_DEMO_MARKER = " [DEMO TAMPER: this sealed entry was edited after sealing]";

export async function isTamperDemoActive(ownerId: string): Promise<boolean> {
  const rows = await db
    .select({ id: aiAuditEntriesTable.id })
    .from(aiAuditEntriesTable)
    .where(
      sql`${aiAuditEntriesTable.ownerId} = ${ownerId} AND ${aiAuditEntriesTable.answerSummary} LIKE ${`%${TAMPER_DEMO_MARKER}%`}`,
    )
    .limit(1);
  return rows.length > 0;
}

/** Edit one sealed entry in place. Returns true if a row was tampered. */
export async function simulateTamper(ownerId: string): Promise<boolean> {
  // Ensure the chain is sealed first so the edit is an edit of a *sealed* row.
  await sealAiAuditChain(ownerId);
  if (await isTamperDemoActive(ownerId)) return true;
  const [target] = await db
    .select({ id: aiAuditEntriesTable.id, answerSummary: aiAuditEntriesTable.answerSummary })
    .from(aiAuditEntriesTable)
    .where(
      sql`${aiAuditEntriesTable.ownerId} = ${ownerId} AND ${aiAuditEntriesTable.entryHash} IS NOT NULL`,
    )
    .orderBy(asc(aiAuditEntriesTable.timestamp), asc(aiAuditEntriesTable.id))
    .limit(1);
  if (!target) return false;
  await db
    .update(aiAuditEntriesTable)
    .set({ answerSummary: `${target.answerSummary}${TAMPER_DEMO_MARKER}` })
    .where(eq(aiAuditEntriesTable.id, target.id));
  return true;
}

/** Strip the tamper marker from any of the caller's rows. */
export async function restoreTamper(ownerId: string): Promise<void> {
  await db
    .update(aiAuditEntriesTable)
    .set({
      answerSummary: sql`REPLACE(${aiAuditEntriesTable.answerSummary}, ${TAMPER_DEMO_MARKER}, '')`,
    })
    .where(
      sql`${aiAuditEntriesTable.ownerId} = ${ownerId} AND ${aiAuditEntriesTable.answerSummary} LIKE ${`%${TAMPER_DEMO_MARKER}%`}`,
    );
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

function csvCell(value: unknown): string {
  const isText = typeof value === "string" || (typeof value === "object" && value !== null);
  const s =
    value === null || value === undefined
      ? ""
      : typeof value === "string"
        ? value
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
  // Formula-injection hygiene: audit content is user-influenced (questions,
  // answers), and a text cell starting with = + - @ (or tab) executes as a
  // formula when the export is opened in Excel/Sheets. Prefix such cells with
  // a literal apostrophe. Genuine numbers/booleans stay bare so numeric
  // columns keep sorting and summing.
  const guarded = isText && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  const lines = [header.map(csvCell).join(",")];
  for (const row of rows) lines.push(row.map(csvCell).join(","));
  return `${lines.join("\r\n")}\r\n`;
}

export function aiAuditCsv(rows: AiAuditEntryRow[]): string {
  return toCsv(
    [
      "id",
      "timestamp",
      "question",
      "answer_summary",
      "citations",
      "confidence",
      "passed_validation",
      "validation_notes",
      "flagged",
      "model",
      "prev_hash",
      "entry_hash",
    ],
    rows.map((r) => [
      r.id,
      r.timestamp.toISOString(),
      r.question,
      r.answerSummary,
      r.citations,
      r.confidence,
      r.passedValidation,
      r.validationNotes,
      r.flagged,
      r.model,
      r.prevHash,
      r.entryHash,
    ]),
  );
}

export function auditLogCsv(rows: AuditEventRow[]): string {
  return toCsv(
    ["id", "timestamp", "actor", "role", "action", "target", "detail", "channel", "prev_hash", "entry_hash"],
    rows.map((r) => [
      r.id,
      r.timestamp.toISOString(),
      r.actor,
      r.role,
      r.action,
      r.target,
      r.detail,
      r.channel,
      r.prevHash,
      r.entryHash,
    ]),
  );
}
