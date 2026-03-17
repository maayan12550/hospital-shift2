import { Router } from "express";
import { db } from "@workspace/db";
import { schedulesTable, shiftsTable, employeesTable } from "@workspace/db/schema";
import { and, gte, lte, isNotNull, eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { startDate, endDate, employeeId } = req.query;
  if (!startDate || !endDate) {
    res.status(400).json({ error: "startDate and endDate are required" });
    return;
  }

  const baseConditions = [
    gte(schedulesTable.date, startDate as string),
    lte(schedulesTable.date, endDate as string),
    isNotNull(schedulesTable.employeeId),
  ];

  const schedules = await db.select({
    id: schedulesTable.id,
    date: schedulesTable.date,
    shiftId: schedulesTable.shiftId,
    employeeId: schedulesTable.employeeId,
  })
    .from(schedulesTable)
    .where(and(...baseConditions));

  const allEmployees = await db.select().from(employeesTable);
  const allShifts = await db.select().from(shiftsTable);

  const empMap = new Map(allEmployees.map(e => [e.id, e]));
  const shiftMap = new Map(allShifts.map(s => [s.id, s]));

  // By employee
  const empStats = new Map<number, { totalShifts: number; byShiftType: Record<string, number>; byDayOfWeek: number[] }>();
  for (const s of schedules) {
    if (!s.employeeId) continue;
    if (!empStats.has(s.employeeId)) {
      empStats.set(s.employeeId, { totalShifts: 0, byShiftType: {}, byDayOfWeek: [0, 0, 0, 0, 0, 0, 0] });
    }
    const stat = empStats.get(s.employeeId)!;
    stat.totalShifts++;
    const shiftName = shiftMap.get(s.shiftId)?.name ?? "Unknown";
    stat.byShiftType[shiftName] = (stat.byShiftType[shiftName] ?? 0) + 1;
    const dow = new Date(s.date + "T12:00:00").getDay();
    stat.byDayOfWeek[dow]++;
  }

  const byEmployee = allEmployees.map(emp => ({
    employeeId: emp.id,
    employeeName: emp.name,
    totalShifts: empStats.get(emp.id)?.totalShifts ?? 0,
    byShiftType: empStats.get(emp.id)?.byShiftType ?? {},
    byDayOfWeek: empStats.get(emp.id)?.byDayOfWeek ?? [0, 0, 0, 0, 0, 0, 0],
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

  // By day — with employee breakdown
  const dayMap = new Map<string, Map<number, { shiftCount: number; shiftNames: string[] }>>();
  for (const s of schedules) {
    if (!s.employeeId) continue;
    if (!dayMap.has(s.date)) dayMap.set(s.date, new Map());
    const empMap2 = dayMap.get(s.date)!;
    if (!empMap2.has(s.employeeId)) empMap2.set(s.employeeId, { shiftCount: 0, shiftNames: [] });
    const empDay = empMap2.get(s.employeeId)!;
    empDay.shiftCount++;
    const shiftName = shiftMap.get(s.shiftId)?.name;
    if (shiftName) empDay.shiftNames.push(shiftName);
  }

  const byDay = [...dayMap.keys()].sort().map(date => {
    const empDayMap = dayMap.get(date)!;
    const employees = [...empDayMap.entries()].map(([empId, data]) => ({
      employeeId: empId,
      employeeName: empMap.get(empId)?.name ?? "Unknown",
      shiftCount: data.shiftCount,
      shiftNames: data.shiftNames,
    })).sort((a, b) => b.shiftCount - a.shiftCount);

    return {
      date,
      dayOfWeek: new Date(date + "T12:00:00").getDay(),
      totalShifts: employees.reduce((s, e) => s + e.shiftCount, 0),
      employees,
    };
  });

  // Optional employee detail
  let employeeDetail = null;
  if (employeeId) {
    const empId = parseInt(employeeId as string);
    const emp = allEmployees.find(e => e.id === empId);
    if (emp) {
      const empSchedules = schedules.filter(s => s.employeeId === empId);
      const byShiftTypeDetail: Record<string, number> = {};
      const byDayOfWeek = [0, 0, 0, 0, 0, 0, 0];
      const shifts = empSchedules.map(s => {
        const shift = shiftMap.get(s.shiftId);
        const dow = new Date(s.date + "T12:00:00").getDay();
        byDayOfWeek[dow]++;
        const shiftName = shift?.name ?? "Unknown";
        byShiftTypeDetail[shiftName] = (byShiftTypeDetail[shiftName] ?? 0) + 1;
        return {
          date: s.date,
          dayOfWeek: dow,
          shiftName,
          shiftCategory: shift?.category ?? "Unknown",
        };
      }).sort((a, b) => a.date.localeCompare(b.date));

      employeeDetail = {
        employeeId: empId,
        employeeName: emp.name,
        totalShifts: empSchedules.length,
        byShiftType: byShiftTypeDetail,
        byDayOfWeek,
        shifts,
      };
    }
  }

  res.json({ byEmployee, byShiftType, byDay, employeeDetail });
});

export default router;
