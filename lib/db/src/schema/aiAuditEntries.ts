import {
  pgTable,
  text,
  serial,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiAuditEntriesTable = pgTable("ai_audit_entries", {
  id: serial("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true })
    .notNull()
    .defaultNow(),
  question: text("question").notNull(),
  answerSummary: text("answer_summary").notNull(),
  /** Array of SourceRef. */
  citations: jsonb("citations").notNull(),
  confidence: text("confidence").notNull(),
  passedValidation: boolean("passed_validation").notNull(),
  validationNotes: jsonb("validation_notes").notNull(),
  flagged: boolean("flagged").notNull().default(false),
  model: text("model").notNull(),
  /** Tamper-evidence hash chain: sealed lazily by the evidence endpoints. */
  prevHash: text("prev_hash"),
  entryHash: text("entry_hash"),
});

export const insertAiAuditEntrySchema = createInsertSchema(
  aiAuditEntriesTable,
).omit({ id: true });
export type InsertAiAuditEntry = z.infer<typeof insertAiAuditEntrySchema>;
export type AiAuditEntryRow = typeof aiAuditEntriesTable.$inferSelect;
