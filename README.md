# entryplug

An event management, ticketing, and door check-in platform built as a Bun monorepo. Organizers can create events, configure ticket tiers, and assign door staff; attendees can browse events, purchase tickets, and present QR passes; staff can scan and validate tickets at entry.

## Live Link

The frontend is hosted on Vercel @ [entryplug.vercel.app](https://entryplug.vercel.app/) , while the backend & redis is on Render. 

## Planned (backend)

- fixing some request handler logic
- structured error response records
- redis cache on most GET routes
- auth providers (google, github) 
- account verificaiton, staff invites, order confirmation, event reminders via email
- payment portal integration

## Workspace Structure

- **[Backend (`apps/backend`)](./apps/backend/README.md)** — Express 5 + Bun REST API with Drizzle ORM (PostgreSQL/Neon), Better Auth, and Redis.
- **[Frontend (`apps/frontend`)](./apps/frontend/README.md)** — Next.js 16 + React 19 web app for attendees, organizers, and door staff. (ai generated, tested but unverified code)
- **Shared (`packages/shared`)** — Shared constants across workspaces, unused for now.

## Quick Start

Configure the environment variables documented in the [Backend README](./apps/backend/README.md) and [Frontend README](./apps/frontend/README.md), then run from the repository root:

```bash
bun install              # Install all workspace dependencies
bun run dev              # Run both backend and frontend in watch mode
bun run dev:backend      # Run only the backend dev server
bun run dev:frontend     # Run only the frontend dev server
bun run build            # Build the frontend for production
bun run start            # Start the backend production server
```

