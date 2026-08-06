import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const handoffsTable = pgTable("handoffs", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  advisorId: text("advisor_id").notNull(),
  /** Full Handoff payload (kind, status, summary, facts, citations, ...). */
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertHandoffSchema = createInsertSchema(handoffsTable);
export type InsertHandoff = z.infer<typeof insertHandoffSchema>;
export type HandoffRow = typeof handoffsTable.$inferSelect;
