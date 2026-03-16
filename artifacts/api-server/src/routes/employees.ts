import { Router } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (_req, res) => {
  const employees = await db.select().from(employeesTable).orderBy(employeesTable.id);
  res.json(employees);
});

router.post("/", async (req, res) => {
  const { name, departmentOnCall, er1, er2, wardOnCall, geriatrics, extraAttributes } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const { email } = req.body;
  const [employee] = await db.insert(employeesTable).values({
    name,
    email: email ?? null,
    departmentOnCall: departmentOnCall ?? false,
    er1: er1 ?? false,
    er2: er2 ?? false,
    wardOnCall: wardOnCall ?? false,
    geriatrics: geriatrics ?? false,
    extraAttributes: extraAttributes ?? {},
  }).returning();
  res.status(201).json(employee);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.id, id));
  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }
  res.json(employee);
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, departmentOnCall, er1, er2, wardOnCall, geriatrics, extraAttributes } = req.body;
  const { email } = req.body;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (email !== undefined) updateData.email = email;
  if (departmentOnCall !== undefined) updateData.departmentOnCall = departmentOnCall;
  if (er1 !== undefined) updateData.er1 = er1;
  if (er2 !== undefined) updateData.er2 = er2;
  if (wardOnCall !== undefined) updateData.wardOnCall = wardOnCall;
  if (geriatrics !== undefined) updateData.geriatrics = geriatrics;
  if (extraAttributes !== undefined) updateData.extraAttributes = extraAttributes;

  const [employee] = await db.update(employeesTable).set(updateData).where(eq(employeesTable.id, id)).returning();
  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }
  res.json(employee);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(employeesTable).where(eq(employeesTable.id, id));
  res.status(204).send();
});

export default router;
