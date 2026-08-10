import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Explainers an advisor has explicitly reviewed and shared into a client's
 * customer experience. Content is regenerated server-side at share time (the
 * browser never posts editable copy), disclosures ride along as part of the
 * row, and the read receipt (firstReadAt) is recorded server-side the first
 * time the client opens it.
 */
export const sharedExplainersTable = pgTable("shared_explainers", {
  id: text("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  advisorId: text("advisor_id").notNull(),
  customerId: text("customer_id").notNull(),
  topic: text("topic").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  /** { name, firm, phone, roleLabel } byline snapshot at share time. */
  preparedBy: jsonb("prepared_by").notNull(),
  /** string[] — required disclosures frozen with the content. */
  disclosures: jsonb("disclosures").notNull(),
  /** SourceRef[] — contract citations the explainer is grounded in. */
  sources: jsonb("sources").notNull(),
  sharedAt: timestamp("shared_at", { withTimezone: true }).notNull().defaultNow(),
  firstReadAt: timestamp("first_read_at", { withTimezone: true }),
  readCount: integer("read_count").notNull().default(0),
});

export const insertSharedExplainerSchema = createInsertSchema(sharedExplainersTable);
export type InsertSharedExplainer = z.infer<typeof insertSharedExplainerSchema>;
export type SharedExplainerRow = typeof sharedExplainersTable.$inferSelect;
