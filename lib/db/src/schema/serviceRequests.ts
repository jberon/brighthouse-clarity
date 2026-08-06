import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const serviceRequestsTable = pgTable("service_requests", {
  id: text("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  customerId: text("customer_id").notNull(),
  intentId: text("intent_id").notNull(),
  intentTitle: text("intent_title").notNull(),
  status: text("status").notNull(),
  confirmationNumber: text("confirmation_number"),
  nextAction: text("next_action").notNull().default(""),
  /** Record<string, string> of collected workflow answers. */
  payload: jsonb("payload").notNull(),
  /** Array of { stage, state, date, detail }. */
  stages: jsonb("stages").notNull(),
  /** Array of { id, label, state, explanation }. */
  requirements: jsonb("requirements").notNull(),
  /** Array of { id, timestamp, title, detail }. */
  events: jsonb("events").notNull(),
  /** CallReadyCard object or null. */
  callReady: jsonb("call_ready"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertServiceRequestSchema =
  createInsertSchema(serviceRequestsTable);
export type InsertServiceRequest = z.infer<typeof insertServiceRequestSchema>;
export type ServiceRequestRow = typeof serviceRequestsTable.$inferSelect;
