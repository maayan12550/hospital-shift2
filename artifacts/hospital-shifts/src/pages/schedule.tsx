import React, { useState, useMemo, useRef } from "react";
import {
  useListSchedules,
  useListShifts,
  useAutoAssignSchedule,
  useCreateScheduleEntry,
  useUpdateScheduleEntry,
  useDeleteScheduleEntry,
  useGetEligibleEmployees,
  getListSchedulesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn, formatShortDate } from "../lib/utils";
import {
  ChevronLeft, ChevronRight, Zap, UserPlus, AlertTriangle, X, Copy, Check,
  Calendar, Loader2, Share2,
} from "lucide-react";
import {
  Button, Card, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui";

const HEBREW_MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];

const HEBREW_DAYS_SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

type CellPanel = { open: false } | { open: true; shift: any; date: string; entries: any[] };

function SidePanel({
  shift, date, entries, onClose,
}: {
  shift: any; date: string; entries: any[]; onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: eligible = [], isLoading } = useGetEligibleEmployees(shift.id, { date });
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");

  const createMut = useCreateScheduleEntry({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) },
  });
  const updateMut = useUpdateScheduleEntry({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) },
  });
  const deleteMut = useDeleteScheduleEntry({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) },
  });

  const dateLabel = new Date(date + "T12:00:00").toLocaleDateString("he-IL", {
    weekday: "long", day: "numeric", month: "long",
  });

  const handleAssign = () => {
    if (!selectedEmpId) return;
    const empId = parseInt(selectedEmpId);
    const emptyEntry = entries.find(e => !e.employeeId);
    if (emptyEntry) {
      updateMut.mutate({ id: emptyEntry.id, data: { employeeId: empId } });
    } else {
      createMut.mutate({ data: { date, shiftId: shift.id, employeeId: empId } });
    }
    setSelectedEmpId("");
  };

  const handleRemove = (entryId: number) => {
    deleteMut.mutate({ id: entryId });
  };

  const assignedEntries = entries.filter(e => e.employeeId);
  const canAddMore = assignedEntries.length < shift.maxAssignees;

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-border/50 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-primary">{shift.name}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{dateLabel}</p>
          <Badge variant="outline" className="mt-1.5 text-xs">{shift.category} · עד {shift.maxAssignees} משבצות</Badge>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 flex-shrink-0 mt-0.5">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {assignedEntries.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">שיבוצים קיימים ({assignedEntries.length}/{shift.maxAssignees})</p>
            {assignedEntries.map(e => (
              <div key={e.id} className="flex items-center justify-between p-3 bg-primary/5 rounded-xl border border-primary/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-xs">
                    {e.employeeName?.substring(0, 2)}
                  </div>
                  <span className="text-sm font-semibold">{e.employeeName}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-destructive hover:bg-destructive/10"
                  onClick={() => handleRemove(e.id)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {canAddMore && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">הוסף עובד</p>
            {isLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground text-sm p-3">
                <Loader2 className="w-4 h-4 animate-spin" /> טוען עובדים פנויים...
              </div>
            ) : eligible.length === 0 ? (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-xl text-sm">
                <AlertTriangle className="w-4 h-4" /> אין עובדים פנויים לשיבוץ
              </div>
            ) : (
              <div className="flex gap-2">
                <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="בחר עובד לשיבוץ" /></SelectTrigger>
                  <SelectContent>
                    {eligible.map(e => (
                      <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAssign} disabled={!selectedEmpId}>שבץ</Button>
              </div>
            )}
          </div>
        )}

        {assignedEntries.length === 0 && !canAddMore && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <UserPlus className="w-8 h-8 mx-auto mb-2 opacity-30" />
            אין שיבוצים
          </div>
        )}
      </div>
    </div>
  );
}

function ShareModal({ text, onClose }: { text: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-background rounded-2xl shadow-2xl border border-border/50 w-full max-w-lg flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between p-5 border-b border-border/40">
          <h2 className="text-lg font-bold flex items-center gap-2"><Share2 className="w-5 h-5 text-primary" /> שיתוף לוח משמרות</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-auto p-5">
          <textarea
            readOnly
            value={text}
            className="w-full h-64 text-xs font-mono bg-muted/30 rounded-lg border border-border p-3 resize-none outline-none"
            dir="rtl"
          />
        </div>
        <div className="p-5 border-t border-border/40 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>סגור</Button>
          <Button onClick={handleCopy} className="gap-2">
            {copied ? <><Check className="w-4 h-4" /> הועתק!</> : <><Copy className="w-4 h-4" /> העתק ללוח</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SchedulePage() {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [cellPanel, setCellPanel] = useState<CellPanel>({ open: false });
  const [autoAssignProgress, setAutoAssignProgress] = useState<{ running: boolean; done: number; total: number }>({ running: false, done: 0, total: 0 });
  const [shareText, setShareText] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const queryClient = useQueryClient();

  const startDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
  const endDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data: allEntries = [], isLoading: loadingSchedules } = useListSchedules({ date: undefined });
  const { data: shifts = [], isLoading: loadingShifts } = useListShifts();

  const scheduleEntries = useMemo(
    () => (Array.isArray(allEntries) ? allEntries : []),
    [allEntries]
  );

  const availableShifts = useMemo(
    () => (Array.isArray(shifts) ? shifts : []),
    [shifts]
  );

  const monthEntries = useMemo(
    () => scheduleEntries.filter((e) => e.date >= startDate && e.date <= endDate),
    [scheduleEntries, startDate, endDate]
  );

  const entryMap = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const e of monthEntries) {
      const key = `${e.date}__${e.shiftId}`;
      if (!map[key]) map[key] = [];
      map[key].push(e);
    }
    return map;
  }, [monthEntries]);

  const filledTotal = monthEntries.filter((e) => e.employeeId).length;

  const days = useMemo(() => {
    const arr: Date[] = [];
    for (let d = 1; d <= lastDay; d++) arr.push(new Date(viewYear, viewMonth, d));
    return arr;
  }, [viewYear, viewMonth, lastDay]);

  const autoAssignMut = useAutoAssignSchedule({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) },
  });

  const handleAutoAssignAll = async () => {
    setAutoAssignProgress({ running: true, done: 0, total: days.length });
    for (let i = 0; i < days.length; i++) {
      const dateStr = formatShortDate(days[i]);
      await new Promise<void>((resolve) => {
        autoAssignMut.mutate(
          { data: { date: dateStr } },
          { onSuccess: () => resolve(), onError: () => resolve() }
        );
      });
      setAutoAssignProgress(p => ({ ...p, done: i + 1 }));
    }
    setAutoAssignProgress({ running: false, done: 0, total: 0 });
    queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
  };

  const handleShowShare = () => {
    const title = `לוח משמרות - ${HEBREW_MONTHS[viewMonth]} ${viewYear}`;
    const lines: string[] = [title, ""];
    for (const day of days) {
      const dateStr = formatShortDate(day);
      const dayLabel = day.toLocaleDateString("he-IL", { weekday: "short", day: "numeric" });
      lines.push(`📅 ${dayLabel}`);
      for (const shift of availableShifts) {
        const entries = entryMap[`${dateStr}__${shift.id}`] || [];
        const names = entries.filter(e => e.employeeId).map(e => e.employeeName).join(", ");
        if (names) lines.push(`  ${shift.name}: ${names}`);
      }
      lines.push("");
    }
    setShareText(lines.join("\n"));
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const isLoading = loadingSchedules || loadingShifts;
    const totalSlotsPerDay = availableShifts.reduce((s, sh) => s + sh.maxAssignees, 0);
  const totalSlots = totalSlotsPerDay * lastDay;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-card p-4 rounded-2xl shadow-sm border border-border/50">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={nextMonth} className="rounded-xl"><ChevronRight className="w-5 h-5" /></Button>
          <div className="text-center min-w-[150px]">
            <div className="text-xl font-bold">{HEBREW_MONTHS[viewMonth]} {viewYear}</div>
            <div className="text-xs text-muted-foreground">{filledTotal}/{totalSlots} תקנים מאוישים</div>
          </div>
          <Button variant="ghost" size="icon" onClick={prevMonth} className="rounded-xl"><ChevronLeft className="w-5 h-5" /></Button>
        </div>
        <div className="flex gap-2 flex-wrap justify-center">
          <Button
            onClick={handleAutoAssignAll}
            disabled={autoAssignProgress.running}
            className="gap-2"
          >
            {autoAssignProgress.running ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> {autoAssignProgress.done}/{autoAssignProgress.total}</>
            ) : (
              <><Zap className="w-4 h-4" fill="currentColor" /> שיבוץ אוטומטי לחודש</>
            )}
          </Button>
          <Button variant="outline" onClick={handleShowShare} className="gap-2">
            <Share2 className="w-4 h-4" /> שתף לוח
          </Button>
          <Button variant="ghost" onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); }} className="gap-2">
            <Calendar className="w-4 h-4" /> היום
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div ref={tableRef} className="overflow-auto max-h-[calc(100vh-220px)]">
            <table className="w-full border-collapse text-sm" style={{ minWidth: availableShifts.length * 110 + 90 }}>
              <thead className="sticky top-0 z-20 bg-muted/90 backdrop-blur-sm">
                <tr>
                  <th className="sticky right-0 z-30 bg-muted/95 px-3 py-3 text-right font-semibold border-b border-l border-border/50 min-w-[80px] shadow-[2px_0_4px_rgba(0,0,0,0.05)]">
                    יום
                  </th>
                  {availableShifts.map(shift => (
                    <th key={shift.id} className="px-2 py-2 font-semibold border-b border-l border-border/30 text-center whitespace-nowrap">
                      <div className="text-xs font-bold leading-tight">{shift.name}</div>
                      <div className="text-[10px] text-muted-foreground font-normal">{shift.maxAssignees} תקן</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((day) => {
                  const dateStr = formatShortDate(day);
                  const isToday = dateStr === formatShortDate(today);
                  const dayOfWeek = day.getDay();
                  const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
                  const isPanelOpen = cellPanel.open && cellPanel.date === dateStr;

                  return (
                    <tr
                      key={dateStr}
                      className={cn(
                        "border-b border-border/20 transition-colors",
                        isToday && "bg-primary/5",
                        isWeekend && "bg-amber-50/30 dark:bg-amber-900/5"
                      )}
                    >
                      <td className={cn(
                        "sticky right-0 z-10 px-3 py-2 border-l border-border/30 shadow-[2px_0_4px_rgba(0,0,0,0.04)]",
                        isToday ? "bg-primary/10" : isWeekend ? "bg-amber-50/50 dark:bg-amber-900/10" : "bg-background"
                      )}>
                        <div className={cn("flex items-center gap-1.5", isToday && "font-bold text-primary")}>
                          <span className="text-sm font-semibold">{day.getDate()}</span>
                          <span className="text-[10px] text-muted-foreground">{HEBREW_DAYS_SHORT[dayOfWeek]}</span>
                        </div>
                      </td>

                      {availableShifts.map(shift => {
                        const entries = entryMap[`${dateStr}__${shift.id}`] || [];
                        const assignedEntries = entries.filter(e => e.employeeId);
                        const isFull = assignedEntries.length >= shift.maxAssignees;
                        const isEmpty = assignedEntries.length === 0;
                        const isActive = isPanelOpen && cellPanel.open && cellPanel.shift?.id === shift.id;

                        return (
                          <td
                            key={shift.id}
                            className={cn(
                              "px-1.5 py-1 border-l border-border/20 min-w-[100px] cursor-pointer hover:bg-primary/8 transition-colors",
                              isActive && "bg-primary/10 ring-2 ring-inset ring-primary/30"
                            )}
                            onClick={() => {
                              if (isActive) {
                                setCellPanel({ open: false });
                              } else {
                                setCellPanel({ open: true, shift, date: dateStr, entries });
                              }
                            }}
                          >
                            {isEmpty ? (
                              <div className="flex items-center justify-center h-8 text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors">
                                <UserPlus className="w-3.5 h-3.5" />
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                {assignedEntries.map(e => (
                                  <div key={e.id} className="flex items-center gap-1">
                                    <div className={cn(
                                      "w-1.5 h-1.5 rounded-full flex-shrink-0",
                                      isFull ? "bg-emerald-500" : "bg-amber-400"
                                    )} />
                                    <span className="text-xs font-medium truncate leading-tight">{e.employeeName}</span>
                                  </div>
                                ))}
                                {!isFull && (
                                  <div className="flex items-center gap-1 text-muted-foreground/40">
                                    <div className="w-1.5 h-1.5 rounded-full border border-dashed border-muted-foreground/30 flex-shrink-0" />
                                    <span className="text-[10px]">פנוי</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="flex gap-4 text-xs text-muted-foreground px-1 flex-wrap">
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" />מאויש מלא</div>
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-400" />מאויש חלקי</div>
        <div className="flex items-center gap-1.5"><UserPlus className="w-3 h-3" />לחץ לשיבוץ</div>
        <div className="flex items-center gap-1.5 mr-auto"><div className="w-3 h-2 rounded bg-amber-50 border border-amber-200" />סוף שבוע</div>
      </div>

      {cellPanel.open && (
        <div className="fixed inset-0 z-50 flex justify-start" dir="rtl">
          <div className="absolute inset-0 bg-black/20" onClick={() => setCellPanel({ open: false })} />
          <div className="relative w-96 max-w-[90vw] bg-background shadow-2xl h-full flex flex-col border-l border-border/50">
            <SidePanel
              shift={cellPanel.shift}
              date={cellPanel.date}
              entries={cellPanel.entries}
              onClose={() => setCellPanel({ open: false })}
            />
          </div>
        </div>
      )}

      {shareText !== null && (
        <ShareModal text={shareText} onClose={() => setShareText(null)} />
      )}
    </div>
  );
}
