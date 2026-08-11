import { pgTable, text, timestamp, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const handoffsTable = pgTable(
  "handoffs",
  {
    id: text("id").primaryKey(),
    /** Auth user who owns this row — every signed-in user has an isolated world. */
    ownerId: text("owner_id").notNull(),
    customerId: text("customer_id").notNull(),
    advisorId: text("advisor_id").notNull(),
    /**
     * Assistant message this handoff was created from (e.g. a refusal).
     * Unique per owner/customer so concurrent duplicate submissions can't
     * create two handoffs for the same message. Null for legacy/scenario
     * handoffs, which are never deduped.
     */
    sourceMessageId: text("source_message_id"),
    /** Full Handoff payload (kind, status, summary, facts, citations, ...). */
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("handoffs_owner_customer_source_msg_uq").on(
      t.ownerId,
      t.customerId,
      t.sourceMessageId,
    ),
  ],
);

export const insertHandoffSchema = createInsertSchema(handoffsTable);
export type InsertHandoff = z.infer<typeof insertHandoffSchema>;
export type HandoffRow = typeof handoffsTable.$inferSelect;
