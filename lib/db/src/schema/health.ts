import { pgTable, serial, text, integer, real, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const healthEntriesTable = pgTable("health_entries", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  steps: integer("steps"),
  heartRateAvg: real("heart_rate_avg"),
  heartRateMin: real("heart_rate_min"),
  heartRateMax: real("heart_rate_max"),
  sleepHours: real("sleep_hours"),
  sleepQuality: integer("sleep_quality"),
  caloriesBurned: integer("calories_burned"),
  caloriesIntake: integer("calories_intake"),
  weightKg: real("weight_kg"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertHealthEntrySchema = createInsertSchema(healthEntriesTable).omit({ id: true, createdAt: true });
export type InsertHealthEntry = z.infer<typeof insertHealthEntrySchema>;
export type HealthEntry = typeof healthEntriesTable.$inferSelect;
