import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const comprehensionRecordsTable = pgTable("comprehension_records", {
  id: serial("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  customerId: text("customer_id").notNull(),
  context: text("context").notNull(),
  stage: text("stage").notNull(),
  score: integer("score").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertComprehensionRecordSchema = createInsertSchema(
  comprehensionRecordsTable,
).omit({ id: true });
export type InsertComprehensionRecord = z.infer<
  typeof insertComprehensionRecordSchema
>;
export type ComprehensionRecordRow =
  typeof comprehensionRecordsTable.$inferSelect;
