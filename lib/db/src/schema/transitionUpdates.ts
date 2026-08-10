import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Presenter-published transition updates. These merge into the customer
 * Transition Center change feed (on top of the fixed synthetic-world facts in
 * world.ts, which stay the single source of the story) and surface on Today.
 * Publishing is gated by the server-side educational-copy review.
 */
export const transitionUpdatesTable = pgTable("transition_updates", {
  id: text("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  /** Human date shown in the feed, stamped server-side from the frozen world clock. */
  dateLabel: text("date_label").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  /** positive | neutral | caution */
  tone: text("tone").notNull().default("neutral"),
  publishedBy: text("published_by").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTransitionUpdateSchema = createInsertSchema(transitionUpdatesTable);
export type InsertTransitionUpdate = z.infer<typeof insertTransitionUpdateSchema>;
export type TransitionUpdateRow = typeof transitionUpdatesTable.$inferSelect;
