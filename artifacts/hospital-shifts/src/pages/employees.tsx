import React, { useState, useEffect } from "react";
import {
  useListEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  getListEmployeesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Shield, CheckCircle2, XCircle, Mail, Tag, X, ChevronDown, ChevronUp, Settings2 } from "lucide-react";
import {
  Button, Card, CardContent, Input, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge
} from "../components/ui";
import { cn } from "../lib/utils";

const GLOBAL_ATTRS_KEY = "hospital-global-employee-attrs";

function loadGlobalAttrs(): string[] {
  try { return JSON.parse(localStorage.getItem(GLOBAL_ATTRS_KEY) ?? "[]"); } catch { return []; }
}
function saveGlobalAttrs(attrs: string[]) {
  localStorage.setItem(GLOBAL_ATTRS_KEY, JSON.stringify(attrs));
}

function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer select-none transition-all",
        checked ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
      )}
      onClick={() => onChange(!checked)}
    >
      <div className={cn("w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all", checked ? "bg-primary border-primary" : "border-border")}>
        {checked && <svg width="8" height="6" viewBox="0 0 10 8" fill="none"><path d="M1 4L4 7L9 1" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </div>
      <span className="text-sm">{label}</span>
    </div>
  );
}

const emptyForm = (globalAttrs: string[]) => ({
  name: "",
  email: "",
  departmentOnCall: false,
  er1: false,
  er2: false,
  wardOnCall: false,
  geriatrics: false,
  extraAttributes: Object.fromEntries(globalAttrs.map(a => [a, false])) as Record<string, boolean>,
});

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { data: employees = [], isLoading } = useListEmployees();

  const [globalAttrs, setGlobalAttrs] = useState<string[]>(loadGlobalAttrs);
  const [newAttrName, setNewAttrName] = useState("");
  const [showAttrManager, setShowAttrManager] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm(globalAttrs));

  // Sync global attrs with form when they change
  useEffect(() => {
    setForm(prev => ({
      ...prev,
      extraAttributes: {
        ...Object.fromEntries(globalAttrs.map(a => [a, prev.extraAttributes[a] ?? false])),
        ...Object.fromEntries(Object.entries(prev.extraAttributes).filter(([k]) => !globalAttrs.includes(k))),
      }
    }));
  }, [globalAttrs]);

  const createMut = useCreateEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm(globalAttrs));
      }
    }
  });
  const updateMut = useUpdateEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm(globalAttrs));
      }
    }
  });
  const deleteMut = useDeleteEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(emptyForm(globalAttrs));
    setShowForm(true);
  };

  const handleOpenEdit = (emp: any) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name ?? "",
      email: emp.email ?? "",
      departmentOnCall: emp.departmentOnCall,
      er1: emp.er1,
      er2: emp.er2,
      wardOnCall: emp.wardOnCall,
      geriatrics: emp.geriatrics,
      extraAttributes: {
        ...Object.fromEntries(globalAttrs.map(a => [a, (emp.extraAttributes ?? {})[a] ?? false])),
        ...Object.fromEntries(Object.entries(emp.extraAttributes ?? {}).filter(([k]) => !globalAttrs.includes(k))),
      },
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm(globalAttrs));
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
    if (editingId) updateMut.mutate({ id: editingId, data: payload });
    else createMut.mutate({ data: payload });
  };

  const handleDelete = (id: number) => {
    if (confirm("האם למחוק עובד זה?")) deleteMut.mutate({ id });
  };

  const handleAddGlobalAttr = () => {
    const name = newAttrName.trim();
    if (!name || globalAttrs.includes(name)) return;
    const updated = [...globalAttrs, name];
    saveGlobalAttrs(updated);
    setGlobalAttrs(updated);
    setNewAttrName("");
  };

  const handleRemoveGlobalAttr = (name: string) => {
    const updated = globalAttrs.filter(a => a !== name);
    saveGlobalAttrs(updated);
    setGlobalAttrs(updated);
  };

  const BoolIcon = ({ val }: { val: boolean }) =>
    val ? <CheckCircle2 className="w-5 h-5 text-primary mx-auto" /> : <XCircle className="w-5 h-5 text-muted-foreground/20 mx-auto" />;

  const isBusy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex justify-between items-center bg-card p-4 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">רופאים וצוות</h1>
          <p className="text-muted-foreground text-sm mt-0.5">ניהול הגדרות ומאפייני סגל · {employees.length} עובדים</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAttrManager(v => !v)}
            className="gap-1.5"
          >
            <Settings2 className="w-4 h-4" />
            ניהול תכונות גלובליות
            {showAttrManager ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </Button>
          {!showForm && (
            <Button onClick={handleOpenAdd} className="gap-2">
              <Plus className="w-4 h-4" /> עובד חדש
            </Button>
          )}
        </div>
      </div>

      {/* Global Attributes Manager */}
      {showAttrManager && (
        <Card className="border-2 border-dashed border-primary/30 bg-primary/2">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-primary">תכונות גלובליות לכלל העובדים</h3>
              <span className="text-xs text-muted-foreground mr-auto">תכונות אלו יופיעו בטופס כל עובד</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {globalAttrs.length === 0 && (
                <span className="text-sm text-muted-foreground">אין תכונות גלובליות. הוסף למטה.</span>
              )}
              {globalAttrs.map(attr => (
                <div key={attr} className="flex items-center gap-1.5 bg-background border border-border rounded-full px-3 py-1">
                  <span className="text-sm font-medium">{attr}</span>
                  <button onClick={() => handleRemoveGlobalAttr(attr)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 max-w-sm">
              <Input
                value={newAttrName}
                onChange={e => setNewAttrName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddGlobalAttr()}
                placeholder="לדוג׳: מגדר, ותק, מחלקה..."
                className="flex-1"
              />
              <Button type="button" onClick={handleAddGlobalAttr} size="sm">הוסף תכונה</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inline Add/Edit Form */}
      {showForm && (
        <Card className="border-2 border-primary/30 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-border/40">
              <h2 className="text-lg font-bold text-primary">{editingId ? "עריכת פרטי עובד" : "הוספת עובד חדש"}</h2>
              <Button variant="ghost" size="icon" onClick={handleCancel} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid gap-5">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>שם מלא *</Label>
                  <Input
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder='ד"ר ישראל ישראלי'
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>כתובת אימייל</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="doctor@hospital.com"
                  />
                </div>
              </div>

              {/* Global Attributes */}
              {globalAttrs.length > 0 && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5 text-primary"><Tag className="w-3.5 h-3.5" /> תכונות גלובליות</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {globalAttrs.map(attr => (
                      <CheckField
                        key={attr}
                        label={attr}
                        checked={!!form.extraAttributes[attr]}
                        onChange={v => setForm(p => ({ ...p, extraAttributes: { ...p.extraAttributes, [attr]: v } }))}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Department Settings */}
              <div className="bg-muted/30 p-4 rounded-xl border border-border/50 space-y-3">
                <div className="flex items-center gap-2 text-primary font-semibold text-sm pb-1 border-b border-border/40">
                  <Shield className="w-4 h-4" /> הגדרות מחלקה
                </div>
                <CheckField
                  label="כוננות מחלקה (תנאי בסיס)"
                  checked={form.departmentOnCall}
                  onChange={v => setForm({ ...form, departmentOnCall: v })}
                />
                {form.departmentOnCall && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <CheckField label="מיון 1" checked={form.er1} onChange={v => setForm({ ...form, er1: v })} />
                    <CheckField label="מיון 2" checked={form.er2} onChange={v => setForm({ ...form, er2: v })} />
                    <CheckField label="תורן מחלקות" checked={form.wardOnCall} onChange={v => setForm({ ...form, wardOnCall: v })} />
                    <CheckField label="תורן גריאטריה" checked={form.geriatrics} onChange={v => setForm({ ...form, geriatrics: v })} />
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="ghost" onClick={handleCancel}>ביטול</Button>
                <Button onClick={handleSave} disabled={!form.name.trim() || isBusy}>
                  {isBusy ? "שומר..." : editingId ? "שמור שינויים" : "צור עובד"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Employees Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground">טוען נתונים...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>שם העובד</TableHead>
                    <TableHead>אימייל</TableHead>
                    <TableHead className="text-center">כוננות</TableHead>
                    <TableHead className="text-center">מיון 1</TableHead>
                    <TableHead className="text-center">מיון 2</TableHead>
                    <TableHead className="text-center">תורן מחלקות</TableHead>
                    <TableHead className="text-center">גריאטריה</TableHead>
                    {globalAttrs.map(a => (
                      <TableHead key={a} className="text-center text-xs">{a}</TableHead>
                    ))}
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8 + globalAttrs.length} className="h-32 text-center text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <p>לא נמצאו עובדים במערכת</p>
                          <Button onClick={handleOpenAdd} variant="outline" size="sm">הוסף עובד ראשון</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : employees.map(emp => (
                    <TableRow key={emp.id} className={cn(editingId === emp.id && "bg-primary/5 ring-2 ring-inset ring-primary/20")}>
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
                      {globalAttrs.map(a => (
                        <TableCell key={a} className="text-center">
                          <BoolIcon val={!!(emp.extraAttributes ?? {})[a]} />
                        </TableCell>
                      ))}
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
