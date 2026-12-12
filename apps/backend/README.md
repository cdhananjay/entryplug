# @entryplug/backend

Express 5 + Bun backend for event management, ticketing, and staff check-in, backed by Drizzle ORM (Neon PostgreSQL) and Better Auth (with Redis secondary storage).

## Setup & Scripts

### Environment Variables

| Variable             | Description                                                                   | Default |
| -------------------- | ----------------------------------------------------------------------------- | ------- |
| `PORT`               | HTTP server port                                                              | `5000`  |
| `NODE_ENV`           | Runtime environment (`"production"` uses `morgan("combined")`, else `"dev"`)   | —       |
| `DATABASE_URL`       | PostgreSQL / Neon connection string                                           | —       |
| `REDIS_URL`          | Redis connection string (Better Auth secondary storage)                       | —       |
| `FRONTEND_URL`       | Allowed CORS origin and Better Auth trusted origin                            | —       |
| `BETTER_AUTH_URL`    | Canonical public base URL of the backend (required in production)             | —       |
| `BETTER_AUTH_SECRET` | Secret key for signing session cookies (`>= 32` chars in prod)                | —       |

### Commands

```bash
bun install          # Install dependencies
bun run dev          # Start dev server with watch mode (src/server.ts)
bun run start        # Start production server
bun run db-push      # Push Drizzle schema to PostgreSQL
bun run check        # Run Biome lint & format checks (alias: bun run typecheck)
bun run lint         # Lint with Biome
bun run lint:fix     # Auto-fix Biome lint issues
bun run format       # Format with Biome
```

---

## Architecture & Conventions

- **Global Middleware** (`src/app.ts`): `trust proxy` (`1`), `morgan` logging (`"combined"` when `NODE_ENV === "production"`, otherwise `"dev"`), CORS (`FRONTEND_URL`, credentials enabled), `shutdownCheck` (`503` during `SIGINT`/`SIGTERM` graceful shutdown), `requestTimeout` (`408` after `30s`), and `rateLimit` (`100` req/min on `/api/events`, `/api/tickets`, and `/api/ticket-types`).
- **Validation**: Request `params`, `query`, and `body` are validated with Zod (`src/schemas/`). Invalid requests return `400` with serialized field errors in `message`.
- **Pagination**: List endpoints accept `?page=1&offset=0` (`page >= 1`, `0 <= offset <= 10`) with a fixed `pageSize` of `10`.
- **Response Envelopes**:
  - Success (`ApiResponse`): `{ "success": true, "statusCode": 200, "data": ... }`
  - Paginated (`PaginatedApiResponse`): `{ "success": true, "statusCode": 200, "pagination": { "page", "offset", "pageSize", "totalPages", "totalItems" }, "data": [...] }`
  - Error (`ApiError`): `{ "success": false, "statusCode": 4xx|5xx, "message": "..." }`

---

## Database Schema & Relations

Schemas live in `src/db/` (`auth-schema.ts`, `event-schema.ts`, `ticket-schema.ts`) and relations are wired in `src/db/schema.ts` and `src/db/auth-schema.ts`.

```mermaid
erDiagram
    user ||--o{ session : "sessions"
    user ||--o{ account : "accounts"
    user ||--o{ event : "ownedEvents (admin)"
    user ||--o{ ticket : "tickets (owner)"
    user ||--o{ event_staff : "staffedEvents"
    event ||--o{ event_staff : "staff"
    event ||--o{ ticket_type : "ticketTypes"
    ticket_type ||--o{ ticket : "tickets"
```

### Tables

#### Auth Tables (`src/db/auth-schema.ts`)

| Table          | Key Columns                                                                                                                                  | Constraints / Indexes                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `user`         | `id` (text PK), `name`, `email`, `email_verified` (`false`), `image?`, `created_at`, `updated_at`                                            | `email` unique                                                 |
| `session`      | `id` (text PK), `expires_at`, `token`, `ip_address?`, `user_agent?`, `user_id` (FK -> `user.id`), `created_at`, `updated_at`                 | `token` unique; `user_id` cascade delete; `session_userId_idx` |
| `account`      | `id` (text PK), `account_id`, `provider_id`, `user_id` (FK -> `user.id`), tokens/expiries, `scope?`, `password?`, `created_at`, `updated_at` | `user_id` cascade delete; `account_userId_idx`                 |
| `verification` | `id` (text PK), `identifier`, `value`, `expires_at`, `created_at`, `updated_at`                                                              | `verification_identifier_idx`                                  |

#### Event & Ticket Tables (`src/db/event-schema.ts`, `src/db/ticket-schema.ts`)

| Table         | Key Columns                                                                                                                                                                           | Constraints / Indexes                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `event`       | `id` (uuid PK), `admin_id` (text FK -> `user.id`), `name`, `date_time` (timestamptz), `venue`, `sales_end_day` (timestamptz), `slug`                                                  | `slug` unique; `admin_id` cascade delete; `admin_id_idx`, `slug_idx`; CHECK `sales_end_day <= date_time`                                  |
| `event_staff` | `event_id` (uuid FK -> `event.id`), `staff_id` (text FK -> `user.id`)                                                                                                                 | Composite PK `(event_id, staff_id)`; both cascade delete                                                                                  |
| `ticket_type` | `id` (uuid PK), `name`, `price` (numeric), `total_available` (int), `total_sold` (int, default `0`), `event_id` (uuid FK -> `event.id`)                                               | `event_id` cascade delete; `ticket_types_event_idx`                                                                                       |
| `ticket`      | `id` (uuid PK), `is_used` (bool, default `false`), `created_at`, `used_at?`, `ticket_type_id` (uuid FK -> `ticket_type.id`), `user_id` (text FK -> `user.id`), `code` (`varchar(10)`) | `code` unique; `ticket_type_id` restrict delete; `user_id` cascade delete; `ticket_code_idx`, `ticket_user_idx`, `ticket_ticket_type_idx` |

