import React, { useState, useMemo } from "react";
import { 
  useListSchedules, 
  useListShifts, 
  useListEmployees,
  useAutoAssignSchedule,
  useCreateScheduleEntry,
  useUpdateScheduleEntry,
  useDeleteScheduleEntry,
  getListSchedulesQueryKey,
  useGetEligibleEmployees
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatShortDate, formatDate, cn } from "../lib/utils";
import { Calendar as CalendarIcon, Zap, ChevronLeft, ChevronRight, UserPlus, AlertTriangle, CheckCircle } from "lucide-react";
import { 
  Button, Card, CardContent, CardHeader, CardTitle, Badge,
  Dialog, DialogContent, DialogHeader, DialogTitle,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";

// Inline functional component for picking specific assignment
function AssignmentCell({ shift, date, scheduleEntries, onAssignClick }: { shift: any, date: string, scheduleEntries: any[], onAssignClick: (shift: any, existingEntryId?: number) => void }) {
  const entriesForShift = scheduleEntries.filter(e => e.shiftId === shift.id);
  
  // We need to render rows up to shift.maxAssignees
  const slots = [];
  for (let i = 0; i < shift.maxAssignees; i++) {
    const entry = entriesForShift[i];
    slots.push(
      <div key={i} className="flex items-center justify-between p-2.5 rounded-lg border border-border/50 bg-background/50 hover:bg-muted/30 transition-colors group">
        {entry && entry.employeeId ? (
          <>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shadow-sm">
                {entry.employeeName?.substring(0,2)}
              </div>
              <span className="font-semibold text-foreground">{entry.employeeName}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onAssignClick(shift, entry.id)} className="opacity-0 group-hover:opacity-100 text-xs text-muted-foreground hover:text-primary">
              החלף עובד
            </Button>
          </>
        ) : (
          <>
             <div className="flex items-center gap-3 text-muted-foreground/60">
                <div className="w-8 h-8 rounded-full border border-dashed border-border flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <span className="text-sm">טרם שובץ</span>
             </div>
             <Button variant="secondary" size="sm" onClick={() => onAssignClick(shift)} className="opacity-0 group-hover:opacity-100">
               שבץ עכשיו
             </Button>
          </>
        )}
      </div>
    );
  }

  return <div className="space-y-1.5 w-full">{slots}</div>;
}

