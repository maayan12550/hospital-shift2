import React, { useState, useMemo } from "react";
import {
  useListSchedules,
  useListShifts,
  useAutoAssignSchedule,
  useCreateScheduleEntry,
  useUpdateScheduleEntry,
  useDeleteScheduleEntry,
  getListSchedulesQueryKey,
  useGetEligibleEmployees,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatShortDate, cn } from "../lib/utils";
import {
  ChevronLeft, ChevronRight, Zap, UserPlus, AlertTriangle, X, Send, Calendar,
} from "lucide-react";
import {
  Button, Card, CardContent, CardHeader, CardTitle, Badge,
  Dialog, DialogContent, DialogHeader, DialogTitle,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui";

const HEBREW_DAYS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const HEBREW_MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"
];

function getMonthDays(year: number, month: number) {
  const days: Date[] = [];
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  // Pad start: week starts Sunday (0)
  const startPad = first.getDay();
  for (let i = startPad; i > 0; i--) {
    const d = new Date(year, month, 1 - i);
    days.push(d);
  }
  for (let d = 1; d <= last.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  // Pad end to fill last row
  const endPad = 6 - last.getDay();
  for (let i = 1; i <= endPad; i++) {
    days.push(new Date(year, month + 1, i));
  }
  return days;
}

function AssignDialogContent({ shift, date, existingEntryId, onClose }: { shift: any, date: string, existingEntryId?: number, onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: eligibleEmployees = [], isLoading } = useGetEligibleEmployees(shift.id, { date });
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");

  const createMut = useCreateScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) } });
  const updateMut = useUpdateScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) } });
  const deleteMut = useDeleteScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) } });

  const handleSave = () => {
    if (!selectedEmpId) return;
    const empId = parseInt(selectedEmpId);
    if (existingEntryId) {
      updateMut.mutate({ id: existingEntryId, data: { employeeId: empId } });
    } else {
      createMut.mutate({ data: { date, shiftId: shift.id, employeeId: empId } });
    }
    onClose();
  };

  const handleClear = () => {
    if (existingEntryId) deleteMut.mutate({ id: existingEntryId });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-primary">שיבוץ עובד: {shift.name}</DialogTitle>
        <p className="text-sm text-muted-foreground">{new Date(date + "T12:00:00").toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      </DialogHeader>
      <div className="py-4 space-y-4">
        {isLoading ? (
          <div className="text-center text-muted-foreground py-4">מחפש עובדים מתאימים...</div>
        ) : eligibleEmployees.length === 0 ? (
          <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>אין עובדים מתאימים/פנויים למשמרת זו ביום הנבחר.</span>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-sm font-semibold">בחר עובד פנוי העומד בדרישות</label>
            <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
              <SelectTrigger><SelectValue placeholder="בחר עובד מהרשימה" /></SelectTrigger>
              <SelectContent>
                {eligibleEmployees.map(e => (
                  <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div className="flex justify-between border-t border-border/50 pt-4">
        {existingEntryId ? (
          <Button variant="destructive" onClick={handleClear} disabled={deleteMut.isPending}>נקה שיבוץ</Button>
        ) : <div />}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>ביטול</Button>
          <Button onClick={handleSave} disabled={!selectedEmpId || createMut.isPending || updateMut.isPending}>שמור</Button>
        </div>
      </div>
    </>
  );
}

function DayDetailPanel({ date, onClose }: { date: string, onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: scheduleEntries = [], isLoading } = useListSchedules({ date });
  const { data: shifts = [] } = useListShifts();
  const [assignDialog, setAssignDialog] = useState<{ isOpen: boolean, shift?: any, entryId?: number }>({ isOpen: false });

  const autoAssignMut = useAutoAssignSchedule({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) }
  });

  const groupedShifts = useMemo(() => {
    const groups: Record<string, typeof shifts> = {};
    shifts.forEach(s => {
      if (!groups[s.category]) groups[s.category] = [];
      groups[s.category].push(s);
    });
    return groups;
  }, [shifts]);

  const totalSlots = shifts.reduce((sum, s) => sum + s.maxAssignees, 0);
  const filledSlots = scheduleEntries.filter(e => e.employeeId).length;

  const dateLabel = new Date(date + "T12:00:00").toLocaleDateString("he-IL", {
    weekday: "long", day: "numeric", month: "long"
  });

  // Build mailto with schedule summary
  const handleSendEmail = () => {
    const lines = [`לוח משמרות - ${dateLabel}`, ""];
    Object.entries(groupedShifts).forEach(([cat, catShifts]) => {
      lines.push(`=== ${cat} ===`);
      catShifts.forEach(shift => {
        const entries = scheduleEntries.filter(e => e.shiftId === shift.id);
        const names = entries.map(e => e.employeeName ?? "לא שובץ").join(", ");
        lines.push(`${shift.name}: ${names || "לא שובץ"}`);
      });
      lines.push("");
    });
    const body = encodeURIComponent(lines.join("\n"));
    window.open(`mailto:?subject=${encodeURIComponent("לוח משמרות - " + dateLabel)}&body=${body}`, "_blank");
  };

  return (
    <div className="fixed inset-y-0 left-0 z-40 w-full max-w-lg bg-background shadow-2xl border-r border-border flex flex-col animate-in slide-in-from-left-4 duration-300">
      <div className="flex items-center justify-between p-5 border-b border-border bg-gradient-to-r from-primary/5 to-background">
        <div>
          <h3 className="font-bold text-xl">{dateLabel}</h3>
          <p className="text-sm text-muted-foreground">{filledSlots}/{totalSlots} משמרות מאוישות</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleSendEmail} className="gap-1.5">
            <Send className="w-4 h-4" /> שלח
          </Button>
          <Button
            size="sm"
            onClick={() => autoAssignMut.mutate({ data: { date } })}
            disabled={autoAssignMut.isPending}
            className="gap-1.5"
          >
            <Zap className="w-4 h-4" fill="currentColor" />
            {autoAssignMut.isPending ? "..." : "שיבוץ חכם"}
          </Button>
          <Button size="icon" variant="ghost" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : (
          Object.entries(groupedShifts).map(([category, catShifts]) => (
            <Card key={category} className="overflow-hidden">
              <CardHeader className="py-3 px-4 bg-muted/20">
                <CardTitle className="text-base">{category}</CardTitle>
              </CardHeader>
              <CardContent className="p-3 space-y-3">
                {catShifts.map(shift => {
                  const entries = scheduleEntries.filter(e => e.shiftId === shift.id);
                  return (
                    <div key={shift.id}>
                      <div className="text-sm font-semibold text-muted-foreground mb-1">{shift.name}</div>
                      {Array.from({ length: shift.maxAssignees }).map((_, i) => {
                        const entry = entries[i];
                        return (
                          <div
                            key={i}
                            className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-background hover:bg-muted/20 transition-colors group cursor-pointer mb-1"
                            onClick={() => setAssignDialog({ isOpen: true, shift, entryId: entry?.id })}
                          >
                            {entry?.employeeId ? (
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                                  {entry.employeeName?.substring(0, 2)}
                                </div>
                                <span className="text-sm font-medium">{entry.employeeName}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <div className="w-7 h-7 rounded-full border border-dashed border-border flex items-center justify-center">
                                  <UserPlus className="w-3.5 h-3.5" />
                                </div>
                                <span className="text-sm">טרם שובץ</span>
                              </div>
                            )}
                            <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">שנה ▸</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={assignDialog.isOpen} onOpenChange={open => !open && setAssignDialog({ isOpen: false })}>
        <DialogContent>
          {assignDialog.shift && (
            <AssignDialogContent
              shift={assignDialog.shift}
              date={date}
              existingEntryId={assignDialog.entryId}
              onClose={() => setAssignDialog({ isOpen: false })}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SchedulePage() {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Fetch entire month's schedules
  const startDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
  const endDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data: allEntries = [] } = useListSchedules({ date: undefined });
  const { data: shifts = [] } = useListShifts();

  // Filter entries for current month
  const monthEntries = useMemo(() =>
    allEntries.filter(e => e.date >= startDate && e.date <= endDate),
    [allEntries, startDate, endDate]
  );

  // Build a map of date -> { filled, total }
  const totalSlotsPerDay = shifts.reduce((sum, s) => sum + s.maxAssignees, 0);
  const dayStatsMap = useMemo(() => {
    const map: Record<string, { filled: number }> = {};
    for (const entry of monthEntries) {
      if (!map[entry.date]) map[entry.date] = { filled: 0 };
      if (entry.employeeId) map[entry.date].filled++;
    }
    return map;
  }, [monthEntries]);

  const calendarDays = getMonthDays(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const handleSendMonthEmail = () => {
    const subject = `לוח משמרות - ${HEBREW_MONTHS[viewMonth]} ${viewYear}`;
    const lines = [subject, ""];
    for (let d = 1; d <= lastDay; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const stat = dayStatsMap[dateStr];
      const day = new Date(dateStr + "T12:00:00").toLocaleDateString("he-IL", { weekday: "long", day: "numeric" });
      lines.push(`${day}: ${stat ? `${stat.filled}/${totalSlotsPerDay}` : "0"} משמרות מאוישות`);
    }
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`, "_blank");
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card p-5 rounded-2xl shadow-sm border border-border/50">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={nextMonth} className="rounded-xl">
            <ChevronRight className="w-5 h-5" />
          </Button>
          <div className="text-center min-w-[160px]">
            <div className="text-xl font-bold">{HEBREW_MONTHS[viewMonth]} {viewYear}</div>
            <div className="text-xs text-muted-foreground">{Object.keys(dayStatsMap).length} ימים עם שיבוצים</div>
          </div>
          <Button variant="ghost" size="icon" onClick={prevMonth} className="rounded-xl">
            <ChevronLeft className="w-5 h-5" />
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSendMonthEmail} className="gap-2">
            <Send className="w-4 h-4" />
            שלח לוח חודשי
          </Button>
          <Button variant="outline" onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); }} className="gap-2">
            <Calendar className="w-4 h-4" />
            החודש הנוכחי
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <Card className="overflow-hidden">
        {/* Day Headers */}
        <div className="grid grid-cols-7 border-b border-border bg-muted/30">
          {["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"].map(d => (
            <div key={d} className="py-3 text-center text-xs font-semibold text-muted-foreground">{d}</div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7">
          {calendarDays.map((day, idx) => {
            const isCurrentMonth = day.getMonth() === viewMonth;
            const dateStr = formatShortDate(day);
            const isToday = dateStr === formatShortDate(today);
            const stat = dayStatsMap[dateStr];
            const isSelected = selectedDate === dateStr;
            const filled = stat?.filled ?? 0;
            const hasData = !!stat;
            const fillPct = totalSlotsPerDay > 0 ? filled / totalSlotsPerDay : 0;

            let dotColor = "bg-muted";
            if (hasData && fillPct >= 1) dotColor = "bg-emerald-500";
            else if (hasData && fillPct > 0) dotColor = "bg-amber-400";
            else if (hasData) dotColor = "bg-destructive/50";

            return (
              <div
                key={idx}
                onClick={() => isCurrentMonth && setSelectedDate(isSelected ? null : dateStr)}
                className={cn(
                  "min-h-[80px] p-2 border-b border-l border-border/50 transition-all duration-150",
                  isCurrentMonth ? "cursor-pointer hover:bg-primary/5" : "opacity-30 cursor-default",
                  isSelected && "bg-primary/10 ring-2 ring-inset ring-primary/30",
                  !isCurrentMonth && "bg-muted/10"
                )}
              >
                <div className={cn(
                  "w-7 h-7 flex items-center justify-center rounded-full text-sm font-semibold mb-1.5",
                  isToday ? "bg-primary text-primary-foreground shadow-md" : "text-foreground/80"
                )}>
                  {day.getDate()}
                </div>
                {isCurrentMonth && hasData && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", dotColor)} />
                      <span className="text-xs text-muted-foreground font-medium">{filled}/{totalSlotsPerDay}</span>
                    </div>
                    <div className="h-1 bg-muted/60 rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", fillPct >= 1 ? "bg-emerald-500" : fillPct > 0 ? "bg-amber-400" : "bg-destructive/50")}
                        style={{ width: `${fillPct * 100}%` }}
                      />
                    </div>
                  </div>
                )}
                {isCurrentMonth && !hasData && isCurrentMonth && (
                  <div className="text-xs text-muted-foreground/40">ריק</div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-muted-foreground px-1">
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />מאויש מלא</div>
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-400" />מאויש חלקי</div>
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-muted" />ריק</div>
        <div className="flex items-center gap-1.5 mr-auto">לחץ על יום לפרטים ושיבוץ</div>
      </div>

      {/* Day Detail Side Panel */}
      {selectedDate && (
        <>
          <div className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm" onClick={() => setSelectedDate(null)} />
          <DayDetailPanel date={selectedDate} onClose={() => setSelectedDate(null)} />
        </>
      )}
    </div>
  );
}
