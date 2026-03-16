import { Router } from "express";
import { db } from "@workspace/db";
import { schedulesTable, shiftsTable, employeesTable } from "@workspace/db/schema";
import { eq, and, gte, lte, inArray, isNotNull } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    res.status(400).json({ error: "startDate and endDate are required" });
    return;
  }

  const schedules = await db.select({
    id: schedulesTable.id,
    date: schedulesTable.date,
    shiftId: schedulesTable.shiftId,
    employeeId: schedulesTable.employeeId,
  })
    .from(schedulesTable)
    .where(and(
      gte(schedulesTable.date, startDate as string),
      lte(schedulesTable.date, endDate as string),
      isNotNull(schedulesTable.employeeId),
    ));

  const allEmployees = await db.select().from(employeesTable);
  const allShifts = await db.select().from(shiftsTable);

  const empMap = new Map(allEmployees.map(e => [e.id, e]));
  const shiftMap = new Map(allShifts.map(s => [s.id, s]));

  // By employee
  const empStats = new Map<number, { totalShifts: number; byShiftType: Record<string, number> }>();
  for (const s of schedules) {
    if (!s.employeeId) continue;
    if (!empStats.has(s.employeeId)) {
      empStats.set(s.employeeId, { totalShifts: 0, byShiftType: {} });
    }
    const stat = empStats.get(s.employeeId)!;
    stat.totalShifts++;
    const shiftName = shiftMap.get(s.shiftId)?.name ?? "Unknown";
    stat.byShiftType[shiftName] = (stat.byShiftType[shiftName] ?? 0) + 1;
  }

  const byEmployee = allEmployees.map(emp => ({
    employeeId: emp.id,
    employeeName: emp.name,
    totalShifts: empStats.get(emp.id)?.totalShifts ?? 0,
    byShiftType: empStats.get(emp.id)?.byShiftType ?? {},
  })).sort((a, b) => b.totalShifts - a.totalShifts);

  // By shift type
  const shiftStats = new Map<number, number>();
  for (const s of schedules) {
    shiftStats.set(s.shiftId, (shiftStats.get(s.shiftId) ?? 0) + 1);
  }
  const byShiftType = allShifts.map(shift => ({
    shiftId: shift.id,
    shiftName: shift.name,
    shiftCategory: shift.category,
    totalAssignments: shiftStats.get(shift.id) ?? 0,
  })).sort((a, b) => b.totalAssignments - a.totalAssignments);

  // By day
  const dayStats = new Map<string, Map<number, number>>();
  for (const s of schedules) {
    if (!s.employeeId) continue;
    if (!dayStats.has(s.date)) dayStats.set(s.date, new Map());
    const dayMap = dayStats.get(s.date)!;
    dayMap.set(s.employeeId, (dayMap.get(s.employeeId) ?? 0) + 1);
  }

  // Count total shifts per day (including unassigned)
  const dayTotals = new Map<string, number>();
  for (const s of schedules) {
    dayTotals.set(s.date, (dayTotals.get(s.date) ?? 0) + 1);
  }

  const byDay = [...new Set([...dayStats.keys(), ...dayTotals.keys()])].sort().map(date => {
    const empDayMap = dayStats.get(date);
    let topEmployee: string | null = null;
    let topEmployeeShifts = 0;
    if (empDayMap) {
      for (const [empId, count] of empDayMap.entries()) {
        if (count > topEmployeeShifts) {
          topEmployeeShifts = count;
          topEmployee = empMap.get(empId)?.name ?? null;
        }
      }
    }
    return {
      date,
      topEmployee,
      topEmployeeShifts,
      totalShifts: dayTotals.get(date) ?? 0,
    };
  });

  res.json({ byEmployee, byShiftType, byDay });
});

export default router;
