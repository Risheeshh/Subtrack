# Decisions

## Authentication and credential storage

- **Decision:** Hash passwords with bcryptjs at cost 12 and sign stateless JWT access tokens using the environment-configured secret and expiry.
- **Alternatives:** Store plaintext or reversibly encrypted passwords; keep server-side session records; use a different password-hashing package.
- **Reason:** Bcrypt is explicitly required, its cost exceeds the minimum policy, and signed tokens avoid adding a session store to the initial API. Credentials are compared through bcrypt and password hashes are excluded from normal queries and response objects.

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
