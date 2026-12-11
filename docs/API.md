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

All three endpoints are subject to a limit of 10 requests per 15 minutes. Authentication errors use the standard error envelope.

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

## Subscription data contract

The subscription API validates names (1-80 characters), category and billing-cycle enums, finite non-negative amounts, dates, optional URL/payment method/notes limits, and integer reminder lead times from 0 to 30. A `trial` status requires a `trialEndsAt` later than both `startDate` and today. Creation and patch endpoints validate their input against these constraints.

Categories: `Entertainment`, `Music`, `Productivity`, `Cloud/Dev Tools`, `Fitness`, `Education`, `News`, `Shopping`, `Utilities`, `Other`.

Billing cycles: `weekly`, `monthly`, `quarterly`, `yearly`.

Statuses: `trial`, `active`, `paused`, `cancelled`.
