import React, { useState, useMemo } from "react";
import { useGetStats, useListEmployees } from "@workspace/api-client-react";
import { BarChart2, User, Clock, CalendarDays, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "../components/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui";
import { cn } from "../lib/utils";

type Period = "month" | "year" | "5years";
type Tab = "employee" | "daily" | "summary";

const DOW_LABELS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const DOW_SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function getPeriodDates(period: Period): { startDate: string; endDate: string; label: string } {
  const now = new Date();
  const end = now.toISOString().split("T")[0];
  let start: Date;
  let label: string;
  if (period === "month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    label = "החודש הנוכחי";
  } else if (period === "year") {
    start = new Date(now.getFullYear(), 0, 1);
    label = "השנה הנוכחית";
  } else {
    start = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());
    label = "5 שנים אחרונות";
  }
  return { startDate: start.toISOString().split("T")[0], endDate: end, label };
}

function StatBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden flex-1">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color ?? "hsl(var(--primary))" }}
      />
    </div>
  );
}

function DowBar({ counts }: { counts: number[] }) {
  const max = Math.max(1, ...counts);
  return (
    <div className="flex gap-1 items-end h-14">
      {counts.map((c, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
          <span className="text-[9px] text-muted-foreground font-medium">{c > 0 ? c : ""}</span>
          <div
            className={cn("w-full rounded-t transition-all duration-500", i === 5 ? "bg-amber-400" : i === 6 ? "bg-amber-500" : "bg-primary/70")}
            style={{ height: `${(c / max) * 36 + 4}px` }}
          />
          <span className="text-[9px] text-muted-foreground">{DOW_SHORT[i]}</span>
        </div>
      ))}
    </div>
  );
}

