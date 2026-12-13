# SubTrack

[![CI](https://github.com/Risheeshh/Subtrack/actions/workflows/ci.yml/badge.svg)](https://github.com/Risheeshh/Subtrack/actions/workflows/ci.yml)

SubTrack helps people track recurring subscriptions and free trials, see their true monthly and yearly costs, and spot upcoming renewals before they are charged. It is a full-stack MERN application with individually scoped accounts.

## Table of contents

- [Screenshots & Test Run Demo](#screenshots-&-test-run-demo)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Code0 Activities](#Code0-activities)
- [Features in detail](#features-in-detail)
- [Data model](#data-model)
- [API reference](#api-reference)
- [Billing logic](#billing-logic)
- [Error handling and validation](#error-handling-and-validation)
- [Security](#security)
- [Development workflow](#development-workflow)
- [Development tooling](#development-tooling)
- [Testing](#testing)
- [Known limitations](#known-limitations)
- [Future improvements](#future-improvements)

## Screenshots & Test Run Demo

### Automated Test Suite Execution

![Running unit, integration, and component tests](docs/screenshots/test-run.gif)

*End-to-end execution of the server Vitest unit/integration suites (`npm test`), legacy `node:test` suites, and client React Testing Library component tests.*

### Application Workflows

#### Dashboard Overview
![SubTrack dashboard showing monthly/yearly totals, upcoming alerts, and category breakdown](docs/screenshots/01-dashboard.png)

#### Subscriptions Management & Filters
![Subscriptions list with search, status/category filters, and quick actions](docs/screenshots/02-subscriptions.png) 
![](docs/screenshots/03-subscriptions.png)

#### Trial Tracking & Form Validation
![Add subscription modal showing conditional trial end date and inline validation](docs/screenshots/04-trial-validation.png)

#### Cancel Safeuard
![Showing proper safeguard for cancelling any subscriptions](docs/screenshots/05-cancel-safeguard.png)
## Features

- Account registration, login, and private user sessions.
- Email/password and Google sign-in.
- Subscription and free-trial management, including externally paid billing periods.
- Monthly and yearly spending summaries, category breakdowns, and upcoming alerts.
- A dashboard card for subscriptions paid in the last 30 days.
- Responsive dashboard and subscription-management interface.

## Tech stack

- **MongoDB and Mongoose** store users and subscriptions with schema-level constraints.
- **Express 4 and Node.js** provide a layered JSON API.
- **React 18 and Vite** power the client-side application and development server.
- **Tailwind CSS** provides responsive utility-first styling.
- **Recharts** renders the dashboard's category-spending chart.
- **Zod** validates server configuration and request input.
- **Vitest and `node:test`** run server unit, integration, and legacy tests, plus client component tests.
- **React Testing Library** tests React components, forms, and user interactions in jsdom.
- **Supertest and `mongodb-memory-server`** run isolated end-to-end API integration tests against an in-memory database.
- **GitHub Actions** runs Node 20 lint, test, and client-build checks on pushes and pull requests.
- **ESLint and Prettier** enforce code quality and consistent formatting.


## Architecture

```text
React pages -> hooks -> API modules -> Express routes -> controllers
                                                    -> services -> Mongoose -> MongoDB
```

The server separates HTTP handling, business rules, persistence, and validation. The client separates page composition, reusable UI, session state, and API access.

```text
server/src/{config,constants,models,routes,controllers,services,middleware,validators,utils,scripts}
client/src/{api,components,context,hooks,pages,utils}
docs/{ARCHITECTURE,API,DECISIONS,TESTING,KNOWN_LIMITATIONS}.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for request lifecycle details.
See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for product and deployment boundaries.

## Getting started

### Prerequisites

- Node.js 20 or newer and npm.
- MongoDB locally or a MongoDB Atlas connection string.

### Install

```powershell
cd server
npm install
Copy-Item .env.example .env

cd ..\client
npm install
Copy-Item .env.example .env
```

Set `MONGODB_URI` and `JWT_SECRET` in `server/.env`. To enable Google sign-in,
set the same Google OAuth web client ID as `GOOGLE_CLIENT_ID` in `server/.env`
and `VITE_GOOGLE_CLIENT_ID` in `client/.env`; allow `http://localhost:5173` as
an authorized JavaScript origin in Google Cloud. Start MongoDB, then run the
server and client in separate terminals:

```powershell
cd server
npm run dev
```

```powershell
cd client
npm run dev
```

The API listens on port `5000` after it connects to MongoDB. Vite prints the client URL (normally `http://localhost:5173`).

### Seed a local demo account

The seed command creates a demo account and 11 representative subscriptions in the configured MongoDB database, including trials ending in 2 and 6 days, renewals due in 1, 3, and 5 days, all billing cycles, paused and cancelled examples, and a Jan-31 monthly anchor. Subscription dates are calculated relative to the run date. It creates the user only when the email is unused, adds subscriptions only when that user has none, leaves existing account data untouched, and refuses to run with `NODE_ENV=production`.

From `server`, after configuring `.env` and starting MongoDB:

```powershell
$env:SEED_NAME = "SubTrack Demo User"
$env:SEED_EMAIL = "demo@example.com"
$env:SEED_PASSWORD = Read-Host -Prompt "Choose a local demo password"
$env:SEED_CURRENCY = "INR"
npm run seed
Remove-Item Env:SEED_NAME, Env:SEED_EMAIL, Env:SEED_PASSWORD, Env:SEED_CURRENCY -ErrorAction SilentlyContinue
```

The email and password are required; the name and currency default to `SubTrack Demo User` and `INR`. Seed credentials are used only by the seed command and should not be committed or reused for a production account.

## Environment variables

| Variable | Package | Purpose |
| --- | --- | --- |
| `PORT` | Server | HTTP listening port |
| `MONGODB_URI` | Server | MongoDB connection string |
| `JWT_SECRET` | Server | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | Server | Access token lifetime |
| `CLIENT_ORIGIN` | Server | Allowed browser origin for CORS |
| `GOOGLE_CLIENT_ID` | Server | Google OAuth web client ID used to verify ID tokens |
| `NODE_ENV` | Server | Runtime environment |
| `VITE_API_URL` | Client | API base URL |
| `VITE_GOOGLE_CLIENT_ID` | Client | Public Google OAuth web client ID used by Google Identity Services |
| `SEED_NAME` | Server seed command | Optional demo account name |
| `SEED_EMAIL` | Server seed command | Required email for the seed account |
| `SEED_PASSWORD` | Server seed command | Required password; validated using registration rules |
| `SEED_CURRENCY` | Server seed command | Optional three-letter display currency (default `INR`) |

Never commit `.env` files or real credentials. Only example environment files belong in version control.

## Code0 activities

#### 1. Understanding the codebase before writing tests

Before any tests existed, I used Code0 to understand how the application
actually behaves at its boundaries. That understanding shaped the whole test
design:

- `server/src/config/env.js` validates the environment at import time and
  `app.js` imports it, so the integration harness has to set `MONGODB_URI` and
  a 32+ character `JWT_SECRET` *before* the app is imported.
- The create schema is `.strict()`, so some real states (an expired trial, a
  `cancelledAt` value) cannot be produced through the API. Tests seed those
  directly through Mongoose, which is how lazy trial conversion is exercised.
- The auth router's limit of 10 requests per 15 minutes effectively allows 9,
  so auth tests budget their HTTP calls and test the shared `authenticate`
  middleware through an unlimited route instead.
- `buildSummary` reads `subscription._id`, so summary fixtures must mirror
  Mongoose documents.

**Outcome:** the fixture and isolation design documented in
`docs/TESTING.md`, with fixtures whose field names mirror the Mongoose models
and Zod schemas exactly and whose dates are computed relative to the run date.

#### 2. API and database integration testing

Code0 helped me build the integration layer: 55 tests that run
`supertest(app)` against the real Express app (no listener, thanks to the
`app.js`/`server.js` split) and an in-memory MongoDB from
`mongodb-memory-server`. The harness starts one server per test file, connects
Mongoose, and wipes every collection before each test. The suites cover:

- Auth: registration with no `passwordHash` leakage, duplicate email (409),
  identical 401 messages for unknown email and wrong password, and expired,
  malformed and wrong-secret tokens.
- Subscriptions: ownership derived from the JWT, owner-scoped filtering and
  sorting, PATCH semantics, status transitions with `cancelledAt` handling,
  and delete followed by 404.
- Lazy trial conversion on list and summary reads, summary totals and alerts
  end to end, and cross-user isolation (another user's GET, PATCH, status
  change or DELETE returns 404).

**Outcome:** 131 server Vitest tests (unit and integration) plus 9 legacy
`node:test` tests, all passing.

#### 3. Debugging

Writing tests against the real schemas and components surfaced two genuine
application bugs, and Code0 helped diagnose and fix both:

- **Zod default injection in the update schema.** The update schema was built by
  applying `.partial()` to the create fields, and `reminderDaysBefore` carries
  `.default(3)`. Zod keeps defaults through `.partial()`, so every PATCH silently
  gained `reminderDaysBefore: 3`, resetting a custom reminder window on any
  edit. It also meant `{}` parsed to a non-empty object, so the "at least one
  field" rule could never fire. The fix was a dedicated field set without
  defaults, plus a rule rejecting a past `trialEndsAt` on update (create already
  enforced it). Regression tests exist at the unit level
  (`validators.test.js`) and over HTTP (`subscriptions.test.js`).
- **`SubscriptionForm` crash without `serverFieldErrors`.** `fieldError()` read
  `serverFieldErrors[name]` with no default, so rendering the form without the
  prop threw a `TypeError`. The live app was unaffected because its only caller
  always passes `{}`, but the component was fragile. Fixed with a default value.

It also helped me work through test-infrastructure failures: Vitest collecting
the legacy `node:test` suites and failing ("No test suite found"), the wrong
jest-dom entry point under Vitest, and React Testing Library renders
accumulating between tests because automatic cleanup is off when Vitest globals
are disabled.

**Outcome:** both application bugs fixed with regression tests, and a documented
log of each infrastructure issue in `docs/TESTING.md`.

#### 4. Component development and testing

I used Code0 to write the 28 React Testing Library tests, covering the route
guard, the subscription form, the dashboard and the subscriptions page. Notable
details:

- jsdom implements neither `ResizeObserver` (needed by Recharts'
  `ResponsiveContainer`) nor `<dialog>.showModal()` (needed by
  `ConfirmationDialog`), so the test setup stubs both.
- Components are tested by mocking the API modules and the auth context, so no
  network is involved.
- Client fixtures mirror the backend response contracts, and amounts tie out
  with the server fixtures (monthly total 5557, yearly 66684) so both suites
  assert the same numbers.
- The 300 ms search debounce is covered, and delete and cancel flows are
  asserted to call the API only after confirmation in the dialog.

**Outcome:** 28 passing component tests and a passing production build.

#### 5. Refactoring and maintainability

Code0 helped me make the test setup and the code under test easier to maintain:

- Split the Vitest configuration into `unit` and `integration` projects scoped
  to `tests/**`, so the legacy runner and the new one coexist cleanly.
- Added `test:legacy` and `test:all` scripts (with an explicit file list because
  shell globbing for `node --test` is not portable across PowerShell, cmd and
  Unix), so one command runs every server test.
- Moved test runners and Testing Library packages from `dependencies` to
  `devDependencies` in both packages.
- Separated the update schema's field set from the create schema's, removing the
  coupling that caused the default-injection bug.
- Added a test that checks the demo seed data (dynamic trial and renewal dates,
  reminder windows, lifecycle states, categories and the Jan-31 anchor).

**Outcome:** 168 automated tests in total (131 server Vitest, 9 legacy
`node:test`, 28 client), all passing, with the commands documented.
#### Other use cases 
### Case 1 — billing anchor clamping (`getNextBillingDate`)

**Question:** "If a subscription starts on Jan 31, what's its next billing date in February?" — the kind of edge case that breaks monthly anchors in short months.

**FUNCTIONS trace:** `getNextBillingDate` is defined in `server/src/services/billing.service.js:77`. Its callers:
- `server/src/services/subscription.service.js` — `listSubscriptions` sorts by `getNextBillingDate(...).getTime()` (the `sort=nextBilling` option).
- `server/src/services/summary.service.js` — `buildSummary` computes `nextBillingDate` for renewal alerts.
- `server/src/services/billing.service.js` itself — `withBillingFields` calls it, alongside `toMonthlyCost`/`toYearlyCost`, which feed the controller responses.

**GRAPH view:** at directory level, `server/src/services` imports `server/src/utils`, `server/src/models`, `server/src/constants`, `server/src/config` and `server/src/validators`. At file level inside `services`, `billing.service.js` imports no other project service, but is imported by both `subscription.service.js` and `summary.service.js` — so a change to billing logic touches both the list endpoint and the summary endpoint.

**What we found :** billing dates are computed on the fly from the original `startDate` anchor each cycle — not chained month-to-month — so a Jan-31 subscription lands on Feb 29 in 2024 (leap year), then back to Mar 31, Apr 30, May 31. The `jan31Anchor` suite in `server/tests/unit/billing.edge.test.js` locks this in (6 tests covering 2024/2025). 

### Case 2 — lazy trial conversion (`syncTrialConversions`)

**Question:** "What happens to a trial that expired while the user wasn't looking?"

**FUNCTIONS trace:** `syncTrialConversions` is defined in `server/src/services/subscription.service.js:29`. It runs a Mongoose `updateMany` with an update pipeline (`status → active`, `startDate → trialEndsAt`) for trials whose `trialEndsAt` is before now. Callers:
- `listSubscriptions` — converts before every list read.
- `getSummary` (`server/src/services/summary.service.js:120`) — converts before every summary read, then delegates to `buildSummary`, which pulls in `getNextBillingDate`, `toMonthlyCost`, `toYearlyCost` from `billing.service.js`.

**GRAPH view:** `subscription.service.js` (8 symbols, inDegree 1, outDegree 1) imports `billing.service.js`, `AppError`, the `Subscription` model, validators and constants. `summary.service.js` (4 symbols) imports both `billing.service.js` and `subscription.service.js`, so the summary flow is: route → controller → `getSummary` → `syncTrialConversions` → `Subscription.updateMany` → `buildSummary` → billing functions → JSON response. The directory graph shows `server/src/routes` → `server/src/controllers` → `server/src/services` → `server/src/models`.

**What we found :** the conversion is persisted to MongoDB, not just presented — `GET /api/subscriptions` and `GET /api/summary` both flip an expired trial to active and set `startDate` to `trialEndsAt`, and a follow-up `findById` confirms the stored document changed. Covered by integration tests at `server/tests/integration/subscriptions.test.js:337` ("lazy trial auto-conversion") plus unit tests in `billing.edge.test.js`. Because conversion runs on both read paths, any change to trial logic must be re-checked against both endpoints.

#### Reflection

Code0's GRAPH and FUNCTIONS features helped me better understand the structure of the appliction from the beginning and especially as it started to expand into a deeper repository. I was able to understand dependencies between individual files, functions and the tests scripts. Being able to debug effectively, remove unnecessary code logic and improve maintaibility are the things codezero helped me out most in.

## Features in detail

### API foundation and health check

**What it does:** Starts an Express API after connecting to MongoDB and reports whether the HTTP application is responsive.

**Why it exists:** A clear server startup boundary and health route make the API deployable and easy to check independently from the client.

**Implementation:** `server/src/config/env.js` validates environment settings with Zod before the app starts. `server/src/config/db.js` owns the Mongoose connection. `server/src/app.js` configures Helmet, allowlisted CORS, Morgan, JSON parsing, and routes without listening on a port. `server/src/server.js` connects to MongoDB before opening the HTTP listener. `server/src/routes/health.routes.js` returns the health response.

The health handler is `GET /api/health`; its response uses the standard success envelope. The server requires a MongoDB URI and a JWT secret of at least 32 characters at startup. JSON request bodies are limited to 1 MB, and CORS allows only `CLIENT_ORIGIN`. Environment validation and database connection failures are surfaced during startup.

**API:** `GET /api/health` has no request body and returns HTTP 200 with `{ "success": true, "data": { "status": "ok" } }`.

**Manual verification:** With MongoDB running and `server/.env` configured, run `npm run dev` from `server`, then in another PowerShell terminal run:

```powershell
curl.exe -i http://localhost:5000/api/health
```

For startup without a local `.env`, use `Copy-Item .env.example .env` from the `server` directory and configure `MONGODB_URI` and `JWT_SECRET`.

### Centralized API errors

**What it does:** Returns API errors using one JSON envelope, maps expected validation and persistence errors to client statuses, and turns unknown routes into JSON 404 responses.

**Why it exists:** Callers need predictable status codes and field-level validation feedback without exposing internal exceptions or leaking whether another user's record exists.

**Implementation:** Controllers and async routes can forward rejected promises through `server/src/utils/asyncHandler.js`. `server/src/utils/AppError.js` represents expected operational failures. `server/src/middleware/notFound.js` forwards an explicit 404, and `server/src/middleware/errorHandler.js` serializes errors after all routes. It maps Zod and Mongoose validation errors to 400, invalid Mongoose casts to 400, duplicate-key conflicts to 409, JWT errors to 401, malformed JSON to 400, oversized bodies to 413, and unknown exceptions to a generic 500. Validation responses include `details: [{ field, message }]`. Internal stacks are returned only in development; unexpected errors are written to stderr.

**API surface:** Unknown routes and malformed bodies return `{ "success": false, "error": { "message": "..." } }`. Validation errors additionally return a `details` array. The middleware also forwards errors if a response has already started rather than attempting a second response.

**Manual verification:** With the server running, check a missing route and a malformed JSON body:

```powershell
curl.exe -i http://localhost:5000/api/does-not-exist
curl.exe -i -X POST http://localhost:5000/api/health -H "Content-Type: application/json" --data "{"
```

The first request returns 404 `Route not found`; the second returns 400 `Invalid JSON body`.

### User authentication

**What it does:** Registers accounts, verifies logins, and provides an authenticated profile endpoint using signed bearer tokens.

**Why it exists:** Subscription data is private to each individual, so API requests need an identity boundary before user-owned resources are exposed.

**Implementation:** `server/src/models/User.js` stores a unique, normalized email and a `select: false` password hash. `server/src/validators/auth.validators.js` checks and normalizes credentials. `server/src/middleware/validate.js` parses request input before controllers run. `server/src/routes/auth.routes.js` applies an authentication rate limit and wires endpoints through validation and `asyncHandler`. `server/src/services/auth.service.js` hashes passwords with bcrypt cost 12, compares credentials, signs JWTs, and returns a whitelisted user object. `server/src/middleware/auth.js` verifies bearer tokens and attaches `{ id }` to `req.user`; `server/src/controllers/auth.controller.js` returns the response envelope.

Registration requires a trimmed name of 1-80 characters, a valid email of at most 254 characters, and a password of at least 8 characters and at most 72 UTF-8 bytes (bcrypt's input limit). Login requires a valid email and non-empty password. Duplicate email returns 409; invalid credentials and invalid/expired tokens return 401; malformed fields return 400 with field details. All `/api/auth` endpoints share a limit of 10 requests per 15 minutes. Responses expose only `id`, `name`, `email`, and `currency`; `passwordHash` is never returned.

**API surface:**

- `POST /api/auth/register` accepts `{ "name", "email", "password" }`; returns 201 with `{ "token", "user" }`.
- `POST /api/auth/login` accepts `{ "email", "password" }`; returns 200 with `{ "token", "user" }`.
- `GET /api/auth/me` accepts `Authorization: Bearer <token>`; returns 200 with the current public user.

**Manual verification:** With MongoDB running and the server started, create a unique demo account:

```powershell
curl.exe -i -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" --data-raw '{"name":"Demo User","email":"demo@example.com","password":"SecurePass123"}'
```

Log in and use the returned token to read the profile:

```powershell
$session = (curl.exe -sS -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" --data-raw '{"email":"demo@example.com","password":"SecurePass123"}' | ConvertFrom-Json).data
curl.exe -i http://localhost:5000/api/auth/me -H "Authorization: Bearer $($session.token)"
```

Use an unused email when running the registration command again; duplicate registration returns 409.

### Subscription model and validation

**What it does:** Defines the persisted shape and input rules for user-owned subscriptions, including recurring charges and free trials.

**Why it exists:** A single shared enum set and schema boundary keep stored subscription values consistent across the API and make invalid billing/trial data fail before persistence.

**Implementation:** `server/src/constants/subscription.constants.js` defines categories, billing cycles, and statuses. `server/src/models/Subscription.js` stores the owner reference, name, category, amount, cycle, anchor date, lifecycle status, trial end, reminder lead time, optional payment method/URL/notes, and cancellation timestamp. It adds `{ user: 1, status: 1 }` for owner-scoped status queries. `server/src/validators/subscription.validators.js` defines strict creation, partial update, and lifecycle-status schemas. A trial requires `trialEndsAt` later than both its `startDate` and today. Optional strings have field-specific maximum lengths; amount must be finite and non-negative; reminder lead time is an integer from 0 to 30.

**API surface:** This schema milestone adds no HTTP endpoint; the subscription routes are introduced in the following CRUD feature.

**Verification:** Run `npm --prefix server run lint`. The schema is also checked with a future-dated trial payload and a trial payload missing `trialEndsAt`; the former parses and the latter returns field validation issues.

### Subscription CRUD API

**What it does:** Lets an authenticated user create, list, inspect, edit, and delete their own subscriptions. The list supports status/category filters, case-insensitive name search, and sort/order controls.

**Why it exists:** One user-scoped API is the persistence foundation for the subscription-management UI and prevents an account from reading or changing another account's records.

**Implementation:** `server/src/routes/subscription.routes.js` authenticates every route, validates path/body/query data, then wraps controllers with `asyncHandler`. `server/src/controllers/subscription.controller.js` translates requests to service calls and sends the response envelope. `server/src/services/subscription.service.js` applies owner ID to every read/update/delete filter; it escapes search input before building a case-insensitive name regex and merges partial updates with the current document before validating the complete subscription. Missing and foreign-owned records both return 404. List sort options are `name`, `cost`, and `nextBilling`; billing-derived sorting and computed response properties are completed by the billing feature.

Creation validates all fields and assigns ownership from `req.user`, never from request data. Updates reject empty bodies and cannot change ownership or lifecycle status; use the status-transition endpoint for pause/cancel/reactivate. Deletion returns a success envelope with `{ "deleted": true }`. Zod errors return 400 with field details, malformed IDs return 400, unauthenticated requests return 401, and missing/foreign IDs return 404.

**API surface:** `GET /api/subscriptions` accepts `status`, `category`, `search`, `sort=nextBilling|cost|name`, and `order=asc|desc`. `POST /api/subscriptions` creates a record. `GET`, `PATCH`, and `DELETE /api/subscriptions/:id` read, edit, and remove only the authenticated user's record. See [docs/API.md](docs/API.md) for bodies, response examples, and error codes.

**Manual verification:** With the server and MongoDB running and an authenticated session, create a subscription, read it, update it, filter the list, and delete it:

```powershell
$session = (curl.exe -sS -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" --data-raw '{"email":"demo@example.com","password":"SecurePass123"}' | ConvertFrom-Json).data
$token = $session.token
$created = (curl.exe -sS -X POST http://localhost:5000/api/subscriptions -H "Authorization: Bearer $token" -H "Content-Type: application/json" --data-raw '{"name":"Video Plan","category":"Entertainment","amount":299,"billingCycle":"monthly","startDate":"2026-01-15"}' | ConvertFrom-Json).data
$id = $created._id
curl.exe -i "http://localhost:5000/api/subscriptions?status=active&search=Video&sort=name" -H "Authorization: Bearer $token"
curl.exe -i http://localhost:5000/api/subscriptions/$id -H "Authorization: Bearer $token"
curl.exe -i -X PATCH http://localhost:5000/api/subscriptions/$id -H "Authorization: Bearer $token" -H "Content-Type: application/json" --data-raw '{"amount":349}'
curl.exe -i -X DELETE http://localhost:5000/api/subscriptions/$id -H "Authorization: Bearer $token"
```

To confirm ownership isolation, request a record ID using a different user's token; it returns the same 404 as a nonexistent ID.

### Subscription status transitions

**What it does:** Pauses, cancels, resumes, or reactivates an owned subscription while keeping cancellation metadata consistent.

**Why it exists:** Lifecycle changes have side effects that should not be hidden in generic field edits: cancellation records a timestamp, and reactivation removes it.

**Implementation:** `PATCH /api/subscriptions/:id/status` validates the path ID and a target status (`active`, `paused`, or `cancelled`), then calls `updateSubscriptionStatus` in `server/src/services/subscription.service.js`. The service fetches by both subscription ID and authenticated user ID, sets `cancelledAt` on the first cancellation, clears it on activation, and prevents changing a cancelled subscription directly to paused. The generic PATCH schema excludes status so callers cannot bypass these rules.

**API surface:** `PATCH /api/subscriptions/:id/status` accepts `{ "status": "paused" }`, `{ "status": "cancelled" }`, or `{ "status": "active" }`; success returns the updated subscription in `data`. Invalid status returns 400, unauthenticated requests return 401, and invalid/missing/foreign IDs return 400/404 as appropriate.

**Manual verification:** With an owned subscription ID and bearer token:

```powershell
curl.exe -i -X PATCH http://localhost:5000/api/subscriptions/$id/status -H "Authorization: Bearer $token" -H "Content-Type: application/json" --data-raw '{"status":"paused"}'
curl.exe -i -X PATCH http://localhost:5000/api/subscriptions/$id/status -H "Authorization: Bearer $token" -H "Content-Type: application/json" --data-raw '{"status":"cancelled"}'
curl.exe -i -X PATCH http://localhost:5000/api/subscriptions/$id/status -H "Authorization: Bearer $token" -H "Content-Type: application/json" --data-raw '{"status":"active"}'
```

Confirm `cancelledAt` appears after cancellation and is absent after reactivation.

### Billing calculations

**What it does:** Adds `monthlyCost`, `yearlyCost`, `nextBillingDate`, and `daysUntilNextBilling` to subscription list and detail responses and sorts by true monthly cost or computed next billing date.

**Why it exists:** A yearly or quarterly payment should be compared by its monthly-equivalent cost, and renewals must stay anchored to the original charge date rather than drift after short months.

**Implementation:** `server/src/services/billing.service.js` contains pure cost/date helpers: `toMonthlyCost`, `toYearlyCost`, `getNextBillingDate`, `daysUntil`, and `withBillingFields`. `server/src/controllers/subscription.controller.js` enriches list/detail results; the list service sorts `cost` by normalized monthly value and `nextBilling` by the computed renewal date. The date algorithm normalizes to start-of-day, estimates the smallest cycle count, then applies that count to the original anchor with date-fns `addWeeks`, `addMonths`, or `addYears`. It never adds a new interval to the prior computed renewal. Monetary values remain unrounded until display formatting.

Monthly equivalents are weekly `amount * 52 / 12`, monthly `amount`, quarterly `amount / 3`, and yearly `amount / 12`. Yearly cost is monthly cost times 12. For a January 31 monthly anchor, February can be the 28th (or 29th in a leap year), and March returns to the 31st because each date is recalculated from January 31.

**API surface:** `GET /api/subscriptions` and `GET /api/subscriptions/:id` now include `nextBillingDate`, `daysUntilNextBilling`, `monthlyCost`, and `yearlyCost` per item. These are computed values, not persisted fields. `sort=cost` uses `monthlyCost`; `sort=nextBilling` uses `nextBillingDate`.

**Verification:** Run `npm --prefix server run test` for billing formula, month-end, leap-year, exact-due-date, and calendar-day cases, and `npm --prefix server run lint`. With MongoDB and an authenticated session, inspect the computed fields with:

```powershell
curl.exe -sS http://localhost:5000/api/subscriptions -H "Authorization: Bearer $token" | ConvertFrom-Json
```

### Lazy trial conversion

**What it does:** Converts a user's trial subscriptions whose `trialEndsAt` is earlier than the current time into active subscriptions and resets their billing anchor to the trial end.

**Why it exists:** Trial records transition when the application next reads that user's subscription data, avoiding a background scheduler while keeping displayed spend and status current.

**Implementation:** `syncTrialConversions(userId, now)` in `server/src/services/subscription.service.js` issues one idempotent `updateMany` scoped to that user and `status=trial`. An update pipeline sets `status=active` and `startDate=$trialEndsAt`. The subscription list invokes it before querying; the summary endpoint will use the same helper. The filter excludes already-converted records, so repeated reads are safe.

**API surface:** `GET /api/subscriptions` performs conversion before returning the user's list. There is no separate conversion endpoint.

**Verification:** `npm --prefix server run test` includes a focused assertion that conversion issues exactly one user-scoped update with the expected date pipeline. For a database-backed check, request the subscription list for a user with a trial whose end date is in the past, then verify its status is `active` and `startDate` equals its prior `trialEndsAt`.

### Spending summary and renewal alerts

**What it does:** Returns active monthly/yearly spend, active and trial counts, estimated monthly spend after current trials, active spend by category, and upcoming renewal/trial-ending alerts.

**Why it exists:** A list of recurring charges alone does not show the total commitment or identify which charges need attention soon.

**Implementation:** `GET /api/summary` authenticates the user and calls `getSummary` in `server/src/services/summary.service.js`. The service first invokes the same `syncTrialConversions` helper used by subscription listing, then loads only documents for `req.user.id` and passes them to the pure `buildSummary` calculation. Only active subscriptions contribute to current totals and category breakdowns. Trials contribute to `trialCount` and `pendingAfterTrials` (monthly equivalent) but not current spend; paused and cancelled subscriptions are excluded. Alerts include active renewals and trial ends when `daysLeft` is between zero and `reminderDaysBefore`, sorted ascending. An alert is `urgent` at 0-1 days and `soon` otherwise.

**API surface:** `GET /api/summary` requires a bearer token and has no body. It returns `{ monthlyTotal, yearlyTotal, activeCount, trialCount, pendingAfterTrials, byCategory, alerts }`; `docs/API.md` shows the exact response shape. Errors use the central envelope, including 401 for a missing/invalid token.

**Manual verification:** With MongoDB, the server, and an authenticated session:

```powershell
curl.exe -i http://localhost:5000/api/summary -H "Authorization: Bearer $token"
```

Check active-only totals against the subscription list, and verify alert ordering and thresholds against each subscription's reminder setting. `npm --prefix server run test` covers active/trial/paused/cancelled accounting, category totals, alert shapes, severity, and ordering.

### Client routing and API layer

**What it does:** Provides a React/Vite shell with navigation, route handling, reusable formatting, and API modules for authentication, subscriptions, and summaries.

**Why it exists:** Keeping HTTP configuration and response unwrapping in one place prevents pages from duplicating transport details and gives future hooks a consistent API.

**Implementation:** `client/src/App.jsx` defines React Router routes and `client/src/components/AppLayout.jsx` wraps pages with `Navbar`. The dashboard is lazy-loaded with an accessible loading fallback so its charting code does not inflate the initial application bundle. `client/src/api/client.js` creates the Axios instance using `VITE_API_URL`, adds a stored bearer token to requests, and clears the token and redirects on 401. `client/src/api/auth.js`, `subscriptions.js`, and `summary.js` call their matching server endpoints and return envelope `data`. `client/src/utils/constants.js` holds client enum values and the session storage key; `client/src/utils/format.js` centralizes currency, dates, cycle labels, and relative day counts.

**Error behavior:** Axios rejects failed responses unchanged for page-level handling. A 401 clears the persisted token and navigates to `/login`; structured server field details remain available on `error.response.data.error.details`.

**Manual verification:** Run `npm run dev` from `client`, open the printed Vite URL, and navigate between Dashboard and Subscriptions. `npm --prefix client run lint` and `npm --prefix client run build` verify the route shell and API modules.

### Subscription list UI

**What it does:** Displays each subscription's name, category, amount/cycle, status, monthly equivalent, next billing date, and relative days remaining. It handles loading, request errors with retry, and a first-use empty state.

**Why it exists:** Users need a quick, readable view of their recurring commitments and renewal dates before editing or managing them.

**Implementation:** `client/src/hooks/useSubscriptions.js` loads the authenticated list and exposes `subscriptions`, `isLoading`, `error`, and `refresh`. `client/src/pages/SubscriptionsPage.jsx` selects loading/error/empty/list states and provides a debounced name search, category/status filters, and server-backed sorting by next billing, monthly cost, or name in either order. The query hook discards stale responses when filters change; successful lifecycle updates retain the server-computed billing fields while removing records that no longer match the selected filters. `client/src/components/SubscriptionCard.jsx` presents billing fields using `client/src/utils/format.js`; `EmptyState`, `ErrorState`, and `Spinner` make request states consistent. The page uses the authenticated user's currency.

**API surface:** Calls `GET /api/subscriptions` through `client/src/api/subscriptions.js`. The API returns computed cost and renewal fields as documented in [docs/API.md](docs/API.md).

**Manual verification:** Sign in, open Subscriptions, and check the card values against the API response. Search for part of a name, filter by category and status, sort by monthly cost/name/next billing in both directions, and clear the filters. Confirm a no-match filter shows a distinct empty state. For the first-use empty state, use an account with no subscriptions; simulate an API failure to check the error message and Retry button.

### Subscription create and edit form

**What it does:** Creates subscriptions and edits their editable fields through a responsive form. Selecting `trial` reveals a required trial-end date.

**Why it exists:** Users need to accurately record recurring costs and trials, with validation that prevents invalid billing details from being saved.

**Implementation:** `client/src/pages/SubscriptionFormPage.jsx` handles create/edit routes, loads existing records for editing, submits through the subscription API module, and displays load/save errors. `client/src/components/SubscriptionForm.jsx` owns form state and field validation. It mirrors server rules for names, categories, finite non-negative amounts, billing cycles, dates, status, trial end, integer reminder days (0-30), URL, payment method, and notes. Edit mode omits lifecycle status because status changes use the dedicated transition endpoint. Server `details` map back to their fields. `FormField` and the form controls use labels, `aria-invalid`, and associated error text. Successful saves return to the subscription list.

**API surface:** Create uses `POST /api/subscriptions`; edit uses `GET /api/subscriptions/:id` followed by `PATCH /api/subscriptions/:id`. The payload and errors match [docs/API.md](docs/API.md).

**Manual verification:** Open Subscriptions and select Add subscription. Submit an empty form to see required-field errors; choose Trial to reveal Trial ends, and try a date not after today/start date. Enter valid details and save. Open an existing subscription's edit form, change its amount, save, and confirm the updated card value.

### Subscription management actions

**What it does:** Adds edit links, status transitions, and deletion to each subscription card. Trials can be activated, paused, or cancelled; active subscriptions can be paused or cancelled; paused subscriptions can be resumed or cancelled; cancelled subscriptions can be reactivated. Cancellation and deletion require confirmation.

**Why it exists:** Users need to manage a subscription's lifecycle and remove obsolete records without accidentally making destructive changes.

**Implementation:** `client/src/components/SubscriptionCard.jsx` presents actions appropriate to the current lifecycle state. `client/src/pages/SubscriptionsPage.jsx` calls the status and delete API methods, updates the list after successful responses, and reports success or failure with `Toast`. `ConfirmationDialog` uses a native modal dialog for cancellation/deletion confirmation. Cancellation timestamps and invalid transitions remain enforced by the server.

**API surface:** Status changes use `PATCH /api/subscriptions/:id/status`; removal uses `DELETE /api/subscriptions/:id`. The UI follows the lifecycle and response contracts in [docs/API.md](docs/API.md).

**Manual verification:** On a populated list, pause an active subscription and confirm its card offers Resume. Cancel it and confirm the dialog, then reactivate it. Try deleting another record, dismiss the confirmation and verify it remains; confirm deletion and verify it disappears. Check that successful and failed requests show an appropriate notification.

### Auth context and protected routes

**What it does:** Restores a saved session from `/api/auth/me`, exposes login/register/logout actions to the UI, and prevents unauthenticated access to the dashboard and subscription pages.

**Why it exists:** Session state needs one source of truth across navigation and refreshes, while private routes should not render before authentication is resolved.

**Implementation:** `client/src/context/AuthContext.jsx` owns user, token, restore loading/error, and auth actions. Successful login/register responses save the token and public user. On initial load, a saved token is checked through `/auth/me`; 401 clears the session, while network/server failures stay visible with a retry option. `client/src/components/ProtectedRoute.jsx` shows a loading state during restore, an explicit retry/sign-out error state, and redirects anonymous users to `/login`. `client/src/components/Navbar.jsx` switches between login/register links and sign-out based on the context.

The bearer token is stored under `subtrack_token` in `localStorage`, as configured in `client/src/utils/constants.js`. This keeps sessions across refreshes but makes tokens accessible to JavaScript and therefore exposed if an XSS vulnerability occurs. See [docs/DECISIONS.md](docs/DECISIONS.md) and [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

**Manual verification:** Start the client, open `/dashboard` with no token and confirm it redirects to `/login`. Sign in with a valid account, refresh the page, and confirm the session is restored; sign out and confirm private routes redirect again.

### Dashboard summary UI

**What it does:** Shows active monthly and yearly spend, active-subscription and trial counts, trial monthly cost after conversion, category spending, and upcoming renewal/trial-ending alerts.

**Why it exists:** The dashboard turns the existing per-user summary endpoint into an at-a-glance view of current commitments and dates that need attention.

**Implementation:** `client/src/hooks/useSummary.js` loads the summary with stale-request protection, retry, and explicit error states. `client/src/pages/DashboardPage.jsx` formats totals using the signed-in user's currency, renders upcoming alerts with urgency, and shows a first-subscription call-to-action instead of zero-value summary cards when `subscriptionCount` is zero. The summary count includes paused and cancelled subscriptions, so those accounts retain their regular dashboard. `client/src/components/SpendingByCategoryChart.jsx` renders a responsive Recharts bar chart plus a screen-reader text equivalent. Dashboard loading is code-split in `client/src/App.jsx`.

**API surface:** Calls `GET /api/summary` through `client/src/api/summary.js`; the response shape and active/trial accounting are documented in [docs/API.md](docs/API.md).

**Manual verification:** With subscriptions and trials in the account, compare dashboard totals and category values to the API response. Check that trials are excluded from current spend but shown in the trial count and pending monthly cost. Confirm alerts are ordered by urgency/date, the empty-alert message appears outside reminder windows, and a failed request offers Retry. For an account with no subscriptions, verify summary cards are replaced by an “Add your first subscription” link to `/subscriptions/new`.

### Login and registration UI

**What it does:** Presents responsive login and account-creation forms with field-level client/server errors and disabled submit states while requests are in progress.

**Why it exists:** Clear, early validation prevents malformed credentials from reaching the API, while server field details let users fix the exact invalid input.

**Implementation:** `client/src/pages/LoginPage.jsx` and `RegisterPage.jsx` use `AuthContext` actions and navigate to `/dashboard` after success. `client/src/components/FormField.jsx` associates labels and errors with each input using `htmlFor`, `aria-invalid`, and `aria-describedby`. `client/src/utils/authForm.js` mirrors server checks for name, email, password minimum length, and bcrypt's 72-byte limit, and maps the server's `details` array to fields. Both forms render request failures in an alert region and guard against duplicate submits.

**API surface:** Login calls `POST /api/auth/login`; registration calls `POST /api/auth/register`. Both use the response/session contract documented in [docs/API.md](docs/API.md). Client validation prevents submission on invalid input; server validation and 401/409 errors are surfaced inline.

**Manual verification:** Open `/register`, submit the empty form, and confirm name/email/password errors appear. Register a new email with matching passwords, confirm navigation to Dashboard, sign out, then log in with the same credentials. Try a duplicate email and invalid credentials to confirm server errors are displayed.

## Data model

| Model | Fields and constraints |
| --- | --- |
| `User` | `name` required, trimmed, 1-80 characters; unique `email` required, lowercase, trimmed, at most 254 characters; `passwordHash` required and excluded from normal queries; `currency` defaults to `INR`; timestamps `createdAt` and `updatedAt`. |
| `Subscription` | `user` required `ObjectId` reference to `User`; `name` 1-80 characters; category enum; `amount` finite and at least 0; `billingCycle` enum; `startDate` required date anchor; `status` enum defaulting to `active`; `trialEndsAt` required for a trial and later than start date and today; `reminderDaysBefore` integer 0-30 default 3; optional `paymentMethod` (100), URL (2048), and `notes` (500); `cancelledAt`; timestamps. Compound index `{ user: 1, status: 1 }`. |

## API reference

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Billing logic

Monthly equivalents: weekly `amount * 52 / 12`; monthly `amount`; quarterly `amount / 3`; yearly `amount / 12`. Yearly cost is monthly cost times 12. Calculations retain precision; rounding is for presentation only.

The next billing date is the smallest `startDate + n * cycle` that is on or after today, calculated from the original start date. All dates are normalized to start-of-day. This preserves a Jan 31 monthly anchor across February (28/29) and back to March 31, and handles leap-year anniversaries. Expired trials are lazily converted to active on subscription list and summary reads, with `startDate` reset to `trialEndsAt`. In summary totals, trials are excluded from current spend and shown as pending after trial; only active subscriptions count toward spend. Paused and cancelled subscriptions do not count.

## Error handling and validation

The API validates startup configuration and endpoint input with Zod. A shared error handler maps validation, Mongoose, JWT, and application errors into `{ "success": false, "error": { "message": "...", "details": [] } }`, with field details where relevant. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request lifecycle.

## Security

The API uses Helmet security headers, a single configured CORS origin, bcrypt password hashes (cost 12), JWT authentication, and a 10-requests-per-15-minutes limit on auth routes. Subscription and summary database queries are scoped to the authenticated user.

## Development workflow

Both packages provide lint and test scripts; each also includes format and development scripts, and the client provides a production build. See [Testing](#testing) for the commands. Commits use concise Conventional Commit subjects. Run lint, tests, and the client build before committing changes.

## Development tooling

The project is built and checked with Node.js, npm, Git, Vite, ESLint, and Prettier. 

## Testing

All suites run from the package directories; no external MongoDB is needed (integration tests use an in-memory server):

```powershell
cd server
npm run test:all    # Vitest unit + API integration and legacy suites (140 tests)

cd ..\client
npm test            # React Testing Library component tests (28 tests)
npm run build       # verify the production client build
```

| Layer | Location | Tests | Covers |
| --- | --- | --- | --- |
| Server unit (Vitest) | `server/tests/unit/` | 76 | Zod validators (auth, subscription create/update/status), billing/summary edge cases (month-end anchors, alert severity, totals), and run-relative seed data |
| Server legacy (`node:test`) | `server/test/` | 9 | Fixed-date billing math, status-transition guards, summary composition |
| Server API integration (supertest + in-memory MongoDB) | `server/tests/integration/` | 55 | Auth flows, subscription CRUD, strict-validation boundary, lazy trial conversion, summary endpoint, cross-user isolation |
| Client components (React Testing Library) | `client/src/__tests__/` | 28 | Route guard, subscription form validation/payloads, dashboard states/alerts, subscriptions list filters and confirm-gated delete |

See [docs/TESTING.md](docs/TESTING.md) for commands, scenario details, and fixture/isolation notes, and [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for product boundaries and bugs caught during testing.

## Known limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for current limitations.

## Future improvements

- Optional email reminders and CSV export.
