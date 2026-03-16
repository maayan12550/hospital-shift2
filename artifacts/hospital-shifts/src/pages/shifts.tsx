import React, { useState } from "react";
import {
  useListShifts,
  useCreateShift,
  useUpdateShift,
  useDeleteShift,
  getListShiftsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Layers } from "lucide-react";
import {
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label,
  Table, TableBody, TableCell, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";

const CATEGORIES = ["כוננות מחלקה", "מיון", "מחלקות", "מיוחד"];

function CheckField({ label, checked, onChange }: { label: string, checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <div
      className={`flex items-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer transition-all select-none ${checked ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/40"}`}
      onClick={() => onChange(!checked)}
    >
      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${checked ? "bg-primary border-primary" : "border-border"}`}>
        {checked && <svg width="8" height="6" viewBox="0 0 10 8" fill="none"><path d="M1 4L4 7L9 1" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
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
  extraRequirements: {} as Record<string, boolean>
};

export default function ShiftsPage() {
  const queryClient = useQueryClient();
  const { data: shifts = [], isLoading } = useListShifts();

  const createMut = useCreateShift({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }); setIsDialogOpen(false); } }
  });
  const updateMut = useUpdateShift({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }); setIsDialogOpen(false); } }
  });
  const deleteMut = useDeleteShift({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }) }
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [newReqKey, setNewReqKey] = useState("");

  const handleOpenCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setNewReqKey("");
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (shift: any) => {
    setForm({
      name: shift.name,
      category: shift.category,
      maxAssignees: shift.maxAssignees,
      requiresDepartmentOnCall: shift.requiresDepartmentOnCall,
      requiresEr1: shift.requiresEr1,
      requiresEr2: shift.requiresEr2,
      requiresWardOnCall: shift.requiresWardOnCall,
      requiresGeriatrics: shift.requiresGeriatrics,
      extraRequirements: shift.extraRequirements || {}
    });
    setEditingId(shift.id);
    setNewReqKey("");
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    const payload = { ...form, maxAssignees: Number(form.maxAssignees) || 1 };
    if (editingId) {
      updateMut.mutate({ id: editingId, data: payload });
    } else {
      createMut.mutate({ data: payload });
    }
  };

  const handleAddReq = () => {
    if (newReqKey.trim()) {
      setForm(p => ({ ...p, extraRequirements: { ...p.extraRequirements, [newReqKey.trim()]: true } }));
      setNewReqKey("");
    }
  };

  const groupedShifts = shifts.reduce((acc, shift) => {
    if (!acc[shift.category]) acc[shift.category] = [];
    acc[shift.category].push(shift);
    return acc;
  }, {} as Record<string, typeof shifts>);

  // All actual categories including ones not in predefined list
  const allCategories = [...new Set([...CATEGORIES, ...shifts.map(s => s.category)])];

  const CATEGORY_COLORS: Record<string, string> = {
    "כוננות מחלקה": "hsl(var(--primary))",
    "מיון": "hsl(195 70% 45%)",
    "מחלקות": "hsl(150 55% 42%)",
    "מיוחד": "hsl(30 80% 50%)",
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-card p-5 rounded-2xl border border-border/50 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Layers className="w-6 h-6 text-primary" /> סוגי משמרות
          </h1>
          <p className="text-muted-foreground text-sm mt-1">הגדרת דרישות התפקיד לכל תורנות · {shifts.length} משמרות</p>
        </div>
        <Button onClick={handleOpenCreate} size="lg" className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" /> תורנות חדשה
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center p-12 text-muted-foreground animate-pulse">טוען נתונים...</div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {allCategories.map(category => (
            <Card key={category} className="overflow-hidden" style={{ borderTopWidth: 4, borderTopColor: CATEGORY_COLORS[category] || "hsl(var(--primary))" }}>
              <CardHeader className="py-4 px-5 bg-muted/10 border-b border-border/30">
                <CardTitle className="text-lg flex justify-between items-center">
                  <span>{category}</span>
                  <Badge variant="secondary">{(groupedShifts[category] || []).length} תקנים</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {(groupedShifts[category] || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-8 text-sm">
                          אין משמרות בקטגוריה זו
                        </TableCell>
                      </TableRow>
                    ) : (groupedShifts[category] || []).map(shift => {
                      const reqs = [
                        shift.requiresDepartmentOnCall && "כונן מחלקה",
                        shift.requiresEr1 && "מיון 1",
                        shift.requiresEr2 && "מיון 2",
                        shift.requiresWardOnCall && "תורן מחלקות",
                        shift.requiresGeriatrics && "תורן גריאטריה",
                        ...Object.entries(shift.extraRequirements || {}).filter(([, v]) => v).map(([k]) => k)
                      ].filter(Boolean) as string[];

                      return (
                        <TableRow key={shift.id} className="group">
                          <TableCell className="font-semibold py-3 w-2/5">
                            {shift.name}
                            <div className="text-xs font-normal text-muted-foreground mt-0.5">
                              {shift.maxAssignees} תקן{shift.maxAssignees > 1 ? "ים" : ""}
                            </div>
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex flex-wrap gap-1">
                              {reqs.length === 0 ? (
                                <span className="text-xs text-muted-foreground">ללא דרישות</span>
                              ) : reqs.map(r => (
                                <Badge key={r} variant="outline" className="text-xs border-primary/30 text-primary bg-primary/5">{r}</Badge>
                              ))}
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

      <Dialog open={isDialogOpen} onOpenChange={open => { if (!open) setIsDialogOpen(false); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "עריכת משמרת" : "הוספת משמרת חדשה"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-5 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>שם משמרת *</Label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="לדוג: מיון 1"
                  onKeyDown={e => e.key === "Enter" && handleSave()}
                />
              </div>
              <div className="space-y-2">
                <Label>קטגוריה</Label>
                <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 w-1/2">
              <Label>כמות תקנים (אנשים) ביום</Label>
              <Input
                type="number"
                min="1"
                max="20"
                value={form.maxAssignees}
                onChange={e => setForm({ ...form, maxAssignees: parseInt(e.target.value) || 1 })}
              />
            </div>

            <div className="space-y-3 bg-muted/30 p-4 rounded-xl border border-border/50">
              <Label className="text-sm font-bold text-primary">דרישות סף לאיוש</Label>
              <div className="grid grid-cols-2 gap-2">
                <CheckField label="חובה כוננות מחלקה" checked={form.requiresDepartmentOnCall} onChange={v => setForm({ ...form, requiresDepartmentOnCall: v })} />
                <CheckField label="חובה מיון 1" checked={form.requiresEr1} onChange={v => setForm({ ...form, requiresEr1: v })} />
                <CheckField label="חובה מיון 2" checked={form.requiresEr2} onChange={v => setForm({ ...form, requiresEr2: v })} />
                <CheckField label="חובה תורן מחלקות" checked={form.requiresWardOnCall} onChange={v => setForm({ ...form, requiresWardOnCall: v })} />
                <CheckField label="חובה תורן גריאטריה" checked={form.requiresGeriatrics} onChange={v => setForm({ ...form, requiresGeriatrics: v })} />
              </div>
            </div>

            <div className="space-y-3">
              <Label>דרישות מיוחדות נוספות</Label>
              {Object.keys(form.extraRequirements).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(form.extraRequirements).map(([key, val]) => (
                    <Badge
                      key={key}
                      variant={val ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5 text-sm"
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
                  placeholder="דרישה ספציפית"
                  onKeyDown={e => e.key === "Enter" && handleAddReq()}
                  className="flex-1"
                />
                <Button type="button" variant="secondary" onClick={handleAddReq}>הוסף</Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
            <Button
              onClick={handleSave}
              disabled={!form.name.trim() || createMut.isPending || updateMut.isPending}
            >
              {createMut.isPending || updateMut.isPending ? "שומר..." : editingId ? "שמור שינויים" : "צור משמרת"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
