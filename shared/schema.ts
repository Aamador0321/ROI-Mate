import { pgTable, text, serial, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const calculations = pgTable("calculations", {
  id: serial("id").primaryKey(),
  campaignName: text("campaign_name").notNull(),
  cost: numeric("cost").notNull(),
  revenue: numeric("revenue").notNull(),
  currency: text("currency").default("USD").notNull(),
  roiPercentage: numeric("roi_percentage").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCalculationSchema = createInsertSchema(calculations).omit({
  id: true,
  createdAt: true
}).extend({
  // Ensure we can handle both number and string inputs for numeric fields from forms
  cost: z.union([z.number(), z.string()]),
  revenue: z.union([z.number(), z.string()]),
  roiPercentage: z.union([z.number(), z.string()]),
});

export type Calculation = typeof calculations.$inferSelect;
export type InsertCalculation = z.infer<typeof insertCalculationSchema>;
