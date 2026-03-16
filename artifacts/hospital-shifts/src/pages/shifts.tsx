import React, { useState } from "react";
import { 
  useListShifts, 
  useCreateShift, 
  useUpdateShift, 
  useDeleteShift,
  getListShiftsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Layers, AlignLeft } from "lucide-react";
import { 
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label, 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle, Checkbox, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "../components/ui";

const CATEGORIES = ["כוננות", "מיון", "מחלקות", "מיוחד"];

export default function ShiftsPage() {
  const queryClient = useQueryClient();
  const { data: shifts = [], isLoading } = useListShifts();
  
  const createMut = useCreateShift({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }) }
  });
  const updateMut = useUpdateShift({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }) }
  });
  const deleteMut = useDeleteShift({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() }) }
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [form, setForm] = useState({
    name: "",
    category: "מיוחד",
    maxAssignees: 1,
    requiresDepartmentOnCall: false,
    requiresEr1: false,
    requiresEr2: false,
    requiresWardOnCall: false,
    requiresGeriatrics: false,
    extraRequirements: {} as Record<string, boolean>
  });
  
  const [newReqKey, setNewReqKey] = useState("");

  const handleOpenCreate = () => {
    setForm({
      name: "", category: "מיוחד", maxAssignees: 1,
      requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false,
      requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}
    });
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
    if (!form.name.trim() || !form.category) return;
    
    // Parse maxAssignees as number
    const payload = { ...form, maxAssignees: Number(form.maxAssignees) || 1 };

    if (editingId) {
      updateMut.mutate({ id: editingId, data: payload });
    } else {
      createMut.mutate({ data: payload });
    }
    setIsDialogOpen(false);
  };

  const handleAddCustomReq = () => {
    if (newReqKey.trim()) {
      setForm(prev => ({
        ...prev,
        extraRequirements: { ...prev.extraRequirements, [newReqKey.trim()]: true }
      }));
      setNewReqKey("");
    }
  };

  // Group shifts by category for display
  const groupedShifts = shifts.reduce((acc, shift) => {
    if (!acc[shift.category]) acc[shift.category] = [];
    acc[shift.category].push(shift);
    return acc;
  }, {} as Record<string, typeof shifts>);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center bg-card p-6 rounded-2xl shadow-sm border border-border/50">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
            <Layers className="w-8 h-8 text-primary" /> סוגי משמרות
          </h1>
          <p className="text-muted-foreground mt-2">הגדרת דרישות התפקיד והתנאים לכל תורנות</p>
        </div>
        <Button onClick={handleOpenCreate} size="lg" className="shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5 mr-2" /> תורנות חדשה
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center p-12 text-muted-foreground animate-pulse">טוען נתונים...</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {CATEGORIES.map(category => (
            <Card key={category} className="border-t-4 border-t-primary/70">
              <CardHeader className="pb-3 border-b border-border/30 bg-muted/10">
                <CardTitle className="text-xl flex items-center justify-between">
                  {category}
                  <Badge variant="secondary" className="text-sm font-normal">
                    {(groupedShifts[category] || []).length} תקנים
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {(groupedShifts[category] || []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                          אין משמרות בקטגוריה זו
                        </TableCell>
                      </TableRow>
                    )}
                    {(groupedShifts[category] || []).map(shift => (
                      <TableRow key={shift.id} className="group">
                        <TableCell className="font-semibold text-base py-4 w-1/3">
                          {shift.name}
                          <div className="text-xs font-normal text-muted-foreground mt-1">
                            כמות מוקצים: {shift.maxAssignees}
                          </div>
                        </TableCell>
                        <TableCell className="w-1/2">
                          <div className="flex flex-wrap gap-1.5">
                            {shift.requiresDepartmentOnCall && <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">כונן מחלקה</Badge>}
                            {shift.requiresEr1 && <Badge variant="outline">מיון 1</Badge>}
                            {shift.requiresEr2 && <Badge variant="outline">מיון 2</Badge>}
                            {shift.requiresWardOnCall && <Badge variant="outline">תורן מחלקות</Badge>}
                            {shift.requiresGeriatrics && <Badge variant="outline">תורן גריאטריה</Badge>}
                            {Object.entries(shift.extraRequirements || {}).filter(([_,v])=>v).map(([k]) => (
                              <Badge key={k} variant="secondary" className="bg-accent/10 text-accent-foreground border-accent/20">{k}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-left w-[100px]">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(shift)} className="h-8 w-8 hover:bg-primary/10">
                              <Edit2 className="w-4 h-4 text-primary" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => { if(confirm('למחוק?')) deleteMut.mutate({id: shift.id}) }} className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "עריכת משמרת" : "הוספת משמרת חדשה"}</DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>שם משמרת/תורנות</Label>
                <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="לדוג: מיון 1" />
              </div>
              <div className="space-y-2">
                <Label>קטגוריה</Label>
                <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 w-1/2">
               <Label>כמות תקנים למשמרת ביום (Max Assignees)</Label>
               <Input type="number" min="1" value={form.maxAssignees} onChange={e => setForm({...form, maxAssignees: parseInt(e.target.value) || 1})} />
            </div>

            <div className="space-y-3 bg-muted/40 p-5 rounded-xl border border-border/60">
              <Label className="text-base text-primary border-b border-border/50 pb-2 block mb-4">דרישות סף לאיוש</Label>
              
              <div className="grid grid-cols-2 gap-4">
                <Label className="flex items-center gap-3">
                  <Checkbox checked={form.requiresDepartmentOnCall} onChange={e => setForm({...form, requiresDepartmentOnCall: e.target.checked})} />
                  חובה כוננות מחלקה
                </Label>
                <Label className="flex items-center gap-3">
                  <Checkbox checked={form.requiresEr1} onChange={e => setForm({...form, requiresEr1: e.target.checked})} />
                  חובה מיון 1
                </Label>
                <Label className="flex items-center gap-3">
                  <Checkbox checked={form.requiresEr2} onChange={e => setForm({...form, requiresEr2: e.target.checked})} />
                  חובה מיון 2
                </Label>
                <Label className="flex items-center gap-3">
                  <Checkbox checked={form.requiresWardOnCall} onChange={e => setForm({...form, requiresWardOnCall: e.target.checked})} />
                  חובה תורן מחלקות
                </Label>
                <Label className="flex items-center gap-3">
                  <Checkbox checked={form.requiresGeriatrics} onChange={e => setForm({...form, requiresGeriatrics: e.target.checked})} />
                  חובה תורן גריאטריה
                </Label>
              </div>
            </div>

            <div className="space-y-3">
              <Label>דרישות מיוחדות נוספות</Label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(form.extraRequirements).map(([key, val]) => (
                  <Badge 
                    key={key} 
                    variant={val ? "primary" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setForm(p => ({
                      ...p, extraRequirements: { ...p.extraRequirements, [key]: !val }
                    }))}
                  >
                    {key}
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <Input 
                  value={newReqKey} 
                  onChange={(e) => setNewReqKey(e.target.value)} 
                  placeholder="דרישה ספציפית (לדוג: פסיכיאטר מחוזי)" 
                  className="w-1/2"
                />
                <Button variant="secondary" type="button" onClick={handleAddCustomReq}>הוסף דרישה</Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editingId ? "שמור שינויים" : "צור משמרת"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
