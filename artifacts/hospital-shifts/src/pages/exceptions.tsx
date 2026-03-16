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
  Button, Card, CardContent, CardHeader, Input, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";

export default function ExceptionsPage() {
  const queryClient = useQueryClient();
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().substring(0, 7));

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
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExceptionsQueryKey() });
        setIsAddOpen(false);
        setForm(p => ({ ...p, reason: "" }));
      }
    }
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
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card p-5 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarX className="w-6 h-6 text-destructive" /> יומן הסתייגויות
          </h1>
          <p className="text-muted-foreground text-sm mt-1">ניהול חופשות, מחלות, ואילוצי עובדים</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} size="lg" className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" /> הוסף הסתייגות
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b border-border/40 py-3 px-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium">
              <Filter className="w-4 h-4" /> סינון:
            </div>
            <div className="w-48">
              <Select value={filterEmployeeId} onValueChange={setFilterEmployeeId}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="כל העובדים" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל העובדים</SelectItem>
                  {employees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Input
                type="month"
                value={filterMonth}
                onChange={e => setFilterMonth(e.target.value)}
                className="h-8 text-sm w-36"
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
                <TableRow>
                  <TableHead>תאריך</TableHead>
                  <TableHead>עובד</TableHead>
                  <TableHead>סיבה</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exceptions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="h-40 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <CalendarX className="w-10 h-10 opacity-20" />
                        לא נמצאו הסתייגויות בחודש זה
                      </div>
                    </td>
                  </tr>
                ) : (
                  [...exceptions]
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(exc => (
                      <TableRow key={exc.id}>
                        <TableCell className="font-medium">{formatDate(exc.date)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {exc.employeeName.substring(0, 2)}
                            </div>
                            <span className="font-semibold">{exc.employeeName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{exc.reason}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { if (confirm('מחק הסתייגות?')) deleteMut.mutate({ id: exc.id }); }}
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

      <Dialog open={isAddOpen} onOpenChange={open => { if (!open) setIsAddOpen(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>הוספת הסתייגות לעובד</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-2">
              <Label>בחר עובד</Label>
              <Select value={form.employeeId} onValueChange={v => setForm({ ...form, employeeId: v })}>
                <SelectTrigger><SelectValue placeholder="בחר עובד מהרשימה" /></SelectTrigger>
                <SelectContent>
                  {employees.map(e => <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>תאריך</Label>
              <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>סיבה (אופציונלי)</Label>
              <Input
                placeholder="לדוגמה: חופשה שנתית, מחלה..."
                value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })}
                onKeyDown={e => e.key === "Enter" && handleAdd()}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-border/40">
            <Button variant="ghost" onClick={() => setIsAddOpen(false)}>ביטול</Button>
            <Button onClick={handleAdd} disabled={createMut.isPending || !form.employeeId}>
              {createMut.isPending ? "שומר..." : "הוסף"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
