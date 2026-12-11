# SubTrack

SubTrack helps people track recurring subscriptions and free trials, see their true monthly and yearly costs, and spot upcoming renewals before they are charged. It is a full-stack MERN application with individually scoped accounts.

## Features

- Account registration, login, and private user sessions.
- Subscription and free-trial management.
- Monthly and yearly spending summaries, category breakdowns, and upcoming alerts.
- Responsive dashboard and subscription-management interface.

## Tech stack

- **MongoDB and Mongoose** store users and subscriptions with schema-level constraints.
- **Express 4 and Node.js** provide a layered JSON API.
- **React 18 and Vite** power the client-side application and development server.
- **Tailwind CSS** provides responsive utility-first styling.
- **Zod** validates server configuration and request input.
- **ESLint and Prettier** enforce code quality and consistent formatting.

## Architecture

```text
React pages -> hooks -> API modules -> Express routes -> controllers
                                                    -> services -> Mongoose -> MongoDB
```

The server separates HTTP handling, business rules, persistence, and validation. The client separates page composition, reusable UI, session state, and API access.

```text
server/src/{config,constants,models,routes,controllers,services,middleware,validators,utils}
client/src/{api,components,context,hooks,pages,utils}
docs/{ARCHITECTURE,API,DECISIONS,KNOWN_LIMITATIONS}.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for request lifecycle details.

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

Set `MONGODB_URI` and `JWT_SECRET` in `server/.env`. Start MongoDB, then run the server and client in separate terminals:

```powershell
cd server
npm run dev
```

```powershell
cd client
npm run dev
```

The API listens on port `5000` after it connects to MongoDB. Vite prints the client URL (normally `http://localhost:5173`).

## Environment variables

| Variable | Package | Purpose |
| --- | --- | --- |
| `PORT` | Server | HTTP listening port |
| `MONGODB_URI` | Server | MongoDB connection string |
| `JWT_SECRET` | Server | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | Server | Access token lifetime |
| `CLIENT_ORIGIN` | Server | Allowed browser origin for CORS |
| `NODE_ENV` | Server | Runtime environment |
| `VITE_API_URL` | Client | API base URL |

Never commit `.env` files or real credentials. Only example environment files belong in version control.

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

## Data model

The user and subscription schemas will be documented here as they are introduced.

## API reference

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Billing logic

Subscription costs are intended to be normalized to monthly and yearly equivalents. Renewal dates will be calculated from the original billing anchor to avoid month-end drift; formulas and trial-conversion behavior will be documented as implemented.

## Error handling and validation

The API configures a 1 MB JSON body limit and validates startup configuration with Zod. Request-level validation and centralized error responses will be covered as those layers are implemented. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request lifecycle.

## Security

The API currently uses Helmet security headers and a single configured CORS origin. Authenticated, user-scoped data access, password hashing, JWT handling, and auth rate limiting will be described as implemented.

## Development workflow

Each package has `lint`, `format`, and development/build scripts. Commits use concise Conventional Commit subjects. Run the package linter and relevant build or runtime checks before committing changes.

## Development tooling

The project is built and checked with Node.js, npm, Git, Vite, ESLint, and Prettier. The Code0 VS Code extension was not used during this implementation.

## Testing

Planned.

## Known limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for current limitations.

## Future improvements

- Automated unit and API tests.
- Optional email reminders and CSV export.
