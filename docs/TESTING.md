# Testing

SubTrack has four automated test layers: server Vitest unit tests,
server legacy `node:test` suites, server API integration tests against an
in-memory MongoDB, and client React Testing Library component tests.
All counts below are from a verified run (167 tests total, all passing).

## Contents

- [Commands](#commands)
- [Test layers](#test-layers)
- [Fixtures and isolation](#fixtures-and-isolation)
- [Bugs caught and fixed during testing](#bugs-caught--fixed-during-testing)

## Commands

Run each suite from its package directory:

```powershell
# Server — Vitest unit + integration projects (130 tests)
cd server
npm test

# Server — legacy node:test suites (9 tests; explicit file list because
# `node --test test/*.test.js` shell-glob expansion does not work in
# PowerShell/cmd on Windows)
node --test test/billing.service.test.js test/subscription.service.test.js test/summary.service.test.js

# Client — Vitest + React Testing Library component tests (28 tests)
cd client
npm test

# Client — verify the production build still succeeds
npm run build
```

Notes:

- The server `npm test` script (`vitest run`) executes two Vitest
  **projects** defined in `server/vitest.config.js`: `unit` (pure logic,
  no database) and `integration` (API tests with `tests/integration/setup.js`
  as its setup file). `passWithNoTests: true` is set so the runner exits 0
  even at scaffold stage.
- The legacy suites under `server/test/` use Node's built-in `node:test`
  runner, not Vitest. Vitest deliberately does not collect them (its
  `include` is scoped to `tests/**`); run them with the explicit
  `node --test` command above.
- Integration tests need no external MongoDB: `mongodb-memory-server`
  boots a local in-memory mongod (binary cached after first run).

## Test layers

| Layer | Runner | Files | Tests | Key scenarios verified |
| --- | --- | --- | --- | --- |
| Server unit | Vitest (`server/tests/unit/`) | `validators.test.js` (58), `billing.edge.test.js` (17) | 75 | Register/login schemas (valid, bad email, short/>72-byte password, blank/missing name); create schema `.strict()` (unknown `user`/`cancelledAt` keys rejected), amount/cycle/category enum and `reminderDaysBefore` 0–30 bounds, trial-date rules; update schema partial-update semantics and past-`trialEndsAt` rejection; status/id/query schemas. Billing edge cases with run-relative fixtures: Jan 31 anchor clamping to Feb 29, 2024 and back to Mar 31 without drift (incl. non-leap Feb 28 → Mar 31), alert severity/filtering (`urgent` daysLeft 1, `soon` ≤ `reminderDaysBefore`, `trial_ending`, paused/cancelled excluded), monthly/yearly totals excluding trial/paused/cancelled with trial spend reported separately. |
| Server legacy | `node:test` (`server/test/`) | `billing.service.test.js`, `subscription.service.test.js`, `summary.service.test.js` | 9 | Fixed-date billing math (monthly/quarterly/yearly month-end clamping from a Jan 31 anchor, leap-year anniversaries, `daysUntil`); subscription service validation, trial conversion, and status-transition guards (paused/cancelled, `cancelledAt` lifecycle); summary totals, category breakdowns, and alert composition. |
| Server integration | Vitest + supertest + `mongodb-memory-server` (`server/tests/integration/`) | `auth.test.js` (13), `subscriptions.test.js` (42), harness `setup.js` | 55 | HTTP-level flows against the real Express app (`supertest(app)`, no listener): register → 201 + JWT + no `passwordHash` leakage, duplicate email → 409, invalid input → 400, login wrong/nonexistent credentials → 401 (identical message), `/api/auth/me` and the `authenticate` guard (missing/malformed/wrong-secret/expired token → 401). Subscriptions: create binds `user` from JWT (strict Zod rejects `user`, `cancelledAt`, expired trial with 400), owner-scoped list with `status`/`category`/`search` filters and sorting, single fetch 200/404/400, PATCH update (including `reminderDaysBefore` preservation), status transitions (`cancelledAt` set/cleared/preserved, invalid transitions → 400, no PUT route → 404), delete → subsequent 404, lazy trial auto-conversion on list and summary reads, summary totals/alerts end-to-end, and cross-user isolation (foreign GET/PATCH/status/DELETE → 404). |
| Client component | Vitest + React Testing Library + jsdom (`client/src/__tests__/`) | `ProtectedRoute.test.jsx` (4), `SubscriptionForm.test.jsx` (10), `Dashboard.test.jsx` (6), `Subscriptions.test.jsx` (8), harness `setup.js` | 28 | Route guard: unauthenticated redirect to `/login`, authenticated render, restoring-session spinner, session-error panel. Form: required/negative-amount and reminder-range validation blocks `onSubmit`, `trialEndsAt` field revealed for `trial` status and required to be after today, clean typed payload (numeric `amount`, trimmed strings, `undefined` optionals). Dashboard: loading spinner, zero-state rendering, server-error banner + retry, totals/counts/trial spend, urgent/soon/trial-ending alerts. Subscriptions page: formatted amounts/cycles/status badges, status/category/search API params (300 ms debounce), delete and cancel flows gated behind `ConfirmationDialog` (API called only after confirmation). |

Total: **167 automated tests** (130 server Vitest + 9 legacy `node:test` +
28 client), plus the production client build (`npm run build` in
`client/`) as a build-level check.

## Fixtures and isolation

### Server fixtures — `server/tests/fixtures/sampleData.js`

Plain payloads whose field names mirror the Mongoose models and Zod
schemas exactly (`name`, `category`, `amount`, `billingCycle`,
`startDate`, `status`, `trialEndsAt`, `reminderDaysBefore`,
`paymentMethod`, `url`, `notes`). Exported `userA`/`userB` registration
and login payloads, stable ObjectIds (`userAId`/`userBId`), and eleven
subscriptions covering every status (`active`, `trial`, `paused`,
`cancelled`) and billing cycle (`weekly`, `monthly`, `quarterly`,
`yearly`).

Most dates are computed relative to the day the tests run (e.g.
`urgentRenewal` renews tomorrow, `soonRenewal` in 3 days within a
7-day reminder window), so alert-severity tests stay valid on any run
date. The exception is `jan31Anchor`, a fixed Jan 31, 2024 start date
used to exercise month-end clamping with explicitly passed reference
dates.

Fixtures are API-shaped: they omit `user` because the API derives
ownership from the JWT (and the create schema is `.strict()`). Tests
attach it explicitly when seeding the database, e.g.
`Subscription.create({ ...fixture, user: userAId })`. Summary unit
tests additionally stamp an `_id`, mirroring Mongoose documents,
because `buildSummary` reads `subscription._id`.

### DB-only edge cases (seeding around the API boundary)

Some states cannot be produced through the API — the Zod boundary
rightly rejects them — so tests seed them directly via Mongoose:

- **`expiredTrial`** has `trialEndsAt` in the past. The API rejects it
  (400, asserted in the integration suite), but seeded via
  `Subscription.create` it simulates a trial that expired while
  stored. `GET /api/subscriptions` and `GET /api/summary` then
  lazily convert it: status flips `trial` → `active` and `startDate`
  is reset to `trialEndsAt` (`syncTrialConversions`).
- **`cancelledSub`** carries the Mongoose-only `cancelledAt` field;
  creation via the API rejects it as an unknown key, while seeding
  it via the model exercises cancelled-state handling.

### Integration harness isolation — `server/tests/integration/setup.js`

The harness sets required env vars (`JWT_SECRET`, `MONGODB_URI`,
`NODE_ENV`) before `src/app.js` is imported (config validation runs
at import time), starts one `MongoMemoryServer` and connects Mongoose
in `beforeAll`, wipes all collections (`deleteMany({})`) in
`beforeEach` so every test starts empty, and disconnects + stops the
server in `afterAll`. Each test file runs in its own Vitest worker,
so files never share database state.

One consequence to be aware of: the auth router's rate limit
(10 requests / 15 minutes / IP, effectively 9 — the 10th request is
rejected) applies to `/api/auth/*`. `auth.test.js` budgets its auth
HTTP calls accordingly and exercises the remaining 401 cases
(malformed/wrong-secret/expired tokens) against `GET /api/subscriptions`,
which sits behind the same `authenticate` middleware outside the
limited router. The subscriptions suite seeds users via the model
with precomputed bcrypt hashes and mints tokens with the test secret
instead of spending HTTP register calls.

### Client fixtures — `client/src/__tests__/fixtures/mockData.js`

Client fixtures mirror the backend response contracts: subscription
objects in the server's list shape (schema fields plus computed
`nextBillingDate`, `daysUntilNextBilling`, `monthlyCost`, `yearlyCost`,
with ISO-string dates), `mockSummary`/`mockEmptySummary` for
`GET /api/summary`, `mockUser`/`mockSession` for auth responses, and
an Axios-shaped error for failure paths. Amounts tie out with the
server fixtures (e.g. monthly total 5557, yearly 66684) so both
suites assert the same numbers. Component tests mock the API modules
(`vi.mock('../api/summary.js')`, `vi.mock('../api/subscriptions.js')`)
and the auth context (`vi.mock('../context/AuthContext.jsx')`), so no
network or HTTP server is involved. `client/src/__tests__/setup.js`
registers jest-dom matchers, explicit RTL cleanup, and jsdom stubs
for `ResizeObserver` (Recharts) and `<dialog>` `showModal`/`close`
(`ConfirmationDialog`).

## Bugs Caught & Fixed During Testing

Issues surfaced while building and running the test suites, and how each was resolved. The fix committed as `57c195e` is included for completeness; it predates the automated suites and was found during manual form use.

### Fixed in application code

- **`updateSubscriptionSchema` default injection (server).** The update schema was built by `.partial()`-ing the shared create fields, whose `reminderDaysBefore` carries `.default(3)`. Zod preserves defaults through `.partial()`, so every PATCH body silently gained `reminderDaysBefore: 3` — resetting a custom reminder window (e.g. 7) on any edit — and the "at least one field must be provided" refine could never fire because `{}` parsed to `{ reminderDaysBefore: 3 }`. The schema now uses a dedicated field set without defaults, plus a `superRefine` rejecting a past `trialEndsAt` on update (create already enforced this; update did not). Regression tests: `server/tests/unit/validators.test.js` (update schema) and `server/tests/integration/subscriptions.test.js` (reminder preservation over HTTP).
- **`SubscriptionForm` crash without `serverFieldErrors` (client).** `fieldError()` reads `serverFieldErrors[name]`, but the prop had no default, so rendering the form without it threw `TypeError: Cannot read properties of undefined` on every field. The sole production caller always passes an initialised `{}`, so the live app was unaffected. Fixed with a `serverFieldErrors = {}` default in `client/src/components/SubscriptionForm.jsx`.
- **Form typing and internal server error (`57c195e`).** The auth `FormField` component did not forward its `name` attribute (inputs relied on `id` only), and the subscription status service called `findOneAndUpdate` without `updatePipeline: true`, which returned a 500 when `$set` touched the `cancelledAt` date field. Fixed by adding `name={name ?? id}` in `client/src/components/FormField.jsx` and `{ updatePipeline: true }` in `server/src/services/subscription.service.js`.

### Test-configuration adjustments (no application change)

- **Vitest collection scoping.** The legacy `node:test` suites under `server/test/` were being collected by Vitest and failing ("No test suite found"). `server/vitest.config.js` now defines `unit` and `integration` projects scoped to `tests/**`, leaving the legacy suites to run under `node --test`.
- **Dependencies moved to `devDependencies`.** Test runners (`vitest`, `supertest`, `mongodb-memory-server`, `@testing-library/*`, `jsdom`) were initially installed under `dependencies` in both packages; `npm install --save-dev` moved them to `devDependencies`, where they belong.
- **Client setup: jest-dom entry point.** `client/src/__tests__/setup.js` imports `@testing-library/jest-dom/vitest` rather than `@testing-library/jest-dom`: the plain entry expects a global `expect` (Jest-style) and throws under Vitest without globals.
- **Client setup: explicit RTL cleanup.** RTL's automatic cleanup hooks `afterEach` only when Vitest globals are enabled; with `globals: false` renders accumulated across tests. `setup.js` now calls `cleanup()` explicitly in `afterEach`.
- **Client setup: jsdom stubs.** Added a `ResizeObserver` stub (required by Recharts' `ResponsiveContainer`) and a `<dialog>` `showModal`/`close` polyfill via the `open` attribute (required by `ConfirmationDialog`); jsdom implements neither.
- **Auth rate-limit budget in integration tests.** `express-rate-limit` with `limit: 10` rejects the 10th `/api/auth/*` request (effective budget 9 per IP per 15 minutes). `server/tests/integration/auth.test.js` stays within budget and covers the remaining token-failure cases via `GET /api/subscriptions` (same `authenticate` middleware, un-limited router); `subscriptions.test.js` seeds users via the model instead of HTTP registration.
- **Environment-before-import.** `server/src/config/env.js` throws at import time without `MONGODB_URI` and a ≥32-character `JWT_SECRET`, and `app.js` imports it. The integration harness sets test env values in `setup.js`, which Vitest loads before each test file imports the app.
