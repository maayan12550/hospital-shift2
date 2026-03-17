import { Router } from "express";
import { db } from "@workspace/db";
import { attributeDefinitionsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (_req, res) => {
  const defs = await db.select().from(attributeDefinitionsTable).orderBy(attributeDefinitionsTable.createdAt);
  res.json(defs);
});

router.post("/", async (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  try {
    const [def] = await db.insert(attributeDefinitionsTable).values({ name: name.trim() }).returning();
    res.status(201).json(def);
  } catch {
    res.status(409).json({ error: "Attribute name already exists" });
  }
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const [def] = await db.update(attributeDefinitionsTable)
    .set({ name: name.trim() })
    .where(eq(attributeDefinitionsTable.id, id))
    .returning();
  if (!def) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(def);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(attributeDefinitionsTable).where(eq(attributeDefinitionsTable.id, id));
  res.status(204).send();
});

export default router;
