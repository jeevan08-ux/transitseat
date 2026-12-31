# TransitSeat

A bus ticket booking platform: search trips, pick seats on a seat map, pay (mock) and manage bookings. Built as a full-stack project with an Angular frontend and a NestJS API in one repository.

> **Status: work in progress.** The backend business rules are built and tested. The database layer, API endpoints and Angular app are next. See the status table below.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend (planned) | Angular, TypeScript, Tailwind CSS, RxJS, Signals |
| Backend | Node.js, NestJS, TypeScript |
| Database (planned) | MySQL with Prisma |
| Auth | JWT access and refresh tokens, role guards (customer, operator, admin) |
| Validation and docs | class-validator DTOs, Swagger |
| Testing | Jest, Supertest |
| DevOps (planned) | Docker Compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  Web["Angular web app<br/>(planned)"] -->|REST + JWT| API["NestJS API"]
  API -->|Prisma| DB[("MySQL<br/>(planned)")]
  Jobs["Scheduled jobs<br/>(planned)"] --> API
  API -->|Nodemailer| Mail["Confirmation email<br/>(builder done, sending planned)"]
```

## How double booking is prevented (design)

Every seat on every trip is one database row with a status of `AVAILABLE`, `HELD` or `BOOKED`. A seat is claimed with a conditional update inside a transaction, so when two users click the same seat, exactly one succeeds.

```mermaid
sequenceDiagram
  participant U as User
  participant A as API
  participant D as Database
  U->>A: Hold seat 1A
  A->>D: Update seat to HELD only if still AVAILABLE
  D-->>A: 1 row changed (or 0)
  A-->>U: Held for 10 minutes (or "seat taken")
  U->>A: Pay (mock)
  A->>D: Confirm booking if hold is still valid
```

A hold expires after 10 minutes. The expiry is checked again at payment time, so a late cleanup job can never let an expired hold through.

## Status

| Area | State |
|---|---|
| Validation pipe, standard error format, Swagger docs | Done |
| Refund rule (percentage by time before departure) | Done, unit tested |
| Trip date planning from a weekly schedule (India time) | Done, unit tested |
| Seat layout generator (seater and sleeper) | Done, unit tested |
| Booking reference generator, seat hold expiry rules | Done, unit tested |
| Price calculation (whole paise), seat selection rules, booking request validation | Done, unit tested |
| Password hashing (scrypt), JWT token service, roles guard | Done, unit tested |
| Confirmation email builder | Done, unit tested |
| Request-level tests for validation and error format | Done |
| Database schema and migrations (Prisma + MySQL) | Planned |
| Auth service logic (register, login, refresh rotation, logout) | Done, unit tested |
| Register, login, refresh and logout endpoints | Planned |
| Bus, route and schedule rules (ownership, validation, clash check) | Done, unit tested |
| Bus, route and schedule management | Planned |
| Trip generation logic (idempotent, 30-day window, price snapshot) | Done, unit tested |
| Trip search rules (India date window, paging) and seat map builder | Done, unit tested |
| Trip generation job, trip search, seat map | Planned |
| Booking service logic (hold, confirm, cancel, expiry) | Done, unit tested |
| Seat hold, mock payment, booking, cancellation | Planned |
| Hold expiry job, email sending | Planned |
| Angular login and register pages, route guards, auth interceptor | Done, tested (endpoints pending) |
| Angular trip search page and results list | Done, tested (API endpoint pending) |
| Angular seat map page (up to 6 seats, running total, refresh) | Done, tested (API endpoint pending) |
| Angular checkout (passenger form, hold countdown, mock payment) | Done, tested (API endpoints pending) |
| Angular app | Planned |
| Docker Compose, GitHub Actions CI, deployment | Planned |

## Run the API locally

The API starts without a database for now.

```bash
cd api
npm install
copy .env.example .env      # then fill in the values
npm run start:dev
```

- Health check: `http://localhost:4317/health`
- API docs (Swagger): `http://localhost:4317/docs`

Run the tests:

```bash
npm test
npm run test:e2e
```

Requires Node.js 24.15 or newer. The tests run with Node's `--experimental-vm-modules` flag (already set in the npm scripts), because NestJS 12 ships ESM-only packages and the project uses CommonJS with Jest.

## Scope and limits

- Payments are mock only. No real payment provider is connected.
- Seats are sold for the whole route with boarding and dropping points. There is no per-segment pricing between intermediate stops.
- All times assume India time (IST).
- Each user has one active refresh token, so logging in on a second device replaces the first session.
- Out of scope: GPS tracking, multi-leg journeys, SMS.