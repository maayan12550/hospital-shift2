# Workspace

## Overview

Hospital Shift Management System (מערכת משמרות בית חולים) - A full-stack Hebrew/RTL web app for managing hospital shifts, employees, and scheduling.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, React Query

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── hospital-shifts/    # React + Vite frontend (Hebrew RTL)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
│   └── src/seed.ts         # Seeds shifts data
```

## Features

- **Schedule Page** - Daily schedule view, auto-assign button, manual override
- **Employees Page** - Manage employee records and capabilities
- **Shifts Page** - Manage shift types with requirements by category
- **Exceptions Diary** - Block employees from specific dates

## Employee Attributes
- `departmentOnCall` (כוננות מחלקה) - Only these employees can fill the first 5 shift categories
- `er1` (מיון 1)
- `er2` (מיון 2)
- `wardOnCall` (תורן מחלקות)
- `geriatrics` (תורן גריאטריה)
- `extraAttributes` - Custom boolean attributes

## Shift Categories (seeded)
- **כוננות מחלקה**: 15, 15א', 19 (requires departmentOnCall)
- **מיון**: 16, 17, השהייה
- **מחלקות**: 14, 13, 17א
- **מיוחד**: בית רותם, בית מאזן, 20, תחלואת כפולה, כונן, מיון 14:00, מיון 1, מיון 2, תורן מחלקות, תורן גריאטריה, פסיכיאטר מחוזי, כונן נוער, כוננות מיון שישי, תורנות מיון שישי

## API Routes
- `GET/POST /api/employees` - Employee management
- `GET/PUT/DELETE /api/employees/:id`
- `GET/POST /api/shifts` - Shift type management
- `PUT/DELETE /api/shifts/:id`
- `GET /api/shifts/:id/eligible-employees?date=` - Find eligible employees
- `GET/POST /api/exceptions` - Exception diary
- `DELETE /api/exceptions/:id`
- `GET/POST /api/schedules` - Schedule entries
- `PUT/DELETE /api/schedules/:id`
- `POST /api/schedules/auto-assign` - Smart auto-assignment

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/scripts run seed` — seed initial shift data
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
