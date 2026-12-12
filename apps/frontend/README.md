# @entryplug/frontend

Next.js 16 + React 19 + TypeScript frontend for event discovery, ticket purchasing, QR pass management, organizer tools, and door staff check-in.

> Built with Next.js App Router, Tailwind CSS v4, shadcn / Base UI primitives, Better Auth, `qrcode.react`, and `@zxing/browser`.

## Setup & Scripts

### Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_BACKEND_URL` | Backend base URL used by `next.config.ts` to proxy `/api/:path*` | — |

### Commands

```bash
bun install          # Install dependencies
bun run dev          # Start Next.js dev server (http://localhost:3000)
bun run build        # Build production bundle
bun run start        # Start production server
bun run check        # Run Biome lint & format checks
bun run lint         # Lint with Biome
bun run lint:fix     # Auto-fix Biome lint issues
bun run format       # Format with Biome
```

## Routes & Features

| Route | Purpose |
| --- | --- |
| `/` | Landing page & featured events |
| `/events`, `/events/[slug]` | Browse events, filter tiers, and purchase tickets via checkout drawer |
| `/login`, `/signup` | Email/password authentication via Better Auth |
| `/dashboard`, `/tickets`, `/orders` | Attendee overview, QR pass wallet, and order history |
| `/organizer`, `/organizer/events` | Organizer dashboard and managed events list |
| `/organizer/events/new` | Multi-step event & ticket tier creation wizard |
| `/organizer/events/[id]` | Edit event details, manage ticket tiers, and assign door staff |
| `/staff`, `/staff/scan` | Assigned events list and camera/manual QR ticket check-in |

## Architecture & Conventions

- **API & Auth Proxy** (`next.config.ts`, `src/lib/api/client.ts`, `src/lib/auth-client.ts`): Browser requests target same-origin `/api/*` with `credentials: "include"`, rewritten by Next.js to `NEXT_PUBLIC_BACKEND_URL/api/*`.
- **Shared Workspace Package**: Imports shared constants from `@entryplug/shared` (`packages/shared`).
- **Next.js Features** (`next.config.ts`): Configured with `cacheComponents`, `partialPrefetching`, `reactCompiler`, and `@tailwindcss/turbopack`.
- **Role Switching** (`src/components/providers/role-provider.tsx`, `src/lib/auth.ts`): Persists the active UI workspace role (`attendee`, `organizer`, `staff`) in `localStorage`.
