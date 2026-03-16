import { pgTable, serial, text, boolean, jsonb, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const employeesTable = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  departmentOnCall: boolean("department_on_call").notNull().default(false),
  er1: boolean("er1").notNull().default(false),
  er2: boolean("er2").notNull().default(false),
  wardOnCall: boolean("ward_on_call").notNull().default(false),
  geriatrics: boolean("geriatrics").notNull().default(false),
  extraAttributes: jsonb("extra_attributes").$type<Record<string, boolean>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEmployeeSchema = createInsertSchema(employeesTable).omit({ id: true, createdAt: true });
export const updateEmployeeSchema = insertEmployeeSchema.partial();

export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Employee = typeof employeesTable.$inferSelect;
