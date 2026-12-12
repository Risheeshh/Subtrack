# Known limitations

- **Manual tracking only:** SubTrack does not connect to merchants, banks, app stores, or payment providers. Subscription details and lifecycle changes are entered by the user. Marking a subscription cancelled in SubTrack does not cancel it with the provider.
- **In-app reminders only:** Upcoming renewal and trial-ending alerts appear in the dashboard when they fall within the saved reminder window. There are no scheduled background jobs, email notifications, or push notifications.
- **Lazy trial conversion:** Expired trials are converted when that user's subscription list or summary is read. An account that is not opened will not be updated until its next read; there is no scheduler.
- **Single display currency:** Each account has one currency setting. SubTrack formats amounts in that currency but does not convert amounts entered in other currencies or account for exchange-rate changes, taxes, or provider fees.
- **Stateless JWT auth:** Access tokens are stateless bearer JWTs with no server-side blocklist or revocation list. A token remains valid until it expires (`JWT_EXPIRES_IN`), even after the user signs out in the client (sign-out only discards the local copy). There is no refresh-token rotation or per-user token versioning, so a leaked token cannot be invalidated before expiry.
- **Unpaginated lists:** The subscription API returns all matching records for the authenticated user. Large accounts may need server-side pagination.
- **Local token storage:** The browser stores bearer tokens in `localStorage` so sessions survive refreshes. JavaScript can access these tokens, making them exposed to a successful cross-site scripting attack.
- **No PUT endpoint:** Subscription updates are `PATCH`-only (partial updates). There is intentionally no `PUT /api/subscriptions/:id` route; `PUT` requests return 404.
- **Auth rate limit scope:** All `/api/auth/*` endpoints share one limit of 10 requests per 15 minutes per IP (profile reads included), which is tight for automated end-to-end flows against a single IP.
- **Dashboard empty state:** A user with zero subscriptions sees ₹0.00-style zero totals and placeholder text on the dashboard rather than a dedicated call-to-action; the guided empty state exists on the Subscriptions page only. Alert severity badges also use display labels ("Soon" for urgent, "Upcoming" for soon) rather than the severity names themselves.
- **Database integration coverage:** Automated integration tests run against an in-memory MongoDB (`mongodb-memory-server`) with seeded fixtures. They do not exercise migrations, production Atlas behaviour, or multi-instance deployment. Run the application against a local MongoDB or Atlas database for deployment verification.
- **MongoDB required at startup:** The API waits for a successful MongoDB connection before listening. The health endpoint does not make the server independent of the database.

The local seed script does not overwrite existing user credentials or subscription data and refuses to run when `NODE_ENV` is set to `production`.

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