// Dialog content component to handle dynamic fetching of eligible employees
function AssignDialogContent({ shift, date, existingEntryId, onClose }: { shift: any, date: string, existingEntryId?: number, onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: eligibleEmployees = [], isLoading } = useGetEligibleEmployees(shift.id, { date });
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");

  const createMut = useCreateScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) }});
  const updateMut = useUpdateScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) }});
  const deleteMut = useDeleteScheduleEntry({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() }) }});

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
    if (existingEntryId) {
      // Removing assignment = update to null OR delete entry. 
      // If we delete the entry, the slot will just show as empty again. Deleting is cleaner.
      deleteMut.mutate({ id: existingEntryId });
    }
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-primary">שיבוץ עובד: {shift.name}</DialogTitle>
        <p className="text-sm text-muted-foreground">{formatDate(date)}</p>
      </DialogHeader>
      
      <div className="py-6 space-y-4">
        {isLoading ? (
          <div className="text-center text-muted-foreground py-4">מחפש עובדים מתאימים...</div>
        ) : (
          <div className="space-y-2">
            <label className="text-sm font-semibold">בחר עובד פנוי העומד בדרישות</label>
            {eligibleEmployees.length === 0 ? (
              <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5" />
                <span>אין עובדים מתאימים/פנויים למשמרת זו ביום הנבחר.</span>
              </div>
            ) : (
              <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                <SelectTrigger className="text-lg py-6">
                  <SelectValue placeholder="בחר עובד מהרשימה" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleEmployees.map(e => (
                    <SelectItem key={e.id} value={e.id.toString()} className="py-3">
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between border-t border-border/50 pt-4">
        {existingEntryId ? (
           <Button variant="destructive" onClick={handleClear} disabled={deleteMut.isPending}>נקה שיבוץ</Button>
        ) : <div/>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>ביטול</Button>
          <Button onClick={handleSave} disabled={!selectedEmpId || createMut.isPending || updateMut.isPending}>
            שמור
          </Button>
        </div>
      </div>
    </>
  );
}


export default function SchedulePage() {
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const dateStr = formatShortDate(currentDate);

  const { data: scheduleEntries = [], isLoading: isLoadingSchedules } = useListSchedules({ date: dateStr });
  const { data: shifts = [] } = useListShifts();
  
  const autoAssignMut = useAutoAssignSchedule({
    mutation: { 
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        alert("השיבוץ האוטומטי הסתיים בהצלחה!");
      } 
    }
  });

  const [assignDialogState, setAssignDialogState] = useState<{ isOpen: boolean, shift?: any, entryId?: number }>({ isOpen: false });

  const prevDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 1);
    setCurrentDate(d);
  };

  const nextDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    setCurrentDate(d);
  };

  const handleAutoAssign = () => {
    if (confirm(`האם להפעיל שיבוץ חכם אוטומטי ליום ${formatDate(currentDate)}? (ישחזר וידרוס שיבוצים קיימים)`)) {
      autoAssignMut.mutate({ data: { date: dateStr } });
    }
  };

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
  const fillPercentage = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;

  return (
    <div className="space-y-6">
      
      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row justify-between items-center gap-6 bg-card p-6 rounded-3xl shadow-lg border border-border/50 bg-gradient-to-l from-card to-primary/5">
        
        <div className="flex items-center gap-4 bg-background p-2 rounded-2xl border shadow-sm">
          <Button variant="ghost" size="icon" onClick={nextDay} className="h-12 w-12 rounded-xl hover:bg-primary/10">
            <ChevronRight className="w-6 h-6 text-foreground" />
          </Button>
          <div className="flex flex-col items-center justify-center px-4 min-w-[200px]">
            <span className="text-sm font-bold text-primary uppercase tracking-wider">
              {currentDate.toLocaleDateString('he-IL', { weekday: 'long' })}
            </span>
            <span className="text-xl font-display font-bold">
              {currentDate.toLocaleDateString('he-IL', { day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
          </div>
          <Button variant="ghost" size="icon" onClick={prevDay} className="h-12 w-12 rounded-xl hover:bg-primary/10">
            <ChevronLeft className="w-6 h-6 text-foreground" />
          </Button>
        </div>

        <div className="flex items-center gap-6 w-full xl:w-auto justify-between xl:justify-end">
          <div className="text-center">
            <p className="text-xs text-muted-foreground font-semibold mb-1">סטטוס מילוי תורנויות</p>
            <div className="flex items-center gap-3">
              <div className="w-32 h-3 bg-muted rounded-full overflow-hidden">
                <div 
                  className={cn("h-full transition-all duration-1000", fillPercentage === 100 ? "bg-emerald-500" : "bg-primary")} 
                  style={{ width: `${fillPercentage}%` }} 
                />
              </div>
              <span className="font-bold text-sm">{filledSlots}/{totalSlots}</span>
            </div>
          </div>

          <div className="h-10 w-px bg-border hidden sm:block"></div>

          <Button 
            onClick={handleAutoAssign} 
            disabled={autoAssignMut.isPending || shifts.length === 0}
            size="lg"
            className="shadow-xl shadow-primary/20 text-base h-14 px-8 rounded-2xl gap-3 animate-in"
          >
            <Zap className={cn("w-5 h-5", autoAssignMut.isPending && "animate-bounce")} fill="currentColor" />
            {autoAssignMut.isPending ? "מחשב שיבוצים..." : "שיבוץ חכם אוטומטי"}
          </Button>
        </div>
      </div>

      {/* Main Schedule Board */}
      {isLoadingSchedules ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {Object.entries(groupedShifts).map(([category, catShifts]) => (
            <Card key={category} className="shadow-lg border-t-4" style={{ borderTopColor: 'hsl(var(--primary))' }}>
              <CardHeader className="bg-muted/10 pb-4">
                <CardTitle className="text-lg flex justify-between items-center">
                  <span>{category}</span>
                  <Badge variant="outline" className="bg-background">
                    {catShifts.reduce((acc,s)=>acc+s.maxAssignees,0)} תקנים
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-6">
                {catShifts.map(shift => {
                  const reqCount = Object.values(shift.extraRequirements).filter(v=>v).length + 
                                   [shift.requiresDepartmentOnCall, shift.requiresEr1, shift.requiresEr2, shift.requiresWardOnCall, shift.requiresGeriatrics].filter(Boolean).length;
                  return (
                    <div key={shift.id} className="space-y-3">
                      <div className="flex justify-between items-end border-b border-border/50 pb-2">
                        <div>
                          <h4 className="font-bold text-base text-foreground">{shift.name}</h4>
                          {reqCount > 0 && <span className="text-xs text-muted-foreground">{reqCount} דרישות סף</span>}
                        </div>
                      </div>
                      
                      <AssignmentCell 
                        shift={shift} 
                        date={dateStr} 
                        scheduleEntries={scheduleEntries} 
                        onAssignClick={(s, entryId) => setAssignDialogState({ isOpen: true, shift: s, entryId })} 
                      />
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Assignment Modal */}
      <Dialog open={assignDialogState.isOpen} onOpenChange={(open) => !open && setAssignDialogState({ isOpen: false })}>
        <DialogContent>
          {assignDialogState.shift && (
            <AssignDialogContent 
              shift={assignDialogState.shift} 
              date={dateStr} 
              existingEntryId={assignDialogState.entryId} 
              onClose={() => setAssignDialogState({ isOpen: false })}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
