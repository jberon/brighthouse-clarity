/**
 * Evidence pack integrity test — Task: the evidence pack download must not
 * quietly break in future changes.
 *
 * Builds the pack exactly the way the download route does (seal both chains →
 * render CSVs → assemble entries → buildZip), then reads the resulting ZIP
 * back with an independent structural parser:
 *
 *   1. EOCD record found; it declares exactly the expected entry count
 *   2. Central directory walks cleanly and names exactly the expected files
 *   3. Every local header matches its central record (signature, CRC, sizes)
 *      and the stored CRC-32 matches the actual content
 *   4. Every markdown document carries the synthetic-demonstration disclaimer
 *   5. Both CSVs expose the hash-chain columns (entry_hash, prev_hash)
 *   6. The README indexes every other entry by name
 *   7. Both chains seal intact on a freshly seeded world
 *
 * Run: pnpm --filter @workspace/api-server run test:evidence-pack
 */
import { eq } from "drizzle-orm";
import {
  db,
  aiAuditEntriesTable,
  auditEventsTable,
  comprehensionRecordsTable,
  consentsTable,
  conversationsTable,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
  sharedExplainersTable,
  transitionUpdatesTable,
} from "@workspace/db";
import { sealAiAuditChain, sealAuditLogChain, aiAuditCsv, auditLogCsv } from "../lib/clarity/evidence";
import { buildEvidencePackEntries, EVIDENCE_PACK_DISCLAIMER } from "../lib/clarity/evidencePack";
import { buildZip, crc32 } from "../lib/zip";
import { resetDemo } from "../lib/clarity/seed";
import { deleteAnchor } from "../lib/clarity/anchorStore";

const OWNER = `evidence-pack-test-${Date.now()}`;
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const EXPECTED_ENTRIES = [
  "README.md",
  "ai-audit-trail.csv",
  "audit-log.csv",
  "chain-verification.md",
  "model-risk-one-pager.md",
  "content-review-register.md",
].sort();

interface ParsedEntry {
  name: string;
  content: Buffer;
  centralCrc: number;
  localCrc: number;
  localSigOk: boolean;
  sizesMatch: boolean;
}

