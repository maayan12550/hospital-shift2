import { Router } from "express";
import { db } from "@workspace/db";
import { shiftsTable, employeesTable, exceptionsTable } from "@workspace/db/schema";
import { eq, and, not, inArray } from "drizzle-orm";

const router = Router();

router.get("/", async (_req, res) => {
  const shifts = await db.select().from(shiftsTable).orderBy(shiftsTable.category, shiftsTable.id);
  res.json(shifts);
});

router.post("/", async (req, res) => {
  const {
    name, category, requiresDepartmentOnCall, requiresEr1, requiresEr2,
    requiresWardOnCall, requiresGeriatrics, extraRequirements, maxAssignees
  } = req.body;
  if (!name || !category) {
    res.status(400).json({ error: "name and category are required" });
    return;
  }
  const [shift] = await db.insert(shiftsTable).values({
    name,
    category,
    requiresDepartmentOnCall: requiresDepartmentOnCall ?? false,
    requiresEr1: requiresEr1 ?? false,
    requiresEr2: requiresEr2 ?? false,
    requiresWardOnCall: requiresWardOnCall ?? false,
    requiresGeriatrics: requiresGeriatrics ?? false,
    extraRequirements: extraRequirements ?? {},
    maxAssignees: maxAssignees ?? 1,
  }).returning();
  res.status(201).json(shift);
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const {
    name, category, requiresDepartmentOnCall, requiresEr1, requiresEr2,
    requiresWardOnCall, requiresGeriatrics, extraRequirements, maxAssignees
  } = req.body;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (category !== undefined) updateData.category = category;
  if (requiresDepartmentOnCall !== undefined) updateData.requiresDepartmentOnCall = requiresDepartmentOnCall;
  if (requiresEr1 !== undefined) updateData.requiresEr1 = requiresEr1;
  if (requiresEr2 !== undefined) updateData.requiresEr2 = requiresEr2;
  if (requiresWardOnCall !== undefined) updateData.requiresWardOnCall = requiresWardOnCall;
  if (requiresGeriatrics !== undefined) updateData.requiresGeriatrics = requiresGeriatrics;
  if (extraRequirements !== undefined) updateData.extraRequirements = extraRequirements;
  if (maxAssignees !== undefined) updateData.maxAssignees = maxAssignees;

  const [shift] = await db.update(shiftsTable).set(updateData).where(eq(shiftsTable.id, id)).returning();
  if (!shift) {
    res.status(404).json({ error: "Shift not found" });
    return;
  }
  res.json(shift);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(shiftsTable).where(eq(shiftsTable.id, id));
  res.status(204).send();
});

router.get("/:id/eligible-employees", async (req, res) => {
  const shiftId = parseInt(req.params.id);
  const date = req.query.date as string;
  if (!date) {
    res.status(400).json({ error: "date query param required" });
    return;
  }

  const [shift] = await db.select().from(shiftsTable).where(eq(shiftsTable.id, shiftId));
  if (!shift) {
    res.status(404).json({ error: "Shift not found" });
    return;
  }

  const allEmployees = await db.select().from(employeesTable);

  // Get employees with exceptions on this date
  const exceptions = await db.select({ employeeId: exceptionsTable.employeeId })
    .from(exceptionsTable)
    .where(eq(exceptionsTable.date, date));
  const excludedIds = new Set(exceptions.map(e => e.employeeId));

  const eligible = allEmployees.filter(emp => {
    if (excludedIds.has(emp.id)) return false;
    if (shift.requiresDepartmentOnCall && !emp.departmentOnCall) return false;
    if (shift.requiresEr1 && !emp.er1) return false;
    if (shift.requiresEr2 && !emp.er2) return false;
    if (shift.requiresWardOnCall && !emp.wardOnCall) return false;
    if (shift.requiresGeriatrics && !emp.geriatrics) return false;
    // Check extra requirements
    const extra = (shift.extraRequirements as Record<string, boolean>) || {};
    for (const [key, required] of Object.entries(extra)) {
      if (required) {
        const empExtra = (emp.extraAttributes as Record<string, boolean>) || {};
        if (!empExtra[key]) return false;
      }
    }
    return true;
  });

  res.json(eligible);
});

export default router;
