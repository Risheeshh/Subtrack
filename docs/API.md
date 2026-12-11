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
