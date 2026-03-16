import React, { useState } from "react";
import { 
  useListExceptions, 
  useCreateException, 
  useDeleteException,
  getListExceptionsQueryKey,
  useListEmployees
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatShortDate, formatDate } from "../lib/utils";
import { CalendarX, Plus, Trash2, Filter } from "lucide-react";
import { 
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label, 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";

export default function ExceptionsPage() {
  const queryClient = useQueryClient();
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().substring(0, 7)); // YYYY-MM
  
  // Calculate start/end of selected month for filtering
  const startDate = `${filterMonth}-01`;
  const endDate = new Date(parseInt(filterMonth.split('-')[0]), parseInt(filterMonth.split('-')[1]), 0).toISOString().split('T')[0];

  const params = {
    ...(filterEmployeeId !== "all" ? { employeeId: parseInt(filterEmployeeId) } : {}),
    startDate,
    endDate
  };

  const { data: exceptions = [], isLoading } = useListExceptions(params);
  const { data: employees = [] } = useListEmployees();

  const createMut = useCreateException({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListExceptionsQueryKey() }) }
  });
  const deleteMut = useDeleteException({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListExceptionsQueryKey() }) }
  });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    date: formatShortDate(new Date()),
    reason: ""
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
    setIsAddOpen(false);
    setForm(p => ({ ...p, reason: "" }));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-card to-muted/20 p-8 rounded-3xl border border-border shadow-sm">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
            <CalendarX className="w-8 h-8 text-destructive" /> יומן הסתייגויות
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">ניהול חופשות, מחלות, ואילוצי עובדים</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} size="lg" className="shadow-lg hover:shadow-xl">
          <Plus className="w-5 h-5 mr-2" /> הוסף הסתייגות
        </Button>
      </div>

      <Card className="border-none shadow-xl shadow-black/5 bg-card/80 backdrop-blur-sm">
        <CardHeader className="border-b border-border/50 bg-muted/20">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex items-center gap-2 text-muted-foreground font-medium">
              <Filter className="w-4 h-4" /> סינון:
            </div>
            <div className="w-full sm:w-64">
              <Select value={filterEmployeeId} onValueChange={setFilterEmployeeId}>
                <SelectTrigger className="bg-background"><SelectValue placeholder="כל העובדים" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל העובדים</SelectItem>
                  {employees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Input 
                type="month" 
                value={filterMonth} 
                onChange={(e) => setFilterMonth(e.target.value)} 
                className="bg-background"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
             <div className="p-12 text-center text-muted-foreground">טוען נתונים...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-transparent hover:bg-transparent">
                  <TableHead className="font-bold">תאריך</TableHead>
                  <TableHead className="font-bold">עובד</TableHead>
                  <TableHead className="font-bold">סיבה</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exceptions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                      <CalendarX className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      לא נמצאו הסתייגויות בחודש זה
                    </TableCell>
                  </TableRow>
                ) : (
                  // Sort by date descending
                  [...exceptions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(exc => (
                    <TableRow key={exc.id}>
                      <TableCell className="font-medium">{formatDate(exc.date)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                            {exc.employeeName.substring(0,2)}
                          </div>
                          <span className="font-semibold">{exc.employeeName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{exc.reason}</TableCell>
                      <TableCell className="text-left">
                         <Button 
                           variant="ghost" 
                           size="icon" 
                           onClick={() => { if(confirm('מחק?')) deleteMut.mutate({id: exc.id}) }}
                           className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground"
                         >
                           <Trash2 className="w-4 h-4" />
                         </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>הוספת הסתייגות לעובד</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>בחר עובד</Label>
              <Select value={form.employeeId} onValueChange={(v) => setForm({...form, employeeId: v})}>
                <SelectTrigger><SelectValue placeholder="בחר עובד מהרשימה" /></SelectTrigger>
                <SelectContent>
                  {employees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>תאריך החופש/הסתייגות</Label>
              <Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>סיבה (אופציונלי)</Label>
              <Input placeholder="לדוגמה: חופשה שנתית, מחלה..." value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <Button variant="ghost" onClick={() => setIsAddOpen(false)}>ביטול</Button>
            <Button onClick={handleAdd} disabled={createMut.isPending || !form.employeeId}>
              הוסף יומן
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