export default function StatsPage() {
  const [period, setPeriod] = useState<Period>("month");
  const [tab, setTab] = useState<Tab>("employee");
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const dates = useMemo(() => getPeriodDates(period), [period]);
  const { data: employees = [] } = useListEmployees();
  const safeEmployees = Array.isArray(employees) ? employees : [];

  const { data: stats, isLoading } = useGetStats({
    startDate: dates.startDate,
    endDate: dates.endDate,
  });

  const { data: empStats, isLoading: loadingEmpStats } = useGetStats({
    startDate: dates.startDate,
    endDate: dates.endDate,
    employeeId: selectedEmpId ? parseInt(selectedEmpId) : undefined,
  });

  const detail = empStats?.employeeDetail ?? null;
  const safeStats = {
    byDay: Array.isArray(stats?.byDay) ? stats.byDay : [],
    byEmployee: Array.isArray(stats?.byEmployee) ? stats.byEmployee : [],
    byShiftType: Array.isArray(stats?.byShiftType) ? stats.byShiftType : [],
  };

  const dayOfWeekTotals = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const day of safeStats.byDay) {
      totals[day.dayOfWeek] = (totals[day.dayOfWeek] ?? 0) + (day.totalShifts ?? 0);
    }
    return totals;
  }, [safeStats.byDay]);

  const activeEmployees = safeStats.byEmployee.filter(e => e?.totalShifts > 0);
  const maxEmpShifts = Math.max(1, ...activeEmployees.map(e => e.totalShifts ?? 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card p-5 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-primary" /> סטטיסטיקות
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{dates.label} · {dates.startDate} עד {dates.endDate}</p>
        </div>
        <div className="flex gap-2 bg-muted/40 p-1 rounded-xl border border-border/50">
          {(["month", "year", "5years"] as Period[]).map(p => (
            <Button
              key={p}
              variant={period === p ? "default" : "ghost"}
              size="sm"
              onClick={() => setPeriod(p)}
              className="rounded-lg"
            >
              {p === "month" ? "חודש" : p === "year" ? "שנה" : "5 שנים"}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex gap-1 bg-muted/30 p-1 rounded-xl border border-border/50 w-fit">
        {([["employee", "לפי עובד"], ["daily", "עומס יומי"], ["summary", "סיכום"]] as [Tab, string][]).map(([t, label]) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab(t)}
            className="rounded-lg"
          >
            {label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      ) : !stats ? (
        <div className="text-center p-12 text-muted-foreground">לא נמצאו נתונים</div>
      ) : (
        <>
          {tab === "employee" && (
            <div className="space-y-4">
              <Card>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-primary flex-shrink-0" />
                    <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                      <SelectTrigger className="flex-1 max-w-xs">
                        <SelectValue placeholder="בחר עובד לצפייה מפורטת" />
                      </SelectTrigger>
                      <SelectContent>
                        {safeEmployees.map(e => (
                          <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedEmpId && (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedEmpId("")}>נקה</Button>
                    )}
                  </div>

                  {selectedEmpId && (
                    loadingEmpStats ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                      </div>
                    ) : detail ? (
                      <div className="space-y-5 pt-2 border-t border-border/30">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-muted/30 rounded-xl p-3 text-center border border-border/40">
                            <div className="text-2xl font-bold text-primary">{detail.totalShifts}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">סה״כ משמרות</div>
                          </div>
                          <div className="bg-muted/30 rounded-xl p-3 text-center border border-border/40">
                            <div className="text-2xl font-bold text-primary">{Object.keys(detail.byShiftType).length}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">סוגי משמרות</div>
                          </div>
                          <div className="bg-muted/30 rounded-xl p-3 text-center border border-border/40">
                            <div className="text-2xl font-bold text-amber-500">{(detail.byDayOfWeek[5] ?? 0) + (detail.byDayOfWeek[6] ?? 0)}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">ש׳ + ו׳</div>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-muted-foreground mb-2">פילוח לפי ימי שבוע</p>
                          <DowBar counts={detail.byDayOfWeek} />
                          <div className="grid grid-cols-7 gap-0.5 mt-1">
                            {DOW_LABELS.map((d, i) => (
                              <div key={i} className="text-center text-[10px] text-muted-foreground">{detail.byDayOfWeek[i]}</div>
                            ))}
                          </div>
                        </div>

                        {Object.keys(detail.byShiftType).length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground mb-2">פילוח לפי סוג משמרת</p>
                            <div className="space-y-2">
                              {Object.entries(detail.byShiftType).sort((a, b) => b[1] - a[1]).map(([name, count]) => {
                                const max = Math.max(1, ...Object.values(detail.byShiftType));
                                return (
                                  <div key={name} className="flex items-center gap-2">
                                    <span className="text-sm w-32 truncate flex-shrink-0">{name}</span>
                                    <StatBar value={count} max={max} />
                                    <span className="text-sm font-bold text-primary w-5 text-left">{count}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {detail.shifts.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground mb-2">היסטוריית משמרות</p>
                            <div className="max-h-72 overflow-y-auto space-y-1">
                              {detail.shifts.map((s, i) => {
                                const dateLabel = new Date(s.date + "T12:00:00").toLocaleDateString("he-IL", {
                                  weekday: "short", day: "numeric", month: "short"
                                });
                                const isWeekend = s.dayOfWeek === 5 || s.dayOfWeek === 6;
                                return (
                                  <div key={i} className={cn(
                                    "flex items-center gap-2 py-1.5 px-3 rounded-lg text-sm border border-transparent",
                                    isWeekend ? "bg-amber-50/60 dark:bg-amber-900/10" : "bg-muted/20"
                                  )}>
                                    <span className="text-muted-foreground w-28 flex-shrink-0 text-xs">{dateLabel}</span>
                                    <span className="font-medium flex-1">{s.shiftName}</span>
                                    <Badge variant="outline" className="text-xs">{s.shiftCategory}</Badge>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground text-sm">אין משמרות בתקופה זו</div>
                    )
                  )}

                  {!selectedEmpId && (
                    <div className="space-y-3 pt-2 border-t border-border/30">
                      <p className="text-xs font-semibold text-muted-foreground">סקירת כל העובדים ({activeEmployees.length} פעילים)</p>
                      {activeEmployees.length === 0 ? (
                        <p className="text-center text-muted-foreground py-4 text-sm">אין נתונים בתקופה זו</p>
                      ) : activeEmployees.map((emp, i) => (
                        <div key={emp.employeeId} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-muted-foreground w-5 text-left">{i + 1}</span>
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
                            {emp.employeeName.substring(0, 2)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-semibold truncate">{emp.employeeName}</span>
                              <span className="text-xs text-muted-foreground mr-auto flex-shrink-0">{emp.totalShifts} משמרות</span>
                            </div>
                            <StatBar value={emp.totalShifts} max={maxEmpShifts} />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => setSelectedEmpId(emp.employeeId.toString())}
                          >
                            פרטים
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {tab === "daily" && (
            <div className="space-y-4">
              <div className="grid grid-cols-7 gap-2">
                {DOW_LABELS.map((d, i) => (
                  <div key={i} className={cn("text-center p-2 rounded-xl border border-border/40 bg-muted/20", (i === 5 || i === 6) && "bg-amber-50/50 dark:bg-amber-900/10 border-amber-200/50")}>
                    <div className="text-xs text-muted-foreground">{d}</div>
                    <div className={cn("text-lg font-bold", (i === 5 || i === 6) ? "text-amber-600" : "text-primary")}>{dayOfWeekTotals[i]}</div>
                    <div className="text-[10px] text-muted-foreground">שיבוצים</div>
                  </div>
                ))}
              </div>

              <Card>
                <CardHeader className="pb-3 border-b border-border/30">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-primary" />
                    עומס יומי מפורט
                    <Badge variant="secondary" className="mr-auto">{safeStats.byDay.length} ימים</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {safeStats.byDay.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">אין נתונים</p>
                  ) : (
                    <div className="divide-y divide-border/30">
                      {safeStats.byDay.map(day => {
                        const dateLabel = new Date(day.date + "T12:00:00").toLocaleDateString("he-IL", {
                          weekday: "short", day: "numeric", month: "short"
                        });
                        const isWeekend = day.dayOfWeek === 5 || day.dayOfWeek === 6;
                        const isExpanded = expandedDay === day.date;

                        return (
                          <div
                            key={day.date}
                            className={cn(isWeekend && "bg-amber-50/30 dark:bg-amber-900/5")}
                          >
                            <div
                              className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                              onClick={() => setExpandedDay(isExpanded ? null : day.date)}
                            >
                              <span className={cn("text-xs font-medium w-24 flex-shrink-0", isWeekend && "text-amber-700 dark:text-amber-400")}>{dateLabel}</span>
                              <div className="flex-1 flex flex-wrap gap-1">
                                {day.employees.slice(0, 4).map(emp => (
                                  <span key={emp.employeeId} className="text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5 font-medium">
                                    {emp.employeeName} ({emp.shiftCount})
                                  </span>
                                ))}
                                {day.employees.length > 4 && (
                                  <span className="text-xs text-muted-foreground">+{day.employees.length - 4} נוספים</span>
                                )}
                              </div>
                              <span className="text-xs font-bold text-primary flex-shrink-0">{day.totalShifts} משמרות</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
                            </div>

                            {isExpanded && (
                              <div className="px-4 pb-3 space-y-1.5">
                                {day.employees.map(emp => (
                                  <div key={emp.employeeId} className="flex items-start gap-2 text-sm">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px] flex-shrink-0 mt-0.5">
                                      {emp.employeeName.substring(0, 2)}
                                    </div>
                                    <div className="flex-1">
                                      <span className="font-medium">{emp.employeeName}</span>
                                      <span className="text-muted-foreground mr-1">({emp.shiftCount} משמרות)</span>
                                      <div className="text-xs text-muted-foreground mt-0.5">{emp.shiftNames.join(" · ")}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {tab === "summary" && (
            <div className="grid gap-5 xl:grid-cols-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 xl:col-span-2">
                {[
                  { label: "סה״כ שיבוצים", value: safeStats.byEmployee.reduce((s, e) => s + e.totalShifts, 0) },
                  { label: "עובדים פעילים", value: activeEmployees.length },
                  { label: "ימים עם שיבוצים", value: safeStats.byDay.length },
                  {
                    label: "ממוצע לעובד",
                    value: activeEmployees.length > 0
                      ? Math.round(safeStats.byEmployee.reduce((s, e) => s + e.totalShifts, 0) / activeEmployees.length)
                      : 0
                  },
                ].map(stat => (
                  <div key={stat.label} className="bg-card rounded-xl p-4 text-center border border-border/40 shadow-sm">
                    <div className="text-3xl font-bold text-primary">{stat.value}</div>
                    <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>

              <Card>
                <CardHeader className="pb-3 border-b border-border/30">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> פילוח לפי סוג משמרת
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-2.5">
                  {safeStats.byShiftType.filter(s => s.totalAssignments > 0).length === 0 ? (
                    <p className="text-center text-muted-foreground py-4 text-sm">אין נתונים</p>
                  ) : safeStats.byShiftType.filter(s => s.totalAssignments > 0).map(shift => {
                    const max = Math.max(1, ...safeStats.byShiftType.map(s => s.totalAssignments));
                    return (
                      <div key={shift.shiftId} className="flex items-center gap-2">
                        <span className="text-sm truncate flex-1">{shift.shiftName}</span>
                        <StatBar value={shift.totalAssignments} max={max} color="hsl(195 70% 45%)" />
                        <span className="text-sm font-bold text-primary w-6 text-left">{shift.totalAssignments}</span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3 border-b border-border/30">
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" /> התפלגות לפי יום בשבוע
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5">
                  <DowBar counts={dayOfWeekTotals} />
                  <div className="grid grid-cols-7 gap-0.5 mt-2">
                    {DOW_LABELS.map((d, i) => (
                      <div key={i} className="text-center">
                        <div className="text-xs font-bold text-primary">{dayOfWeekTotals[i]}</div>
                        <div className="text-[10px] text-muted-foreground">{d.slice(0, 3)}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
