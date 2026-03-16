import { pgTable, serial, integer, text, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employeesTable } from "./employees";

export const exceptionsTable = pgTable("exceptions", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertExceptionSchema = createInsertSchema(exceptionsTable).omit({ id: true, createdAt: true });

export type InsertException = z.infer<typeof insertExceptionSchema>;
export type Exception = typeof exceptionsTable.$inferSelect;
