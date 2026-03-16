import React, { useState, useMemo } from "react";
import { useGetStats } from "@workspace/api-client-react";
import { BarChart2, User, Clock, CalendarDays, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "../components/ui";
import { cn } from "../lib/utils";

type Period = "month" | "year" | "5years";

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

function StatBar({ value, max, color = "primary" }: { value: number, max: number, color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden flex-1">
      <div
        className={cn("h-full rounded-full transition-all duration-700", `bg-${color}`)}
        style={{ width: `${pct}%`, backgroundColor: color === "primary" ? "hsl(var(--primary))" : color }}
      />
    </div>
  );
}

export default function StatsPage() {
  const [period, setPeriod] = useState<Period>("month");
  const dates = useMemo(() => getPeriodDates(period), [period]);
  const { data: stats, isLoading } = useGetStats({ startDate: dates.startDate, endDate: dates.endDate });

  const maxEmpShifts = Math.max(1, ...(stats?.byEmployee.map(e => e.totalShifts) ?? [0]));
  const maxShiftAssign = Math.max(1, ...(stats?.byShiftType.map(s => s.totalAssignments) ?? [0]));

  return (
    <div className="space-y-6">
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

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      ) : !stats ? (
        <div className="text-center p-12 text-muted-foreground">לא נמצאו נתונים</div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {/* By Employee */}
          <Card className="xl:col-span-2">
            <CardHeader className="pb-3 border-b border-border/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                משמרות לפי עובד
                <Badge variant="secondary" className="mr-auto">{stats.byEmployee.filter(e => e.totalShifts > 0).length} עובדים פעילים</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {stats.byEmployee.filter(e => e.totalShifts > 0).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">אין נתונים בתקופה זו</p>
              ) : (
                <div className="space-y-3">
                  {stats.byEmployee.filter(e => e.totalShifts > 0).map((emp, i) => (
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
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* By Shift Type */}
          <Card>
            <CardHeader className="pb-3 border-b border-border/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                פילוח לפי סוג משמרת
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {stats.byShiftType.filter(s => s.totalAssignments > 0).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">אין נתונים</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {stats.byShiftType.filter(s => s.totalAssignments > 0).map(shift => (
                    <div key={shift.shiftId} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium truncate">{shift.shiftName}</span>
                          <Badge variant="outline" className="text-xs flex-shrink-0 ml-auto">{shift.shiftCategory}</Badge>
                          <span className="text-xs font-bold text-primary flex-shrink-0">{shift.totalAssignments}</span>
                        </div>
                        <StatBar value={shift.totalAssignments} max={maxShiftAssign} color="hsl(195 70% 45%)" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* By Day - Top Employee Each Day */}
          <Card>
            <CardHeader className="pb-3 border-b border-border/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                עומס יומי - עובד מוביל
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {stats.byDay.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">אין נתונים</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {[...stats.byDay].sort((a, b) => b.totalShifts - a.totalShifts).slice(0, 30).map(day => {
                    const dateLabel = new Date(day.date + "T12:00:00").toLocaleDateString("he-IL", {
                      day: "numeric", month: "short", weekday: "short"
                    });
                    return (
                      <div key={day.date} className="flex items-center gap-3 py-1.5 border-b border-border/30 last:border-0">
                        <span className="text-xs text-muted-foreground w-24 flex-shrink-0">{dateLabel}</span>
                        <div className="flex-1">
                          {day.topEmployee ? (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-[10px]">
                                {day.topEmployee.substring(0, 2)}
                              </div>
                              <span className="text-sm font-medium truncate">{day.topEmployee}</span>
                              <Badge variant="secondary" className="text-xs mr-auto">{day.topEmployeeShifts} משמרות</Badge>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">אין שיבוצים</span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0">{day.totalShifts} סה״כ</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <Card className="xl:col-span-2">
            <CardHeader className="pb-3 border-b border-border/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                סיכום תקופה
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-muted/30 rounded-xl p-4 text-center border border-border/40">
                  <div className="text-3xl font-bold text-primary">
                    {stats.byEmployee.reduce((s, e) => s + e.totalShifts, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">סה״כ שיבוצים</div>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center border border-border/40">
                  <div className="text-3xl font-bold text-primary">
                    {stats.byEmployee.filter(e => e.totalShifts > 0).length}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">עובדים פעילים</div>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center border border-border/40">
                  <div className="text-3xl font-bold text-primary">
                    {stats.byDay.length}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">ימים עם שיבוצים</div>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center border border-border/40">
                  <div className="text-3xl font-bold text-primary">
                    {stats.byEmployee.length > 0
                      ? Math.round(stats.byEmployee.reduce((s, e) => s + e.totalShifts, 0) / Math.max(1, stats.byEmployee.filter(e => e.totalShifts > 0).length))
                      : 0}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">ממוצע משמרות לעובד</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
