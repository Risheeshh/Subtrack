# API reference

All endpoints are prefixed with `/api` and use JSON. The standard success envelope is `{ "success": true, "data": ... }`; the standard error envelope is `{ "success": false, "error": { "message": "...", "details": [] } }`.

## Health

### `GET /api/health`

No authentication or request body is required.

Success (`200`):

```json
{
  "success": true,
  "data": {
    "status": "ok"
  }
}
```

Manual check:

```powershell
curl.exe -i http://localhost:5000/api/health
```

## Authentication

All four endpoints are subject to a limit of 10 requests per 15 minutes. Authentication errors use the standard error envelope.

### `POST /api/auth/register`

Request:

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "SecurePass123"
}
```

Name is trimmed and must be 1-80 characters. Email is normalized to lowercase and must be valid and at most 254 characters. Password must be at least 8 characters and at most 72 UTF-8 bytes.

Success (`201`):

```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "<user-id>",
      "name": "Demo User",
      "email": "demo@example.com",
      "currency": "INR"
    }
  }
}
```

Invalid fields return `400` with field details. Existing email returns `409`.

### `POST /api/auth/google`

Request:

```json
{
  "credential": "<google-id-token>"
}
```

The server verifies the ID token against `GOOGLE_CLIENT_ID` and requires a
verified Google email. A new passwordless account is created when needed; an
existing account with the same verified email is linked. Success (`200`)
returns the same `{ token, user }` session as login. Invalid credentials or an
unverified email return `401`; an unset server client ID returns `503`.

### `POST /api/auth/login`

Request:

```json
{
  "email": "demo@example.com",
  "password": "SecurePass123"
}
```

Success (`200`) returns the same `{ token, user }` data as registration. Invalid input returns `400`; invalid credentials return `401` without disclosing whether the email exists.

### `GET /api/auth/me`

Send `Authorization: Bearer <jwt>`. Success (`200`) returns:

```json
{
  "success": true,
  "data": {
    "id": "<user-id>",
    "name": "Demo User",
    "email": "demo@example.com",
    "currency": "INR"
  }
}
```

Missing, invalid, expired, or orphaned tokens return `401`.

Manual login and profile check:

```powershell
$session = (curl.exe -sS -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" --data-raw '{"email":"demo@example.com","password":"SecurePass123"}' | ConvertFrom-Json).data
curl.exe -i http://localhost:5000/api/auth/me -H "Authorization: Bearer $($session.token)"
```

## Error responses

Unknown routes return `404`:

```json
{
  "success": false,
  "error": {
    "message": "Route not found"
  }
}
```

Malformed JSON returns `400`. Zod and Mongoose validation errors also return `400` and include `details`, an array of `{ "field": "...", "message": "..." }` values. Invalid IDs return `400`, duplicate-key conflicts return `409`, invalid or expired JWTs return `401`, and oversized JSON request bodies return `413`. Unexpected errors return a generic `500` message; stack details are included only in development.

## Subscriptions

Every subscription route requires `Authorization: Bearer <jwt>`. All queries include the authenticated user's ID; an ID owned by a different account is reported as not found.

### `GET /api/subscriptions`

Optional query parameters:

| Parameter | Values |
| --- | --- |
| `status` | `trial`, `active`, `paused`, `cancelled` |
| `category` | Any category listed in the subscription data contract |
| `search` | Case-insensitive name substring, max 80 characters |
| `sort` | `nextBilling` (default), `cost`, `name` |
| `order` | `asc` (default), `desc` |

Returns `200` with `data` as an array. Each item includes persisted fields plus computed `nextBillingDate`, `daysUntilNextBilling`, `monthlyCost`, `yearlyCost`, and `isPaid`. `lastPaidAt` and `paidThrough` record payment history and the covered billing date.

`sort=cost` compares monthly-equivalent cost; `sort=nextBilling` compares the computed renewal dates. Values are calculated from the original `startDate` anchor and are not stored in MongoDB.

Before returning the list, the service converts this user's trials with `trialEndsAt` earlier than now to `active` and sets `startDate` to the prior trial end. This is a lazy, user-scoped update.

```powershell
curl.exe -i "http://localhost:5000/api/subscriptions?status=active&search=Video&sort=name&order=asc" -H "Authorization: Bearer <jwt>"
```

### `POST /api/subscriptions`

Request:

```json
{
  "name": "Video Plan",
  "category": "Entertainment",
  "amount": 299,
  "billingCycle": "monthly",
  "startDate": "2026-01-15"
}
```

`status` defaults to `active`; `reminderDaysBefore` defaults to `3`. Creation returns `201` with the created subscription in `data`. Invalid fields return `400`.

### `GET /api/subscriptions/:id`

Returns `200` with one subscription including the computed `nextBillingDate`, `daysUntilNextBilling`, `monthlyCost`, and `yearlyCost`. Invalid IDs return `400`; missing and foreign-owned subscriptions both return `404`.

### `PATCH /api/subscriptions/:id`

Accepts any non-empty subset of the editable fields from the create request. Lifecycle status is changed only through `PATCH /:id/status`. The merged result is validated before saving; a trial still requires a valid `trialEndsAt`. Returns `200` with the updated subscription.

```json
{
  "amount": 349
}
```

### `PATCH /api/subscriptions/:id/status`

Changes status and cancellation metadata:

```json
{
  "status": "cancelled"
}
```

Allowed statuses are `active`, `paused`, and `cancelled`. Cancelling sets `cancelledAt`; activating clears it. A cancelled subscription must be reactivated before it can be paused. Generic `PATCH /:id` cannot change status. Success (`200`) returns the updated subscription. Invalid status returns `400`; missing/foreign IDs return `404`.

### `POST /api/subscriptions/:id/paid`

Marks the current active billing period as externally paid and advances the
next billing date by one cycle while preserving its original billing anchor.
For a trial, the action subscribes the user, activates the subscription, and
starts billing at `trialEndsAt`. The response includes the updated
`nextBillingDate`, `paidThrough`, `lastPaidAt`, and `isPaid`. Repeating a mark
for an already-paid period returns `409`; paused or cancelled subscriptions
return `400`; missing and foreign-owned subscriptions return `404`.

### `DELETE /api/subscriptions/:id`

Deletes an owned record and returns `200`:

```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

Invalid IDs return `400`; missing and foreign-owned subscriptions return `404`.

## Summary

### `GET /api/summary`

Requires `Authorization: Bearer <jwt>`. Converts this user's expired trials before calculating the response.

Success (`200`):

```json
{
  "success": true,
  "data": {
    "subscriptionCount": 4,
    "monthlyTotal": 152,
    "yearlyTotal": 1824,
    "activeCount": 2,
    "trialCount": 2,
    "pendingAfterTrials": 120,
    "byCategory": [
      {
        "category": "Entertainment",
        "monthly": 100,
        "count": 1
      }
    ],
    "alerts": [
      {
        "subscriptionId": "<subscription-id>",
        "name": "Video Plan",
        "type": "renewal",
        "date": "2026-12-14T00:00:00.000Z",
        "daysLeft": 2,
        "amount": 299,
        "severity": "soon"
      }
    ],
    "recentlyPaid": [
      {
        "subscriptionId": "<subscription-id>",
        "name": "Video Plan",
        "amount": 299,
        "billingCycle": "monthly",
        "paidAt": "2026-12-13T00:00:00.000Z"
      }
    ]
  }
}
```

`subscriptionCount` includes every subscription status for the authenticated user. Only active subscriptions contribute to current totals and `byCategory`. Trials are excluded from current spend and included in `pendingAfterTrials` as a monthly equivalent. Paused and cancelled subscriptions are excluded. Alerts include active renewal dates and trial end dates within their reminder window; paid billing dates are advanced before alert calculation. They are sorted by `daysLeft`. Severity is `urgent` for 0-1 days and `soon` for more than 1 day. `recentlyPaid` includes all of the caller's subscriptions marked paid during the last 30 days, newest first.

Manual check:

```powershell
curl.exe -i http://localhost:5000/api/summary -H "Authorization: Bearer <jwt>"
```

## Subscription data contract

The subscription API validates names (1-80 characters), category and billing-cycle enums, finite non-negative amounts, dates, optional URL/payment method/notes limits, and integer reminder lead times from 0 to 30. A `trial` status requires a `trialEndsAt` later than both `startDate` and today. Creation and patch endpoints validate their input against these constraints.

Categories: `Entertainment`, `Music`, `Productivity`, `Cloud/Dev Tools`, `Fitness`, `Education`, `News`, `Shopping`, `Utilities`, `Other`.

Billing cycles: `weekly`, `monthly`, `quarterly`, `yearly`.

Statuses: `trial`, `active`, `paused`, `cancelled`.
