import { pgTable, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const scenariosTable = pgTable("scenarios", {
  id: text("id").primaryKey(),
  /** Auth user who owns this row — every signed-in user has an isolated world. */
  ownerId: text("owner_id").notNull(),
  customerId: text("customer_id").notNull(),
  scenarioTypeId: text("scenario_type_id").notNull(),
  /** Full ScenarioResult payload as returned by the rules engine. */
  result: jsonb("result").notNull(),
  /** True once the customer explicitly keeps this run in "Saved & Shared". */
  saved: boolean("saved").notNull().default(false),
  sharedWithAdvisor: boolean("shared_with_advisor").notNull().default(false),
  sharedNote: text("shared_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertScenarioSchema = createInsertSchema(scenariosTable);
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type ScenarioRow = typeof scenariosTable.$inferSelect;
