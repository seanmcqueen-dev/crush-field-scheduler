# Crush Athletics Field Scheduling

Crush Athletics field scheduling app built with Next.js, React, Tailwind-ready styling, Prisma, and Postgres. The MVP database layer is designed for Vercel deployment with Neon or Supabase and enforces approved-booking conflicts at the database level.

## Stack

- Next.js 16
- React 19
- TypeScript
- Prisma ORM and migrations
- PostgreSQL

## Scheduling Model

- Slots are scheduled in 30-minute increments.
- `practice` holds a field for 120 minutes total: 90 minutes of play plus a 30-minute buffer.
- `game` holds a field for 150 minutes total: 120 minutes of play plus a 30-minute buffer.
- Public schedule displays `start_at -> play_end_at`.
- Conflict protection uses `start_at -> end_at`.
- Pending bookings may overlap.
- Approved bookings may not overlap on the same field.

### Why the overlap constraint is in Postgres

Approved overlap protection is enforced with a partial GiST exclusion constraint on:

- `field_id WITH =`
- `tstzrange(start_at, end_at, '[)') WITH &&`
- applied only when `status = 'APPROVED'`

This is implemented in the initial migration using `btree_gist`. App-level checks still provide a friendly error message, but the database constraint is the race-condition-safe source of truth.

## Local Setup

### Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL 15+ locally, or a hosted Postgres database

### Environment variables

Copy [.env.example](/home/sean/projects/crush-field-scheduler/.env.example) to `.env` and set:

- `DATABASE_URL`: Prisma app connection string
- `APP_TIME_ZONE`: local scheduling timezone, defaults to `America/Chicago`

Use a direct Postgres connection string here. That works cleanly for local development, Neon, and Supabase with the Prisma 7 `pg` adapter.

### Install

```bash
npm install
```

### Run migrations

```bash
npm run db:migrate
```

### Seed baseline data

```bash
npm run db:seed
```

The seed adds:

- the four Crush fields
- `practice` and `game` booking types
- a scheduler admin user
- a few Crush teams for local testing

### Run locally

```bash
npm run dev
```

## Deployment on Vercel

1. Provision Postgres on Neon or Supabase.
2. Set `DATABASE_URL` and `APP_TIME_ZONE` in Vercel.
3. Apply migrations during deploy with:

```bash
npm run db:migrate:deploy
```

4. Build the app after migrations. A practical Vercel build command is:

```bash
npm run db:migrate:deploy && npm run build
```

`postinstall` runs `prisma generate`, so the Prisma client is available in Vercel builds.

## Project Notes

- Prisma schema: [prisma/schema.prisma](/home/sean/projects/crush-field-scheduler/prisma/schema.prisma)
- Initial migration: [prisma/migrations/20260315200000_init/migration.sql](/home/sean/projects/crush-field-scheduler/prisma/migrations/20260315200000_init/migration.sql)
- Prisma client singleton: [lib/prisma.ts](/home/sean/projects/crush-field-scheduler/lib/prisma.ts)
- App data access layer: [lib/data-store.ts](/home/sean/projects/crush-field-scheduler/lib/data-store.ts)
