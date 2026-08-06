import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const interactionEventsTable = pgTable("interaction_events", {
  id: serial("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  customerId: text("customer_id"),
  eventType: text("event_type").notNull(),
  route: text("route"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertInteractionEventSchema = createInsertSchema(
  interactionEventsTable,
).omit({ id: true });
export type InsertInteractionEvent = z.infer<
  typeof insertInteractionEventSchema
>;
export type InteractionEventRow = typeof interactionEventsTable.$inferSelect;
