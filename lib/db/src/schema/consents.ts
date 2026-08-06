import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const consentsTable = pgTable("consents", {
  /** `${customerId}:${consentId}` */
  id: text("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  consentId: text("consent_id").notNull(),
  label: text("label").notNull(),
  description: text("description").notNull(),
  granted: boolean("granted").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertConsentSchema = createInsertSchema(consentsTable);
export type InsertConsent = z.infer<typeof insertConsentSchema>;
export type ConsentRow = typeof consentsTable.$inferSelect;
