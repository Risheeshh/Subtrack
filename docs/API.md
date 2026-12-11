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

Additional endpoint documentation will be added alongside each API feature.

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
