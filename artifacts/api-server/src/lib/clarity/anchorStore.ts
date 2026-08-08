/**
 * Evidence chain-head anchors, persisted in App Storage (Google Cloud
 * Storage via the Replit sidecar) — deliberately OUTSIDE the Postgres
 * database that holds the audited rows.
 *
 * Threat model: a writer with database access can edit/delete audit rows and
 * any in-database checkpoint. They cannot touch this bucket, so the sealed
 * chain head survives and verification fails closed on truncation/rewrite.
 * Demo resets do not delete anchors; they advance an epoch recorded in an
 * append-only log inside the anchor object.
 */
import { Storage, type File } from "@google-cloud/storage";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export interface EvidenceAnchor {
  ownerId: string;
  chain: string;
  /** Chain epoch — advanced (never reset) on demo reset. */
  epoch: number;
  /** Sealed entry count at the anchor head. */
  entries: number;
  /** Chain head hash at `entries`. */
  headHash: string;
  /** HMAC(SESSION_SECRET) over ownerId|chain|epoch|entries|headHash. */
  signature: string;
  updatedAt: string;
  /** Append-only record of epoch transitions (e.g. audited demo resets). */
  epochLog: { epoch: number; reason: string; at: string }[];
}

function anchorFile(ownerId: string, chain: string): File {
  const dir = process.env.PRIVATE_OBJECT_DIR;
  if (!dir) {
    throw new Error("PRIVATE_OBJECT_DIR not set — App Storage is required for evidence anchors.");
  }
  const parts = dir.replace(/^\/+/, "").split("/");
  const bucketName = parts[0]!;
  const prefix = parts.slice(1).join("/");
  const name = `${prefix ? `${prefix}/` : ""}evidence-anchors/${ownerId}/${chain}.json`;
  return objectStorageClient.bucket(bucketName).file(name);
}

export async function readAnchor(ownerId: string, chain: string): Promise<EvidenceAnchor | null> {
  const file = anchorFile(ownerId, chain);
  const [exists] = await file.exists();
  if (!exists) return null;
  const [buf] = await file.download();
  return JSON.parse(buf.toString("utf8")) as EvidenceAnchor;
}

export async function writeAnchor(anchor: EvidenceAnchor): Promise<void> {
  await anchorFile(anchor.ownerId, anchor.chain).save(JSON.stringify(anchor, null, 2), {
    contentType: "application/json",
  });
}

/** Test/maintenance helper — not used by application flows. */
export async function deleteAnchor(ownerId: string, chain: string): Promise<void> {
  const file = anchorFile(ownerId, chain);
  const [exists] = await file.exists();
  if (exists) await file.delete();
}
