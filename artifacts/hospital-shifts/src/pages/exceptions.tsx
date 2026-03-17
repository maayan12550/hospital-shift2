import React, { useState, useMemo } from "react";
import {
  useListExceptions,
  useCreateException,
  useDeleteException,
  getListExceptionsQueryKey,
  useListEmployees
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatShortDate, formatDate } from "../lib/utils";
import { CalendarX, Plus, Trash2, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  Button, Card, CardContent, Input, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";
import { cn } from "../lib/utils";

const HEBREW_MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];

const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

function getMonthDays(year: number, month: number): Date[] {
  const days: Date[] = [];
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  for (let i = startPad; i > 0; i--) days.push(new Date(year, month, 1 - i));
  for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d));
  const endPad = 6 - last.getDay();
  for (let i = 1; i <= endPad; i++) days.push(new Date(year, month + 1, i));
  return days;
}

export default function ExceptionsPage() {
  const queryClient = useQueryClient();
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [form, setForm] = useState({
    employeeId: "",
    date: formatShortDate(today),
    reason: ""
  });

  const startDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
  const endDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data: exceptions = [], isLoading } = useListExceptions({
    ...(filterEmployeeId !== "all" ? { employeeId: parseInt(filterEmployeeId) } : {}),
    startDate, endDate,
  });
  const { data: employees = [] } = useListEmployees();

  const availableExceptions = useMemo(() => Array.isArray(exceptions) ? exceptions : [], [exceptions]);
  const availableEmployees = useMemo(() => Array.isArray(employees) ? employees : [], [employees]);

  const createMut = useCreateException({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExceptionsQueryKey() });
        setShowAddForm(false);
        setForm(p => ({ ...p, reason: "", employeeId: "" }));
      }
    }
  });
  const deleteMut = useDeleteException({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListExceptionsQueryKey() }) }
  });

  const handleAdd = () => {
    if (!form.employeeId || !form.date) return;
    createMut.mutate({
      data: {
        employeeId: parseInt(form.employeeId),
        date: form.date,
        reason: form.reason || "לא צוינה סיבה"
      }
    });
  };

  const prevMonth = () => { if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); } else setViewMonth(m => m - 1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); } else setViewMonth(m => m + 1); };

  // Build map: date → exceptions[]
  const excMap = useMemo(() => {
    const map: Record<string, typeof availableExceptions> = {};
    for (const exc of availableExceptions) {
      if (!map[exc.date]) map[exc.date] = [];
      map[exc.date].push(exc);
    }
    return map;
  }, [availableExceptions]);

  const calendarDays = getMonthDays(viewYear, viewMonth);
  const selectedDayExceptions = selectedDay ? (excMap[selectedDay] ?? []) : [];

  const handleDayClick = (dateStr: string, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return;
    setSelectedDay(prev => prev === dateStr ? null : dateStr);
    setForm(p => ({ ...p, date: dateStr }));
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-card p-4 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarX className="w-5 h-5 text-destructive" /> יומן הסתייגויות
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {availableExceptions.length} הסתייגויות ב{HEBREW_MONTHS[viewMonth]}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {/* Employee filter */}
          <Select value={filterEmployeeId} onValueChange={setFilterEmployeeId}>
            <SelectTrigger className="w-40 h-9 text-sm">
              <SelectValue placeholder="כל העובדים" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל העובדים</SelectItem>
              {availableEmployees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => setShowAddForm(v => !v)} className="gap-2" variant={showAddForm ? "secondary" : "default"}>
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showAddForm ? "סגור" : "הוסף הסתייגות"}
          </Button>
        </div>
      </div>

      {/* Inline Add Form */}
      {showAddForm && (
        <Card className="border-2 border-primary/30 shadow-md">
          <CardContent className="p-5">
            <h3 className="font-bold text-primary mb-4 pb-2 border-b border-border/40">הוספת הסתייגות לעובד</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>עובד</Label>
                <Select value={form.employeeId} onValueChange={v => setForm({ ...form, employeeId: v })}>
                  <SelectTrigger><SelectValue placeholder="בחר עובד" /></SelectTrigger>
                  <SelectContent>
                    {availableEmployees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>תאריך</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>סיבה (אופציונלי)</Label>
                <Input
                  placeholder="חופשה, מחלה..."
                  value={form.reason}
                  onChange={e => setForm({ ...form, reason: e.target.value })}
                  onKeyDown={e => e.key === "Enter" && handleAdd()}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="ghost" onClick={() => setShowAddForm(false)}>ביטול</Button>
              <Button onClick={handleAdd} disabled={createMut.isPending || !form.employeeId}>
                {createMut.isPending ? "שומר..." : "הוסף"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calendar + Detail panel */}
      <div className={cn("grid gap-4", selectedDay ? "lg:grid-cols-[1fr_280px]" : "grid-cols-1")}>
        {/* Calendar Card */}
        <Card className="overflow-hidden">
          {/* Month navigation */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 bg-muted/20">
            <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
            <span className="font-bold text-base">{HEBREW_MONTHS[viewMonth]} {viewYear}</span>
            <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-border/30 bg-muted/10">
            {DAY_NAMES.map(d => (
              <div key={d} className="py-2 text-center text-xs font-semibold text-muted-foreground">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground animate-pulse">טוען...</div>
          ) : (
            <div className="grid grid-cols-7">
              {calendarDays.map((day, idx) => {
                const isCurrentMonth = day.getMonth() === viewMonth;
                const dateStr = formatShortDate(day);
                const isToday = dateStr === formatShortDate(today);
                const dayExcs = excMap[dateStr] ?? [];
                const isSelected = selectedDay === dateStr;
                const hasExcs = dayExcs.length > 0 && isCurrentMonth;

                return (
                  <div
                    key={idx}
                    onClick={() => handleDayClick(dateStr, isCurrentMonth)}
                    className={cn(
                      "min-h-[72px] p-1.5 border-b border-l border-border/30 transition-all",
                      isCurrentMonth ? "cursor-pointer hover:bg-primary/5" : "opacity-25 cursor-default bg-muted/5",
                      isSelected && "bg-primary/10 ring-2 ring-inset ring-primary/30",
                      !isCurrentMonth && "bg-muted/5"
                    )}
                  >
                    <div className={cn(
                      "w-6 h-6 flex items-center justify-center rounded-full text-xs font-semibold mb-1",
                      isToday ? "bg-primary text-primary-foreground shadow" : ""
                    )}>
                      {day.getDate()}
                    </div>
                    {hasExcs && (
                      <div className="space-y-0.5">
                        {dayExcs.slice(0, 2).map(exc => (
                          <div key={exc.id} className="text-[10px] bg-destructive/10 text-destructive rounded px-1 py-0.5 truncate font-medium leading-tight">
                            {exc.employeeName}
                          </div>
                        ))}
                        {dayExcs.length > 2 && (
                          <div className="text-[10px] text-muted-foreground px-1">+{dayExcs.length - 2} עוד</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Day detail panel */}
        {selectedDay && (
          <Card className="overflow-hidden h-fit sticky top-4">
            <div className="px-4 py-3 border-b border-border/40 bg-muted/20 flex items-center justify-between">
              <span className="font-bold text-sm">
                {new Date(selectedDay + "T12:00:00").toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}
              </span>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedDay(null)}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
            <CardContent className="p-3 space-y-2">
              {selectedDayExceptions.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm">אין הסתייגויות ביום זה</div>
              ) : (
                selectedDayExceptions.map(exc => (
                  <div key={exc.id} className="flex items-center justify-between p-2.5 bg-destructive/5 border border-destructive/20 rounded-lg group">
                    <div>
                      <div className="font-semibold text-sm">{exc.employeeName}</div>
                      <div className="text-xs text-muted-foreground">{exc.reason}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 hover:text-destructive transition-all"
                      onClick={() => { if (confirm("מחק?")) deleteMut.mutate({ id: exc.id }); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))
              )}
              <Button
                className="w-full mt-2 gap-2"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowAddForm(true);
                  setForm(p => ({ ...p, date: selectedDay }));
                }}
              >
                <Plus className="w-3.5 h-3.5" /> הוסף הסתייגות ליום זה
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-muted-foreground px-1">
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-destructive/10 border border-destructive/20" />יש הסתייגות</div>
        <div className="flex items-center gap-1.5">לחץ על יום לפרטים ומחיקה</div>
      </div>
    </div>
  );
}
