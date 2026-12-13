# Architecture

## Layers

- **Configuration (`server/src/config`)** validates environment values and connects to MongoDB.
- **Routes (`server/src/routes`)** map API paths to request handlers.
- **Controllers** parse HTTP input and format responses without owning business rules.
- **Services** implement business rules and coordinate model operations.
- **Models (`server/src/models`)** define MongoDB document shape, indexes, and persistence constraints.
- **Middleware (`server/src/middleware`)** handles cross-cutting request concerns such as authentication, validation, and errors.
- **Client pages and components** render UI; hooks manage data loading; API modules centralize HTTP calls.

On the client, `client/src/App.jsx` owns route declarations and `AppLayout` provides the shared navigation shell. Page components call hooks, which call a focused API module. Those modules use the shared Axios instance and unwrap the server's `data` envelope. Formatting and shared enums live in `client/src/utils`.

The subscriptions page uses `useSubscriptions` to load API data and select loading, error, empty, or populated states. Its debounced name search, category/status filters, and sort controls map to the server list query. The hook ignores stale requests after filter changes. `SubscriptionCard` formats computed billing properties returned by the server; cards do not recalculate business rules.

`DashboardPage` loads the per-user spending summary through `useSummary`, and presents summary stats, upcoming alerts, and a responsive category chart. The dashboard route is lazy-loaded so Recharts is not included in the initial client bundle.

`SubscriptionFormPage` loads an existing subscription only for edit routes, then passes data and server errors into `SubscriptionForm`. The form performs client-side constraint checks and submits either a create or partial-update request; lifecycle status remains on its dedicated action route.

`SubscriptionCard` exposes lifecycle-valid actions. `SubscriptionsPage` confirms cancellation and deletion, applies successful API mutations to the loaded list, and reports outcomes with accessible toasts; cancellation metadata and transition rules remain server-owned.

## Startup and request lifecycle

`server/src/server.js` imports the configured Express app, connects to MongoDB through `server/src/config/db.js`, and only then calls `listen`. `server/src/app.js` builds the Express middleware and route stack but does not open a socket, so it can be imported for testing.

The health request lifecycle is:

```text
GET /api/health
  -> Helmet, CORS, Morgan, JSON parser
  -> health router
  -> { success: true, data: { status: "ok" } }
```

For resource routes, the request lifecycle is:

```text
HTTP request -> route -> validation/auth middleware -> controller
  -> service -> Mongoose model -> controller -> JSON response
```

Services keep business decisions out of HTTP handlers. Controllers translate between HTTP and service APIs. Mongoose models remain the persistence boundary.

Subscription routes authenticate first, validate the route/query/body with Zod, and use only `req.user.id` as the owner filter. Reads, updates, and deletes include both the requested subscription ID and that owner ID in the database query, so foreign and missing resources share the same 404 response.

The summary route authenticates the request and passes `req.user.id` to `getSummary`. That service performs the per-user lazy trial conversion, loads only the same user's subscriptions, then delegates totals and alert construction to the pure `buildSummary` function.

## Configuration and infrastructure

`server/src/config/env.js` loads dotenv and validates `NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`, and the optional `GOOGLE_CLIENT_ID` with Zod. Invalid configuration throws before the HTTP listener is opened. `server/src/config/db.js` owns the Mongoose connection.

`client/src/api/client.js` reads `VITE_API_URL`, attaches the saved bearer token to requests, and on a 401 removes that token and redirects the browser to `/login`. `client/src/api/auth.js`, `subscriptions.js`, and `summary.js` keep resource endpoint calls separate from page components.

`client/src/context/AuthContext.jsx` restores the saved session with `/auth/me`, owns login/register/Google sign-in/logout state, and exposes retryable restore errors. Google Identity Services returns an ID token to the client; the server verifies its signature, audience, and verified email before issuing the same JWT session as password auth. `ProtectedRoute` holds private views behind session restoration and redirects guests to `/login`. The access token is stored in browser `localStorage`, which persists across refreshes but is available to JavaScript.

`LoginPage` and `RegisterPage` use shared `FormField` controls and `authForm` validation/error helpers. Their submit actions call the auth context, which persists successful sessions and routes authenticated users into the protected application.

The app applies Helmet, CORS restricted to `CLIENT_ORIGIN`, Morgan request logging, and a 1 MB JSON body parser. `GET /api/health` is mounted at `/api/health`; it verifies that the HTTP app responds, while startup itself requires a successful MongoDB connection.

## Error handling

The standard response envelope is:

```json
{ "success": true, "data": {} }
```

and errors use:

```json
{ "success": false, "error": { "message": "..." } }
```

`server/src/utils/asyncHandler.js` forwards rejected async route handlers to Express. `server/src/utils/AppError.js` carries an expected message and status code. `server/src/middleware/notFound.js` creates a JSON 404 through the same error flow. `server/src/middleware/errorHandler.js` maps Zod issues and Mongoose validation failures to 400 with field details, cast errors to 400, duplicate-key errors to 409, JWT errors to 401, invalid JSON to 400, and oversized JSON bodies to 413. Other exceptions return a generic 500; their stack is exposed only in development and logged to stderr. If headers have already been sent, the handler delegates the error to Express instead of writing a second response.
