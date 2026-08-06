import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const conversationsTable = pgTable("conversations", {
  id: text("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  customerId: text("customer_id").notNull(),
  topic: text("topic"),
  /** Array of ChatMessage objects. */
  messages: jsonb("messages").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertConversationSchema = createInsertSchema(conversationsTable);
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type ConversationRow = typeof conversationsTable.$inferSelect;
