import { Router } from "express";
import { db } from "@workspace/db";
import { exceptionsTable, employeesTable } from "@workspace/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { employeeId, startDate, endDate } = req.query;

  let query = db.select({
    id: exceptionsTable.id,
    employeeId: exceptionsTable.employeeId,
    employeeName: employeesTable.name,
    date: exceptionsTable.date,
    reason: exceptionsTable.reason,
    createdAt: exceptionsTable.createdAt,
  })
    .from(exceptionsTable)
    .leftJoin(employeesTable, eq(exceptionsTable.employeeId, employeesTable.id));

  const conditions = [];
  if (employeeId) {
    conditions.push(eq(exceptionsTable.employeeId, parseInt(employeeId as string)));
  }
  if (startDate) {
    conditions.push(gte(exceptionsTable.date, startDate as string));
  }
  if (endDate) {
    conditions.push(lte(exceptionsTable.date, endDate as string));
  }

  const results = conditions.length > 0
    ? await query.where(and(...conditions)).orderBy(exceptionsTable.date)
    : await query.orderBy(exceptionsTable.date);

  res.json(results.map(r => ({
    ...r,
    employeeName: r.employeeName ?? "Unknown",
  })));
});

router.post("/", async (req, res) => {
  const { employeeId, date, reason } = req.body;
  if (!employeeId || !date || !reason) {
    res.status(400).json({ error: "employeeId, date, and reason are required" });
    return;
  }
  const [exception] = await db.insert(exceptionsTable).values({
    employeeId: parseInt(employeeId),
    date,
    reason,
  }).returning();

  const [emp] = await db.select({ name: employeesTable.name }).from(employeesTable).where(eq(employeesTable.id, exception.employeeId));

  res.status(201).json({
    ...exception,
    employeeName: emp?.name ?? "Unknown",
  });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(exceptionsTable).where(eq(exceptionsTable.id, id));
  res.status(204).send();
});

export default router;
