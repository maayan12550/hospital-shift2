import React, { useState } from "react";
import {
  useListShifts,
  useCreateShift,
  useUpdateShift,
  useDeleteShift,
  getListShiftsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Layers, X } from "lucide-react";
import {
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label,
  Table, TableBody, TableCell, TableRow, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";
import { cn } from "../lib/utils";

const CATEGORIES = ["כוננות מחלקה", "מיון", "מחלקות", "מיוחד"];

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

const emptyForm = {
  name: "",
  category: "מיוחד",
  maxAssignees: 1,
  requiresDepartmentOnCall: false,
  requiresEr1: false,
  requiresEr2: false,
  requiresWardOnCall: false,
  requiresGeriatrics: false,
  extraRequirements: {} as Record<string, boolean>,
};

const CATEGORY_COLORS: Record<string, string> = {
  "כוננות מחלקה": "hsl(var(--primary))",
  "מיון": "hsl(195 70% 45%)",
  "מחלקות": "hsl(150 55% 42%)",
  "מיוחד": "hsl(30 80% 50%)",
};

export default function ShiftsPage() {
  const queryClient = useQueryClient();
  const { data: shifts = [], isLoading } = useListShifts();
  const availableShifts = React.useMemo(() => Array.isArray(shifts) ? shifts : [], [shifts]);

  const createMut = useCreateShift({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      }
    }
  });
  const updateMut = useUpdateShift({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      }
    }
  });
  const deleteMut = useDeleteShift({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }) }
  });

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [newReqKey, setNewReqKey] = useState("");

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setNewReqKey("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEdit = (shift: any) => {
    setEditingId(shift.id);
    setForm({
      name: shift.name,
      category: shift.category,
      maxAssignees: shift.maxAssignees,
      requiresDepartmentOnCall: shift.requiresDepartmentOnCall,
      requiresEr1: shift.requiresEr1,
      requiresEr2: shift.requiresEr2,
      requiresWardOnCall: shift.requiresWardOnCall,
      requiresGeriatrics: shift.requiresGeriatrics,
      extraRequirements: shift.extraRequirements || {},
    });
    setNewReqKey("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    const payload = { ...form, maxAssignees: Number(form.maxAssignees) || 1 };
    if (editingId) updateMut.mutate({ id: editingId, data: payload });
    else createMut.mutate({ data: payload });
  };

  const handleAddReq = () => {
    const name = newReqKey.trim();
    if (!name) return;
    setForm(p => ({ ...p, extraRequirements: { ...p.extraRequirements, [name]: true } }));
    setNewReqKey("");
  };

  const allCategories = [...new Set([...CATEGORIES, ...availableShifts.map(s => s.category)])];
  const groupedShifts = availableShifts.reduce((acc, s) => {
    if (!acc[s.category]) acc[s.category] = [];
    acc[s.category].push(s);
    return acc;
  }, {} as Record<string, typeof availableShifts>);

  const isBusy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center bg-card p-4 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-primary" /> סוגי משמרות</h1>
          <p className="text-muted-foreground text-sm mt-0.5">הגדרת דרישות התפקיד לכל תורנות · {availableShifts.length} משמרות</p>
        </div>
        {!showForm && (
          <Button onClick={handleOpenAdd} className="gap-2">
            <Plus className="w-4 h-4" /> תורנות חדשה
          </Button>
        )}
      </div>

      {/* Inline Add/Edit Form */}
      {showForm && (
        <Card className="border-2 border-primary/30 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-border/40">
              <h2 className="text-lg font-bold text-primary">{editingId ? "עריכת משמרת" : "הוספת משמרת חדשה"}</h2>
              <Button variant="ghost" size="icon" onClick={handleCancel} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-1">
                  <Label>שם משמרת *</Label>
                  <Input
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="לדוג׳: מיון 1"
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>קטגוריה</Label>
                  <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>כמות תקנים ביום</Label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={form.maxAssignees}
                    onChange={e => setForm({ ...form, maxAssignees: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>

              <div className="bg-muted/30 p-4 rounded-xl border border-border/50 space-y-2">
                <Label className="text-sm font-bold text-primary">דרישות סף לאיוש</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <CheckField label="כוננות מחלקה" checked={form.requiresDepartmentOnCall} onChange={v => setForm({ ...form, requiresDepartmentOnCall: v })} />
                  <CheckField label="מיון 1" checked={form.requiresEr1} onChange={v => setForm({ ...form, requiresEr1: v })} />
                  <CheckField label="מיון 2" checked={form.requiresEr2} onChange={v => setForm({ ...form, requiresEr2: v })} />
                  <CheckField label="תורן מחלקות" checked={form.requiresWardOnCall} onChange={v => setForm({ ...form, requiresWardOnCall: v })} />
                  <CheckField label="תורן גריאטריה" checked={form.requiresGeriatrics} onChange={v => setForm({ ...form, requiresGeriatrics: v })} />
                </div>
              </div>

              {Object.keys(form.extraRequirements).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(form.extraRequirements).map(([key, val]) => (
                    <Badge
                      key={key}
                      variant={val ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5"
                      onClick={() => setForm(p => ({ ...p, extraRequirements: { ...p.extraRequirements, [key]: !val } }))}
                    >
                      {key} {val ? "✓" : "✗"}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  value={newReqKey}
                  onChange={e => setNewReqKey(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAddReq()}
                  placeholder="דרישה מיוחדת נוספת"
                  className="flex-1 max-w-xs"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddReq}>הוסף דרישה</Button>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-border/40">
                <Button variant="ghost" onClick={handleCancel}>ביטול</Button>
                <Button onClick={handleSave} disabled={!form.name.trim() || isBusy}>
                  {isBusy ? "שומר..." : editingId ? "שמור שינויים" : "צור משמרת"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Shifts by Category */}
      {isLoading ? (
        <div className="text-center p-12 text-muted-foreground animate-pulse">טוען נתונים...</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {allCategories.map(category => (
            <Card key={category} className="overflow-hidden" style={{ borderTopWidth: 3, borderTopColor: CATEGORY_COLORS[category] || "hsl(var(--primary))" }}>
              <CardHeader className="py-3 px-4 bg-muted/10 border-b border-border/30">
                <CardTitle className="text-base flex justify-between items-center">
                  <span>{category}</span>
                  <Badge variant="secondary">{(groupedShifts[category] || []).length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {(groupedShifts[category] || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-6 text-sm">אין משמרות בקטגוריה זו</TableCell>
                      </TableRow>
                    ) : (groupedShifts[category] || []).map(shift => {
                      const reqs = [
                        shift.requiresDepartmentOnCall && "כונן מחלקה",
                        shift.requiresEr1 && "מיון 1",
                        shift.requiresEr2 && "מיון 2",
                        shift.requiresWardOnCall && "תורן מחלקות",
                        shift.requiresGeriatrics && "תורן גריאטריה",
                        ...Object.entries(shift.extraRequirements || {}).filter(([, v]) => v).map(([k]) => k),
                      ].filter(Boolean) as string[];

                      return (
                        <TableRow key={shift.id} className={cn("group", editingId === shift.id && "bg-primary/5")}>
                          <TableCell className="font-semibold py-3 w-2/5">
                            {shift.name}
                            <div className="text-xs font-normal text-muted-foreground">{shift.maxAssignees} תקן</div>
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex flex-wrap gap-1">
                              {reqs.length === 0
                                ? <span className="text-xs text-muted-foreground">ללא דרישות</span>
                                : reqs.map(r => <Badge key={r} variant="outline" className="text-xs border-primary/30 text-primary bg-primary/5">{r}</Badge>)
                              }
                            </div>
                          </TableCell>
                          <TableCell className="py-3 w-20">
                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(shift)} className="h-8 w-8">
                                <Edit2 className="w-3.5 h-3.5 text-primary" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => { if (confirm("למחוק?")) deleteMut.mutate({ id: shift.id }); }} className="h-8 w-8 hover:text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
