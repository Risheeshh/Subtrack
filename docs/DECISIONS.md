# Decisions

## Authentication and credential storage

- **Decision:** Hash passwords with bcryptjs at cost 12 and sign stateless JWT access tokens using the environment-configured secret and expiry.
- **Alternatives:** Store plaintext or reversibly encrypted passwords; keep server-side session records; use a different password-hashing package.
- **Reason:** Bcrypt is explicitly required, its cost exceeds the minimum policy, and signed tokens avoid adding a session store to the initial API. Credentials are compared through bcrypt and password hashes are excluded from normal queries and response objects.

## Client token persistence

- **Decision:** Persist the JWT access token in `localStorage` and restore the user through `GET /api/auth/me` on application load.
- **Alternatives:** Keep the token only in memory; use an HttpOnly cookie and server-side session or refresh-token flow.
- **Reason:** Local storage keeps this assessment app's session across page refreshes and works with its bearer-token API without adding cookie/CSRF or refresh infrastructure. The trade-off is that JavaScript can read the token, so an XSS vulnerability could expose it; the token also cannot be revoked until expiry.

## Trial date validation

- **Decision:** A trial end date must be strictly later than both the subscription start date and the current start of day.
- **Alternatives:** Permit already-ended trial dates and convert them immediately; validate against only the start date.
- **Reason:** Rejecting past dates prevents newly-created trials from starting in an ambiguous expired state. Comparing both dates keeps future-start subscriptions valid while ensuring a trial cannot already have ended.

## Subscription ownership and search

- **Decision:** Include the authenticated user ID directly in every subscription query and escape name-search terms before using them in a regular expression.
- **Alternatives:** Fetch by subscription ID and check ownership afterward; accept regex syntax from callers.
- **Reason:** A combined owner-and-ID filter avoids exposing whether a foreign record exists, while escaping search text makes it a literal substring search rather than a caller-controlled pattern.

## Subscription lifecycle transitions

- **Decision:** Change lifecycle status through a dedicated endpoint; set `cancelledAt` on cancellation and clear it on activation.
- **Alternatives:** Permit arbitrary status edits in the general update endpoint; preserve historical cancellation timestamps after reactivation.
- **Reason:** A dedicated transition path keeps timestamp side effects consistent, and clearing the timestamp avoids representing an active subscription as currently cancelled.

## Computed billing values

- **Decision:** Calculate monthly/yearly equivalents and next billing dates when responding; do not persist derived values.
- **Alternatives:** Store `monthlyCost`, `yearlyCost`, or the next due date and update them whenever subscription data changes.
- **Reason:** These values are deterministic from amount, billing cycle, start-date anchor, and the current date. Computing them avoids stale renewal values and preserves month-end anchors without migration or synchronization logic.

## Renewal date anchoring

- **Decision:** Calculate each renewal as the original `startDate` plus an integer number of billing cycles, normalized to start-of-day.
- **Alternatives:** Advance the previously calculated due date or add a fixed number of milliseconds.
- **Reason:** Advancing from Feb 28 would move a Jan 31 monthly subscription to Mar 28; calculating Mar directly from Jan 31 preserves the intended anchor. Calendar additions also account for leap years and daylight-saving transitions.

## Trial conversion timing

- **Decision:** Convert expired trials lazily in one per-user `updateMany` at the start of list and summary reads.
- **Alternatives:** Run a scheduled background job; convert each trial separately when encountered.
- **Reason:** Lazy conversion keeps state current when it is read without a scheduler or one-write-per-record loop. Filtering by user and `status=trial` makes the update idempotent, and the update pipeline sets the first paid billing anchor to `trialEndsAt`.

## Demo seed data dates

- **Decision:** Calculate demo subscription dates from the seed run date, and anchor the month-end example to the most recent past January 31.
- **Alternatives:** Use fixed dates for the alert examples or a fixed historical date for the Jan-31 anchor.
- **Reason:** Relative dates keep the two trial-ending and three renewal alert examples useful in screenshots on any run day. Monthly renewal anchors are chosen so their next cycle lands exactly on the target date, including month-end days. Choosing the most recent Jan-31 anchor preserves that edge case while keeping all seed dates run-relative.
