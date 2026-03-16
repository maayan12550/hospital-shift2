import { pgTable, serial, text, boolean, jsonb, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shiftsTable = pgTable("shifts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  requiresDepartmentOnCall: boolean("requires_department_on_call").notNull().default(false),
  requiresEr1: boolean("requires_er1").notNull().default(false),
  requiresEr2: boolean("requires_er2").notNull().default(false),
  requiresWardOnCall: boolean("requires_ward_on_call").notNull().default(false),
  requiresGeriatrics: boolean("requires_geriatrics").notNull().default(false),
  extraRequirements: jsonb("extra_requirements").$type<Record<string, boolean>>().notNull().default({}),
  maxAssignees: integer("max_assignees").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertShiftSchema = createInsertSchema(shiftsTable).omit({ id: true, createdAt: true });
export const updateShiftSchema = insertShiftSchema.partial();

export type InsertShift = z.infer<typeof insertShiftSchema>;
export type Shift = typeof shiftsTable.$inferSelect;
