import { Router } from "express";
import { db } from "@workspace/db";
import { schedulesTable, shiftsTable, employeesTable, exceptionsTable } from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";

const router = Router();

async function enrichSchedule(schedules: Array<{ id: number; date: string; shiftId: number; employeeId: number | null; createdAt: Date }>) {
  const shiftIds = [...new Set(schedules.map(s => s.shiftId))];
  const employeeIds = [...new Set(schedules.map(s => s.employeeId).filter((id): id is number => id !== null))];

  const shifts = shiftIds.length > 0
    ? await db.select().from(shiftsTable).where(inArray(shiftsTable.id, shiftIds))
    : [];
  const employees = employeeIds.length > 0
    ? await db.select().from(employeesTable).where(inArray(employeesTable.id, employeeIds))
    : [];

  const shiftMap = new Map(shifts.map(s => [s.id, s]));
  const empMap = new Map(employees.map(e => [e.id, e]));

  return schedules.map(s => {
    const shift = shiftMap.get(s.shiftId);
    const emp = s.employeeId ? empMap.get(s.employeeId) : null;
    return {
      id: s.id,
      date: s.date,
      shiftId: s.shiftId,
      shiftName: shift?.name ?? "Unknown",
      shiftCategory: shift?.category ?? "Unknown",
      employeeId: s.employeeId ?? null,
      employeeName: emp?.name ?? null,
      createdAt: s.createdAt,
    };
  });
}

router.get("/", async (req, res) => {
  const { date } = req.query;
  let schedules;
  if (date) {
    schedules = await db.select().from(schedulesTable).where(eq(schedulesTable.date, date as string)).orderBy(schedulesTable.shiftId);
  } else {
    schedules = await db.select().from(schedulesTable).orderBy(schedulesTable.date, schedulesTable.shiftId);
  }
  const enriched = await enrichSchedule(schedules);
  res.json(enriched);
});

router.post("/auto-assign", async (req, res) => {
  const { date, shiftIds } = req.body;
  if (!date) {
    res.status(400).json({ error: "date is required" });
    return;
  }

  let shifts;
  if (shiftIds && shiftIds.length > 0) {
    shifts = await db.select().from(shiftsTable).where(inArray(shiftsTable.id, shiftIds));
  } else {
    shifts = await db.select().from(shiftsTable);
  }

  const allEmployees = await db.select().from(employeesTable);

  // Get employees with exceptions on this date
  const exceptions = await db.select({ employeeId: exceptionsTable.employeeId })
    .from(exceptionsTable)
    .where(eq(exceptionsTable.date, date));
  const excludedIds = new Set(exceptions.map(e => e.employeeId));

  // Get existing schedules for this date to avoid double-assigning
  const existingSchedules = await db.select().from(schedulesTable).where(eq(schedulesTable.date, date));
  const assignedShiftIds = new Set(existingSchedules.map(s => s.shiftId));
  const assignedEmployeeIds = new Set(existingSchedules.map(s => s.employeeId).filter((id): id is number => id !== null));

  function getEligible(shift: typeof shifts[0]) {
    return allEmployees.filter(emp => {
      if (excludedIds.has(emp.id)) return false;
      if (assignedEmployeeIds.has(emp.id)) return false;
      if (shift.requiresDepartmentOnCall && !emp.departmentOnCall) return false;
      if (shift.requiresEr1 && !emp.er1) return false;
      if (shift.requiresEr2 && !emp.er2) return false;
      if (shift.requiresWardOnCall && !emp.wardOnCall) return false;
      if (shift.requiresGeriatrics && !emp.geriatrics) return false;
      const extra = (shift.extraRequirements as Record<string, boolean>) || {};
      for (const [key, required] of Object.entries(extra)) {
        if (required) {
          const empExtra = (emp.extraAttributes as Record<string, boolean>) || {};
          if (!empExtra[key]) return false;
        }
      }
      return true;
    });
  }

  const newEntries: Array<{ date: string; shiftId: number; employeeId: number | null }> = [];

  for (const shift of shifts) {
    if (assignedShiftIds.has(shift.id)) continue;

    for (let slot = 0; slot < shift.maxAssignees; slot++) {
      const eligible = getEligible(shift);
      if (eligible.length > 0) {
        // Pick random eligible employee
        const chosen = eligible[Math.floor(Math.random() * eligible.length)];
        assignedEmployeeIds.add(chosen.id);
        newEntries.push({ date, shiftId: shift.id, employeeId: chosen.id });
      } else {
        newEntries.push({ date, shiftId: shift.id, employeeId: null });
      }
    }
  }

  if (newEntries.length > 0) {
    await db.insert(schedulesTable).values(newEntries);
  }

  const updatedSchedules = await db.select().from(schedulesTable).where(eq(schedulesTable.date, date)).orderBy(schedulesTable.shiftId);
  const enriched = await enrichSchedule(updatedSchedules);
  res.json(enriched);
});

router.post("/", async (req, res) => {
  const { date, shiftId, employeeId } = req.body;
  if (!date || !shiftId) {
    res.status(400).json({ error: "date and shiftId are required" });
    return;
  }
  const [entry] = await db.insert(schedulesTable).values({
    date,
    shiftId: parseInt(shiftId),
    employeeId: employeeId ? parseInt(employeeId) : null,
  }).returning();

  const enriched = await enrichSchedule([entry]);
  res.status(201).json(enriched[0]);
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { employeeId } = req.body;
  const [entry] = await db.update(schedulesTable)
    .set({ employeeId: employeeId === null ? null : (employeeId ? parseInt(employeeId) : undefined) })
    .where(eq(schedulesTable.id, id))
    .returning();
  if (!entry) {
    res.status(404).json({ error: "Schedule entry not found" });
    return;
  }
  const enriched = await enrichSchedule([entry]);
  res.json(enriched[0]);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(schedulesTable).where(eq(schedulesTable.id, id));
  res.status(204).send();
});

export default router;
