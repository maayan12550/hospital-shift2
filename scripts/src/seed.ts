import { db } from "@workspace/db";
import { shiftsTable } from "@workspace/db/schema";

const shifts = [
  // Category: כוננות מחלקה (only for departmentOnCall employees)
  { name: "15", category: "כוננות מחלקה", requiresDepartmentOnCall: true, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "15א'", category: "כוננות מחלקה", requiresDepartmentOnCall: true, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "19", category: "כוננות מחלקה", requiresDepartmentOnCall: true, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  // Category: מיון
  { name: "16", category: "מיון", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "17", category: "מיון", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "השהייה", category: "מיון", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  // Category: מחלקות
  { name: "14", category: "מחלקות", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "13", category: "מחלקות", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "17א", category: "מחלקות", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  // Category: מיוחד
  { name: "בית רותם", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "בית מאזן", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "20", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "תחלואת כפולה", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "כונן", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "מיון 14:00", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "מיון 1", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: true, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "מיון 2", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: true, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "תורן מחלקות", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: true, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "תורן גריאטריה", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: true, extraRequirements: {}, maxAssignees: 1 },
  { name: "פסיכיאטר מחוזי", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "כונן נוער", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "כוננות מיון שישי", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
  { name: "תורנות מיון שישי", category: "מיוחד", requiresDepartmentOnCall: false, requiresEr1: false, requiresEr2: false, requiresWardOnCall: false, requiresGeriatrics: false, extraRequirements: {}, maxAssignees: 1 },
];

async function main() {
  const existing = await db.select().from(shiftsTable);
  if (existing.length > 0) {
    console.log("Shifts already seeded, skipping.");
    process.exit(0);
  }
  await db.insert(shiftsTable).values(shifts);
  console.log(`Seeded ${shifts.length} shifts.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
