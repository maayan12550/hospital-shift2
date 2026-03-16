import React, { useState } from "react";
import {
  useListEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  getListEmployeesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Shield, CheckCircle2, XCircle, Mail } from "lucide-react";
import {
  Button, Card, CardContent, Input, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle, Badge
} from "../components/ui";

function CheckField({ label, checked, onChange }: { label: string, checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all select-none ${checked ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/40"}`}
      onClick={() => onChange(!checked)}
    >
      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${checked ? "bg-primary border-primary" : "border-border"}`}>
        {checked && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L4 7L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
      </div>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { data: employees = [], isLoading } = useListEmployees();

  const createMut = useCreateEmployee({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); setIsDialogOpen(false); } }
  });
  const updateMut = useUpdateEmployee({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }); setIsDialogOpen(false); } }
  });
  const deleteMut = useDeleteEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const emptyForm = {
    name: "",
    email: "",
    departmentOnCall: false,
    er1: false,
    er2: false,
    wardOnCall: false,
    geriatrics: false,
    extraAttributes: {} as Record<string, boolean>
  };

  const [form, setForm] = useState(emptyForm);
  const [newAttrKey, setNewAttrKey] = useState("");

  const handleOpenCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setNewAttrKey("");
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (emp: any) => {
    setForm({
      name: emp.name,
      email: emp.email ?? "",
      departmentOnCall: emp.departmentOnCall,
      er1: emp.er1,
      er2: emp.er2,
      wardOnCall: emp.wardOnCall,
      geriatrics: emp.geriatrics,
      extraAttributes: emp.extraAttributes || {}
    });
    setEditingId(emp.id);
    setNewAttrKey("");
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    const payload = {
      ...form,
      email: form.email.trim() || null,
      er1: form.departmentOnCall ? form.er1 : false,
      er2: form.departmentOnCall ? form.er2 : false,
      wardOnCall: form.departmentOnCall ? form.wardOnCall : false,
      geriatrics: form.departmentOnCall ? form.geriatrics : false,
    };
    if (editingId) {
      updateMut.mutate({ id: editingId, data: payload });
    } else {
      createMut.mutate({ data: payload });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("האם למחוק עובד זה?")) deleteMut.mutate({ id });
  };

  const handleAddAttr = () => {
    if (newAttrKey.trim()) {
      setForm(p => ({ ...p, extraAttributes: { ...p.extraAttributes, [newAttrKey.trim()]: true } }));
      setNewAttrKey("");
    }
  };

  const BoolIcon = ({ val }: { val: boolean }) =>
    val ? <CheckCircle2 className="w-5 h-5 text-primary mx-auto" /> : <XCircle className="w-5 h-5 text-muted-foreground/25 mx-auto" />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-card p-5 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">רופאים וצוות</h1>
          <p className="text-muted-foreground text-sm mt-1">ניהול הגדרות ומאפייני סגל לשיבוץ המשמרות · {employees.length} עובדים</p>
        </div>
        <Button onClick={handleOpenCreate} size="lg" className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" /> עובד חדש
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground">טוען נתונים...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>שם העובד</TableHead>
                  <TableHead>אימייל</TableHead>
                  <TableHead className="text-center">כוננות מחלקה</TableHead>
                  <TableHead className="text-center">מיון 1</TableHead>
                  <TableHead className="text-center">מיון 2</TableHead>
                  <TableHead className="text-center">תורן מחלקות</TableHead>
                  <TableHead className="text-center">תורן גריאטריה</TableHead>
                  <TableHead>תכונות נוספות</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <p>לא נמצאו עובדים במערכת</p>
                        <Button onClick={handleOpenCreate} variant="outline" size="sm">הוסף עובד ראשון</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : employees.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell className="font-semibold">{emp.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {emp.email ? (
                        <a href={`mailto:${emp.email}`} className="flex items-center gap-1 hover:text-primary">
                          <Mail className="w-3.5 h-3.5" />{emp.email}
                        </a>
                      ) : "—"}
                    </TableCell>
                    <TableCell><BoolIcon val={emp.departmentOnCall} /></TableCell>
                    <TableCell><BoolIcon val={emp.er1} /></TableCell>
                    <TableCell><BoolIcon val={emp.er2} /></TableCell>
                    <TableCell><BoolIcon val={emp.wardOnCall} /></TableCell>
                    <TableCell><BoolIcon val={emp.geriatrics} /></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(emp.extraAttributes || {}).filter(([, v]) => v).map(([key]) => (
                          <Badge key={key} variant="secondary" className="text-[10px] px-2 py-0.5">{key}</Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(emp)}>
                          <Edit2 className="w-4 h-4 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(emp.id)} className="hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={open => { if (!open) setIsDialogOpen(false); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "עריכת פרטי עובד" : "הוספת עובד חדש"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-5 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emp-name">שם מלא *</Label>
                <Input
                  id="emp-name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder='ד"ר ישראל ישראלי'
                  className="text-base"
                  onKeyDown={e => e.key === "Enter" && handleSave()}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-email">כתובת אימייל</Label>
                <Input
                  id="emp-email"
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="doctor@hospital.com"
                />
              </div>
            </div>

            <div className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border/50">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Shield className="w-4 h-4 text-primary" />
                <h4 className="font-semibold text-primary">הגדרות מחלקה</h4>
              </div>

              <CheckField
                label="כוננות מחלקה (תנאי בסיס)"
                checked={form.departmentOnCall}
                onChange={v => setForm({ ...form, departmentOnCall: v })}
              />

              {form.departmentOnCall && (
                <div className="grid grid-cols-2 gap-2 pt-1 animate-in fade-in slide-in-from-top-2 duration-200">
                  <CheckField label="מיון 1" checked={form.er1} onChange={v => setForm({ ...form, er1: v })} />
                  <CheckField label="מיון 2" checked={form.er2} onChange={v => setForm({ ...form, er2: v })} />
                  <CheckField label="תורן מחלקות" checked={form.wardOnCall} onChange={v => setForm({ ...form, wardOnCall: v })} />
                  <CheckField label="תורן גריאטריה" checked={form.geriatrics} onChange={v => setForm({ ...form, geriatrics: v })} />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold border-b border-border pb-2">תכונות נוספות</h4>
              {Object.keys(form.extraAttributes).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(form.extraAttributes).map(([key, val]) => (
                    <Badge
                      key={key}
                      variant={val ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5 text-sm"
                      onClick={() => setForm(p => ({ ...p, extraAttributes: { ...p.extraAttributes, [key]: !val } }))}
                    >
                      {key} {val ? "✓" : "✗"}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={newAttrKey}
                  onChange={e => setNewAttrKey(e.target.value)}
                  placeholder="שם תכונה חדשה (לדוג: פסיכיאטר מחוזי)"
                  onKeyDown={e => e.key === "Enter" && handleAddAttr()}
                  className="flex-1"
                />
                <Button type="button" variant="secondary" onClick={handleAddAttr}>הוסף</Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
            <Button
              onClick={handleSave}
              disabled={!form.name.trim() || createMut.isPending || updateMut.isPending}
            >
              {createMut.isPending || updateMut.isPending ? "שומר..." : editingId ? "שמור שינויים" : "צור עובד"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
