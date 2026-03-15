# Crush Athletics Field Scheduling

A modern field scheduling prototype for Crush Athletics built with Next.js, TypeScript, and a local JSON datastore. It includes a public field-availability board and an admin console for creating, editing, approving, and deleting reservations without introducing a database yet.

## Features

- Next.js App Router with TypeScript
- Responsive public calendar view for approved reservations
- Admin interface for create, edit, approve, and delete workflows
- Multiple teams and multiple fields
- Reservation types for practice, game, tournament, and blocked / maintenance
- Double-booking prevention for approved reservations on the same field and time window
- Local JSON-backed datastore for quick product validation
- Vercel-friendly project structure

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- File-based persistence using `data/*.json`
- Route handlers for reservation APIs

## Getting Started

### Prerequisites

- Node.js 20+ recommended
- npm 10+ recommended

### Install

```bash
npm install
```

### Run locally

```bash
npm run dev
```

Then open `http://localhost:3000`.

### Production build

```bash
npm run build
npm run start
```

### Lint

```bash
npm run lint
```

## Deployment to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project into Vercel.
3. Use the default framework preset for Next.js.
4. Deploy without additional environment variables for this prototype.

Notes for Vercel:

- The app is deployable to Vercel as a Next.js project.
- This prototype writes reservation changes to local JSON files on disk.
- Vercel serverless and edge environments do not provide durable filesystem persistence between deployments and invocations.
- For real production usage, replace the local datastore with a database or hosted backend before relying on admin writes.

## Data Model

Reservations include:

- `title`
- `teamId`
- `fieldId`
- `reservationType`
- `status`
- `date`
- `startTime`
- `endTime`
- `notes`

Reservations are blocked from approval or creation if they overlap an already approved reservation on the same field and date.

## Project Structure

```text
app/
  admin/page.tsx                         Admin interface
  api/meta/route.ts                     Teams and field metadata
  api/reservations/route.ts             List and create reservations
  api/reservations/[id]/route.ts        Update and delete reservations
  api/reservations/[id]/approve/route.ts Approve pending reservations
  globals.css                           Global styles and responsive layout
  layout.tsx                            Root layout and header shell
  page.tsx                              Public availability board
components/
  admin-dashboard.tsx                   Client-side admin workflow UI
  calendar-board.tsx                    Public calendar grid
  header.tsx                            Shared top navigation
data/
  reservations.json                     Local reservation datastore
  teams.json                            Team seed data
lib/
  constants.ts                          Field config and reservation labels
  data-store.ts                         File-backed persistence and conflict rules
  types.ts                              Shared TypeScript types
  utils.ts                              Date/time helpers
```

## Product Behavior

### Public calendar

- Shows approved reservations only
- Displays one week at a time
- Groups entries by field and day
- Highlights open days as available

### Admin interface

- Create pending or approved reservations
- Edit existing reservations
- Approve pending reservations
- Delete reservations
- Assign teams or facility-wide usage

## Local Datastore Notes

This project intentionally uses local JSON files first:

- `data/reservations.json`
- `data/teams.json`

That keeps the prototype easy to inspect and change while validating scheduling workflows with stakeholders.

## Recommended Next Improvements

1. Add authentication and role-based access for the admin area.
2. Move persistence to a database such as Postgres with Prisma or Drizzle.
3. Add recurring reservations and season templates.
4. Add monthly and agenda calendar views with filtering by team and field.
5. Add audit history, cancellation reasons, and conflict-resolution tooling.
6. Add email or SMS notifications for approvals and schedule changes.
7. Add automated tests for route handlers, conflict rules, and UI flows.
8. Add durable deployment configuration once persistence moves off local files.

## Validation Performed

The scaffold was validated with:

```bash
npm run lint
npm run build
```