### Drizzle Relations

- **`user`**: `ownedEvents` (`many -> event`), `tickets` (`many -> ticket`), `staffedEvents` (`many -> event` through `event_staff`), `sessions` (`many -> session`), `accounts` (`many -> account`)
- **`event`**: `admin` (`one -> user`), `ticketTypes` (`many -> ticketType`), `staff` (`many -> user` through `event_staff`)
- **`eventStaff`**: `event` (`one -> event`), `staff` (`one -> user`)
- **`ticketType`**: `event` (`one -> event`), `tickets` (`many -> ticket`)
- **`ticket`**: `type` (`one -> ticketType`), `owner` (`one -> user`)
- **`session` / `account`**: `user` (`one -> user`)

---

## API Routes

### Authentication (`/api/auth/*`)

Handled directly by Better Auth (`toNodeHandler(auth)` in `src/app.ts`) with email/password enabled and Redis secondary storage. Protected routes below use `isAuthenticated` (`src/middlewares/auth.middleware.ts`), which reads the session from request headers/cookies and returns `401` if unauthenticated.

### Health (`/api/health`)

All health endpoints disable caching via `noCache`.

| Method | Path             | Auth   | Description                 | Responses                                                   |
| ------ | ---------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| `GET`  | `/api/health`    | Public | Server liveness check       | `200` `{ message: "server running" }`                       |
| `GET`  | `/api/health/db` | Public | Database connectivity check | `200` `{ message: "Db running" }`, `503` `"Db unavailable"` |

### Events (`/api/events`)

| Method   | Path                     | Auth   | Params / Query / Body                          | Description & Responses                                                                          |
| -------- | ------------------------ | ------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GET`    | `/api/events`            | Public | Query: `page` (`>=1`), `offset` (`0..10`)      | Paginated list of all events with `ticketTypes` (`200`)                                          |
| `GET`    | `/api/events/id/:id`     | Public | Params: `id` (uuid)                            | Get event with `ticketTypes` (`200`, `404`)                                                      |
| `GET`    | `/api/events/slug/:slug` | Public | Params: `slug` (string)                        | Get event by slug with `ticketTypes` (`200`, `404`)                                              |
| `GET`    | `/api/events/admin`      | User   | Query: `page`, `offset`                        | Paginated events owned by current user with `admin`, `staff`, `ticketTypes` (`200`)              |
| `GET`    | `/api/events/staff`      | User   | Query: `page`, `offset`                        | Paginated events staffed by current user with `admin`, `ticketTypes` (`200`)                     |
| `POST`   | `/api/events`            | User   | Body: `{ name, venue, dateTime, salesEndDay }` | Create event owned by current user with auto-generated `slug` (`201`, `400` if date checks fail) |
| `POST`   | `/api/events/staff`      | Owner  | Query: `eventId` (string), `staffId` (string)  | Assign user as event staff (`201` created, `204` already assigned, `401` if not owner/missing)   |
| `PUT`    | `/api/events/:id`        | Owner  | Params: `id` (uuid); Body: `{ name, venue }`   | Update event `name` and `venue` (`200`, `401`)                                                   |
| `DELETE` | `/api/events/:id`        | Owner  | Params: `id` (uuid)                            | Delete owned event (`204`)                                                                       |

### Ticket Types (`/api/ticket-types`)

| Method | Path                    | Auth  | Params / Body                                                                                   | Description & Responses                                                 |
| ------ | ----------------------- | ----- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `POST` | `/api/ticket-types`     | Owner | Body: `{ id (event uuid), name, price (>0), totalAvailable (>=0), totalSold (>=0, default 0) }` | Create ticket type for an owned event (`201`, `401`)                    |
| `PUT`  | `/api/ticket-types/:id` | Owner | Params: `id` (ticket type uuid); Body: `{ name, price (>0) }`                                   | Update ticket type `name` and `price` for an owned event (`200`, `401`) |

### Tickets (`/api/tickets`)

| Method  | Path               | Auth  | Params / Query / Body                                   | Description & Responses                                                                                                                                        |
| ------- | ------------------ | ----- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/api/tickets`     | User  | Query: `page`, `offset`                                 | Paginated tickets owned by current user with `type` (`200`)                                                                                                    |
| `POST`  | `/api/tickets/:id` | User  | Params: `id` (ticket type uuid)                         | Issue ticket with 10-char `nanoid` `code`, decrement `totalAvailable`, increment `totalSold` (`201`, `404` if missing/sold out, `502` if `salesEndDay` passed) |
| `PATCH` | `/api/tickets`     | Staff | Body: `{ eventId (uuid), ticketCode (10-char string) }` | Mark ticket as used (`isUsed: true`, `usedAt`) if requester is staff for `eventId` (`200`, `401` unauthorized, `404` not found, `400` already used)            |

---

## Usage Examples

```bash
# List events (page 1)
curl "http://localhost:5000/api/events?page=1&offset=0"

# Create an event (authenticated session cookie required)
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"name":"Tech Conf","venue":"Main Hall","dateTime":"2026-12-20T18:00:00Z","salesEndDay":"2026-12-19T23:59:59Z"}'

# Create a ticket type for that event
curl -X POST http://localhost:5000/api/ticket-types \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"id":"<event-uuid>","name":"VIP","price":99.5,"totalAvailable":100}'

# Purchase a ticket by ticketTypeId
curl -X POST http://localhost:5000/api/tickets/<ticket-type-uuid> \
  -b cookies.txt
```