/** Minimal independent ZIP reader (store method only). */
function parseZip(zip: Buffer): { declaredCount: number; entries: ParsedEntry[] } {
  // Scan backwards for the EOCD signature (0x06054b50).
  let eocd = -1;
  for (let i = zip.length - 22; i >= 0; i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("EOCD record not found — not a valid ZIP");
  const declaredCount = zip.readUInt16LE(eocd + 10);
  const centralOffset = zip.readUInt32LE(eocd + 16);

  const entries: ParsedEntry[] = [];
  let p = centralOffset;
  while (p < eocd && zip.readUInt32LE(p) === 0x02014b50) {
    const centralCrc = zip.readUInt32LE(p + 16);
    const compSize = zip.readUInt32LE(p + 20);
    const uncompSize = zip.readUInt32LE(p + 24);
    const nameLen = zip.readUInt16LE(p + 28);
    const extraLen = zip.readUInt16LE(p + 30);
    const commentLen = zip.readUInt16LE(p + 32);
    const localOffset = zip.readUInt32LE(p + 42);
    const name = zip.subarray(p + 46, p + 46 + nameLen).toString("utf8");

    const localSigOk = zip.readUInt32LE(localOffset) === 0x04034b50;
    const localCrc = zip.readUInt32LE(localOffset + 14);
    const localNameLen = zip.readUInt16LE(localOffset + 26);
    const localExtraLen = zip.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const content = zip.subarray(dataStart, dataStart + compSize);

    entries.push({
      name,
      content: Buffer.from(content),
      centralCrc,
      localCrc,
      localSigOk,
      sizesMatch: compSize === uncompSize && content.length === compSize,
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return { declaredCount, entries };
}

async function cleanup() {
  await db.delete(interactionEventsTable).where(eq(interactionEventsTable.ownerId, OWNER));
  await db.delete(comprehensionRecordsTable).where(eq(comprehensionRecordsTable.ownerId, OWNER));
  await db.delete(handoffsTable).where(eq(handoffsTable.ownerId, OWNER));
  await db.delete(conversationsTable).where(eq(conversationsTable.ownerId, OWNER));
  await db.delete(scenariosTable).where(eq(scenariosTable.ownerId, OWNER));
  await db.delete(serviceRequestsTable).where(eq(serviceRequestsTable.ownerId, OWNER));
  await db.delete(consentsTable).where(eq(consentsTable.ownerId, OWNER));
  await db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, OWNER));
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await db.delete(sharedExplainersTable).where(eq(sharedExplainersTable.ownerId, OWNER));
  await db.delete(transitionUpdatesTable).where(eq(transitionUpdatesTable.ownerId, OWNER));
  await deleteAnchor(OWNER, "audit_log");
  await deleteAnchor(OWNER, "ai_audit");
}

async function main() {
  await resetDemo(OWNER);

  // Assemble the pack exactly the way the download route does.
  const [ai, log] = await Promise.all([sealAiAuditChain(OWNER), sealAuditLogChain(OWNER)]);
  check("ai audit chain seals intact", ai.status.chainIntact, JSON.stringify(ai.status));
  check("audit log chain seals intact", log.status.chainIntact, JSON.stringify(log.status));

  const verifiedAt = new Date().toISOString();
  const zip = buildZip(
    buildEvidencePackEntries({
      aiCsv: aiAuditCsv(ai.rows),
      logCsv: auditLogCsv(log.rows),
      aiStatus: ai.status,
      logStatus: log.status,
      verifiedAt,
    }),
  );

  // ---- Structural integrity ----------------------------------------------
  const { declaredCount, entries } = parseZip(zip);
  check(
    `EOCD declares ${EXPECTED_ENTRIES.length} entries`,
    declaredCount === EXPECTED_ENTRIES.length,
    `got ${declaredCount}`,
  );
  const names = entries.map((e) => e.name).sort();
  check(
    "central directory names exactly the expected files",
    JSON.stringify(names) === JSON.stringify(EXPECTED_ENTRIES),
    `got ${JSON.stringify(names)}`,
  );
  for (const e of entries) {
    check(`${e.name}: local header signature ok`, e.localSigOk);
    check(`${e.name}: sizes consistent (store method)`, e.sizesMatch);
    const actualCrc = crc32(e.content);
    check(
      `${e.name}: CRC-32 matches content and both headers agree`,
      actualCrc === e.centralCrc && actualCrc === e.localCrc,
      `content=${actualCrc.toString(16)} central=${e.centralCrc.toString(16)} local=${e.localCrc.toString(16)}`,
    );
    check(`${e.name}: not empty`, e.content.length > 0);
  }

  // ---- Content guarantees --------------------------------------------------
  const byName = new Map(entries.map((e) => [e.name, e.content.toString("utf8")]));
  check(
    "disclaimer constant is intact",
    EVIDENCE_PACK_DISCLAIMER.startsWith("Synthetic demonstration only"),
    EVIDENCE_PACK_DISCLAIMER,
  );
  for (const name of EXPECTED_ENTRIES.filter((n) => n.endsWith(".md"))) {
    check(
      `${name} carries the synthetic disclaimer`,
      (byName.get(name) ?? "").includes(EVIDENCE_PACK_DISCLAIMER),
    );
  }
  for (const name of ["ai-audit-trail.csv", "audit-log.csv"]) {
    const header = (byName.get(name) ?? "").split("\n")[0] ?? "";
    check(
      `${name} exposes hash-chain columns`,
      header.includes("entry_hash") && header.includes("prev_hash"),
      header,
    );
  }
  const readme = byName.get("README.md") ?? "";
  for (const name of EXPECTED_ENTRIES.filter((n) => n !== "README.md")) {
    check(`README indexes ${name}`, readme.includes(name));
  }

  await cleanup();
  if (failures > 0) {
    console.error(`${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("All evidence pack checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
