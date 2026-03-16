import React, { useState } from "react";
import { 
  useListEmployees, 
  useCreateEmployee, 
  useUpdateEmployee, 
  useDeleteEmployee,
  getListEmployeesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Shield, Stethoscope, AlertCircle, HeartPulse, CheckCircle2, XCircle } from "lucide-react";
import { 
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label, 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Dialog, DialogContent, DialogHeader, DialogTitle, Checkbox, Badge
} from "../components/ui";

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { data: employees = [], isLoading } = useListEmployees();
  
  const createMut = useCreateEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });
  
  const updateMut = useUpdateEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });
  
  const deleteMut = useDeleteEmployee({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() }) }
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [form, setForm] = useState({
    name: "",
    departmentOnCall: false,
    er1: false,
    er2: false,
    wardOnCall: false,
    geriatrics: false,
    extraAttributes: {} as Record<string, boolean>
  });

  const [newAttrKey, setNewAttrKey] = useState("");

  const handleOpenCreate = () => {
    setForm({ name: "", departmentOnCall: false, er1: false, er2: false, wardOnCall: false, geriatrics: false, extraAttributes: {} });
    setEditingId(null);
    setNewAttrKey("");
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (emp: any) => {
    setForm({
      name: emp.name,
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
    
    // Logic: if departmentOnCall is false, clear the dependent fields
    const payload = {
      ...form,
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
    setIsDialogOpen(false);
  };

  const handleDelete = (id: number) => {
    if (confirm("האם למחוק עובד זה?")) {
      deleteMut.mutate({ id });
    }
  };

  const handleAddCustomAttr = () => {
    if (newAttrKey.trim()) {
      setForm(prev => ({
        ...prev,
        extraAttributes: { ...prev.extraAttributes, [newAttrKey.trim()]: true }
      }));
      setNewAttrKey("");
    }
  };

  const BoolIcon = ({ val }: { val: boolean }) => 
    val ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <XCircle className="w-5 h-5 text-muted-foreground/30" />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">רופאים וצוות</h1>
          <p className="text-muted-foreground mt-1">ניהול הגדרות ומאפייני סגל לשיבוץ המשמרות</p>
        </div>
        <Button onClick={handleOpenCreate} size="lg" className="gap-2">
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
                  <TableHead>כוננות מחלקה</TableHead>
                  <TableHead>מיון 1</TableHead>
                  <TableHead>מיון 2</TableHead>
                  <TableHead>תורן מחלקות</TableHead>
                  <TableHead>תורן גריאטריה</TableHead>
                  <TableHead>תכונות נוספות</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      לא נמצאו עובדים במערכת
                    </TableCell>
                  </TableRow>
                ) : (
                  employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-semibold text-base">{emp.name}</TableCell>
                      <TableCell><BoolIcon val={emp.departmentOnCall} /></TableCell>
                      <TableCell><BoolIcon val={emp.er1} /></TableCell>
                      <TableCell><BoolIcon val={emp.er2} /></TableCell>
                      <TableCell><BoolIcon val={emp.wardOnCall} /></TableCell>
                      <TableCell><BoolIcon val={emp.geriatrics} /></TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(emp.extraAttributes || {})
                            .filter(([_, val]) => val)
                            .map(([key]) => (
                              <Badge key={key} variant="secondary" className="text-[10px] px-2 py-0.5">{key}</Badge>
                            ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(emp)}>
                            <Edit2 className="w-4 h-4 text-primary" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(emp.id)} className="hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "עריכת פרטי עובד" : "הוספת עובד חדש"}</DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-6 py-4">
            <div className="space-y-2">
              <Label>שם מלא</Label>
              <Input 
                value={form.name} 
                onChange={(e) => setForm({...form, name: e.target.value})} 
                placeholder="לדוגמה: ד״ר ישראל ישראלי" 
                className="text-lg font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 bg-muted/30 p-5 rounded-2xl border border-border/50">
              <div className="col-span-2 pb-2 border-b border-border/50 mb-2">
                <h4 className="font-semibold flex items-center gap-2 text-primary">
                  <Shield className="w-4 h-4" /> הגדרות מחלקה
                </h4>
              </div>
              
              <div className="col-span-2">
                <Label className="flex items-center gap-3 p-3 bg-background rounded-xl border border-border/60 shadow-sm cursor-pointer hover:border-primary/50 transition-colors">
                  <Checkbox 
                    checked={form.departmentOnCall} 
                    onChange={(e) => setForm({...form, departmentOnCall: e.target.checked})} 
                  />
                  <span className="font-bold text-base text-foreground">כוננות מחלקה (תנאי בסיס)</span>
                </Label>
              </div>

              {form.departmentOnCall && (
                <div className="col-span-2 grid grid-cols-2 gap-3 pt-2 animate-in fade-in slide-in-from-top-2">
                  <Label className="flex items-center gap-2 p-2.5 bg-background rounded-lg border border-border/40 cursor-pointer hover:bg-muted/50">
                    <Checkbox checked={form.er1} onChange={(e) => setForm({...form, er1: e.target.checked})} />
                    <span>מיון 1</span>
                  </Label>
                  <Label className="flex items-center gap-2 p-2.5 bg-background rounded-lg border border-border/40 cursor-pointer hover:bg-muted/50">
                    <Checkbox checked={form.er2} onChange={(e) => setForm({...form, er2: e.target.checked})} />
                    <span>מיון 2</span>
                  </Label>
                  <Label className="flex items-center gap-2 p-2.5 bg-background rounded-lg border border-border/40 cursor-pointer hover:bg-muted/50">
                    <Checkbox checked={form.wardOnCall} onChange={(e) => setForm({...form, wardOnCall: e.target.checked})} />
                    <span>תורן מחלקות</span>
                  </Label>
                  <Label className="flex items-center gap-2 p-2.5 bg-background rounded-lg border border-border/40 cursor-pointer hover:bg-muted/50">
                    <Checkbox checked={form.geriatrics} onChange={(e) => setForm({...form, geriatrics: e.target.checked})} />
                    <span>תורן גריאטריה</span>
                  </Label>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2 border-b border-border pb-2">
                <Plus className="w-4 h-4 text-primary" /> תכונות נוספות
              </h4>
              
              <div className="flex flex-wrap gap-2">
                {Object.entries(form.extraAttributes).map(([key, val]) => (
                  <Badge 
                    key={key} 
                    variant={val ? "default" : "outline"}
                    className="cursor-pointer px-3 py-1.5 text-sm"
                    onClick={() => setForm(p => ({
                      ...p, extraAttributes: { ...p.extraAttributes, [key]: !val }
                    }))}
                  >
                    {key}
                  </Badge>
                ))}
              </div>

              <div className="flex gap-2 items-center mt-4">
                <Input 
                  value={newAttrKey} 
                  onChange={(e) => setNewAttrKey(e.target.value)} 
                  placeholder="שם התכונה (לדוג: פסיכיאטר מחוזי)" 
                  className="flex-1"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomAttr()}
                />
                <Button variant="secondary" onClick={handleAddCustomAttr} type="button">הוסף</Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editingId ? "שמור שינויים" : "צור עובד"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
