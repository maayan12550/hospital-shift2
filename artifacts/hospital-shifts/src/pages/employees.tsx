import React, { useState } from "react";
import {
  useListEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  useListAttributeDefinitions,
  useCreateAttributeDefinition,
  useUpdateAttributeDefinition,
  useDeleteAttributeDefinition,
  getListEmployeesQueryKey,
  getListAttributeDefinitionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Mail, Tag, X, Settings2, Pencil } from "lucide-react";
import {
  Button, Card, CardContent, Input, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui";
import { cn } from "../lib/utils";

const BUILTIN_ATTRS = [
  { field: "departmentOnCall" as const, label: "כוננות מחלקה" },
  { field: "er1" as const, label: "מיון 1" },
  { field: "er2" as const, label: "מיון 2" },
  { field: "wardOnCall" as const, label: "תורן מחלקות" },
  { field: "geriatrics" as const, label: "תורן גריאטריה" },
];

type BuiltinField = typeof BUILTIN_ATTRS[number]["field"];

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

const emptyForm = () => ({
  name: "",
  email: "",
  departmentOnCall: false,
  er1: false,
  er2: false,
  wardOnCall: false,
  geriatrics: false,
  extraAttributes: {} as Record<string, boolean>,
});

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { data: employees = [], isLoading } = useListEmployees();
  const { data: attrDefs = [] } = useListAttributeDefinitions();

  const availableEmployees = React.useMemo(() => Array.isArray(employees) ? employees : [], [employees]);
  const availableAttrDefs = React.useMemo(() => Array.isArray(attrDefs) ? attrDefs : [], [attrDefs]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const [showAttrManager, setShowAttrManager] = useState(false);
  const [newAttrName, setNewAttrName] = useState("");
  const [editingAttrId, setEditingAttrId] = useState<number | null>(null);
  const [editingAttrName, setEditingAttrName] = useState("");

  const createMut = useCreateEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm());
      }
    }
  });
  const updateMut = useUpdateEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm());
      }
    }
  });
  const deleteMut = useDeleteEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });

  const createAttrMut = useCreateAttributeDefinition({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAttributeDefinitionsQueryKey() }); setNewAttrName(""); } }
  });
  const updateAttrMut = useUpdateAttributeDefinition({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAttributeDefinitionsQueryKey() }); setEditingAttrId(null); setEditingAttrName(""); } }
  });
  const deleteAttrMut = useDeleteAttributeDefinition({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAttributeDefinitionsQueryKey() }) }
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const handleOpenEdit = (emp: any) => {
    setEditingId(emp.id);
    const extra: Record<string, boolean> = {};
    for (const def of availableAttrDefs) {
      extra[def.name] = !!(emp.extraAttributes ?? {})[def.name];
    }
    setForm({
      name: emp.name ?? "",
      email: emp.email ?? "",
      departmentOnCall: emp.departmentOnCall,
      er1: emp.er1,
      er2: emp.er2,
      wardOnCall: emp.wardOnCall,
      geriatrics: emp.geriatrics,
      extraAttributes: extra,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      departmentOnCall: form.departmentOnCall,
      er1: form.er1,
      er2: form.er2,
      wardOnCall: form.wardOnCall,
      geriatrics: form.geriatrics,
      extraAttributes: form.extraAttributes,
    };
    if (editingId) updateMut.mutate({ id: editingId, data: payload });
    else createMut.mutate({ data: payload });
  };

  const handleDelete = (id: number) => {
    if (confirm("האם למחוק עובד זה?")) deleteMut.mutate({ id });
  };

  const handleAddAttr = () => {
    const name = newAttrName.trim();
    if (!name) return;
    createAttrMut.mutate({ data: { name } });
  };

  const handleStartEditAttr = (id: number, name: string) => {
    setEditingAttrId(id);
    setEditingAttrName(name);
  };

  const handleSaveAttr = (id: number) => {
    const name = editingAttrName.trim();
    if (!name) return;
    updateAttrMut.mutate({ id, data: { name } });
  };

  const handleDeleteAttr = (id: number) => {
    if (confirm("האם למחוק תכונה זו?")) deleteAttrMut.mutate({ id });
  };

  const allAttrKeys = availableAttrDefs.map(d => d.name);
  const isBusy = createMut.isPending || updateMut.isPending;

  const availableEmployeeCount = availableEmployees.length;
  const availableAttrDefCount = availableAttrDefs.length;

  const BoolIcon = ({ val }: { val: boolean }) =>
    val ? <CheckCircle2 className="w-5 h-5 text-primary mx-auto" /> : <XCircle className="w-5 h-5 text-muted-foreground/20 mx-auto" />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-card p-4 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">רופאים וצוות</h1>
          <p className="text-muted-foreground text-sm mt-0.5">ניהול עובדים ותכונות · {availableEmployeeCount} עובדים</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAttrManager(v => !v)}
            className="gap-1.5"
          >
            <Settings2 className="w-4 h-4" />
            ניהול תכונות
          </Button>
          {!showForm && (
            <Button onClick={handleOpenAdd} className="gap-2">
              <Plus className="w-4 h-4" /> עובד חדש
            </Button>
          )}
        </div>
      </div>

      {showAttrManager && (
        <Card className="border-2 border-dashed border-primary/30">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-primary">ניהול תכונות עובדים</h3>
              <span className="text-xs text-muted-foreground mr-auto">תכונות אלו יופיעו בטופס כל עובד</span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">תכונות מובנות (לא ניתנות למחיקה)</p>
              <div className="flex flex-wrap gap-2">
                {BUILTIN_ATTRS.map(a => (
                  <div key={a.field} className="flex items-center gap-1.5 bg-muted/40 border border-border rounded-full px-3 py-1">
                    <span className="text-sm">{a.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {availableAttrDefCount > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">תכונות מותאמות אישית</p>
                <div className="flex flex-col gap-2">
                  {availableAttrDefs.map(def => (
                    <div key={def.id} className="flex items-center gap-2 bg-background border border-border rounded-lg px-3 py-2">
                      {editingAttrId === def.id ? (
                        <>
                          <Input
                            value={editingAttrName}
                            onChange={e => setEditingAttrName(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter") handleSaveAttr(def.id); if (e.key === "Escape") setEditingAttrId(null); }}
                            className="flex-1 h-7 text-sm"
                            autoFocus
                          />
                          <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleSaveAttr(def.id)}>שמור</Button>
                          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setEditingAttrId(null)}><X className="w-3.5 h-3.5" /></Button>
                        </>
                      ) : (
                        <>
                          <span className="text-sm flex-1 font-medium">{def.name}</span>
                          <button onClick={() => handleStartEditAttr(def.id, def.name)} className="text-muted-foreground hover:text-primary transition-colors p-1">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDeleteAttr(def.id)} className="text-muted-foreground hover:text-destructive transition-colors p-1">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 max-w-sm">
              <Input
                value={newAttrName}
                onChange={e => setNewAttrName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddAttr()}
                placeholder="שם תכונה חדשה..."
                className="flex-1"
              />
              <Button type="button" onClick={handleAddAttr} size="sm" disabled={!newAttrName.trim()}>הוסף תכונה</Button>
            </div>
          </CardContent>
        </Card>
      )}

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

              <div className="space-y-2">
                <Label>תכונות ויכולות</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BUILTIN_ATTRS.map(a => (
                    <CheckField
                      key={a.field}
                      label={a.label}
                      checked={!!form[a.field as BuiltinField]}
                      onChange={v => setForm({ ...form, [a.field]: v })}
                    />
                  ))}
                  {allAttrKeys.map(key => (
                    <CheckField
                      key={key}
                      label={key}
                      checked={!!form.extraAttributes[key]}
                      onChange={v => setForm(p => ({ ...p, extraAttributes: { ...p.extraAttributes, [key]: v } }))}
                    />
                  ))}
                </div>
              </div>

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
                    {BUILTIN_ATTRS.map(a => (
                      <TableHead key={a.field} className="text-center text-xs whitespace-nowrap">{a.label}</TableHead>
                    ))}
                    {availableAttrDefs.map(d => (
                      <TableHead key={d.id} className="text-center text-xs whitespace-nowrap">{d.name}</TableHead>
                    ))}
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {availableEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2 + BUILTIN_ATTRS.length + availableAttrDefCount + 1} className="h-32 text-center text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <p>לא נמצאו עובדים במערכת</p>
                          <Button onClick={handleOpenAdd} variant="outline" size="sm">הוסף עובד ראשון</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : availableEmployees.map(emp => (
                    <TableRow key={emp.id} className={cn(editingId === emp.id && "bg-primary/5 ring-2 ring-inset ring-primary/20")}>
                      <TableCell className="font-semibold">{emp.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {emp.email ? (
                          <a href={`mailto:${emp.email}`} className="flex items-center gap-1 hover:text-primary">
                            <Mail className="w-3.5 h-3.5" />{emp.email}
                          </a>
                        ) : "—"}
                      </TableCell>
                      {BUILTIN_ATTRS.map(a => (
                        <TableCell key={a.field}><BoolIcon val={!!(emp as any)[a.field]} /></TableCell>
                      ))}
                      {availableAttrDefs.map(d => (
                        <TableCell key={d.id} className="text-center">
                          <BoolIcon val={!!(emp.extraAttributes ?? {})[d.name]} />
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
