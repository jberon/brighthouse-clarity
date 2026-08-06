import { pgTable, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const scenariosTable = pgTable("scenarios", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  scenarioTypeId: text("scenario_type_id").notNull(),
  /** Full ScenarioResult payload as returned by the rules engine. */
  result: jsonb("result").notNull(),
  sharedWithAdvisor: boolean("shared_with_advisor").notNull().default(false),
  sharedNote: text("shared_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertScenarioSchema = createInsertSchema(scenariosTable);
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type ScenarioRow = typeof scenariosTable.$inferSelect;
