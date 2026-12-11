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

cd ..\client
npm install
```

Copy each package's `.env.example` to `.env` and set values for your environment. Start the server and client in separate terminals:

```powershell
cd server
npm run dev
```

```powershell
cd client
npm run dev
```

The API listens on port `5000` and the Vite development server prints its local URL. See each package's README sections below as setup requirements are implemented.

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

Feature-specific behavior, implementation, API examples, validation, and manual verification steps will be documented here with each completed feature.

## Data model

See the completed data model documentation below as the server models are introduced.

## API reference

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Billing logic

Subscription costs are normalized to monthly and yearly equivalents. Renewal dates are calculated from the original billing anchor to avoid month-end drift; full formulas and trial-conversion behavior will be documented as implemented.

## Error handling and validation

The API uses request validation and a centralized error response envelope. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request lifecycle and error mapping.

## Security

The server will use authenticated, user-scoped access to subscription data, password hashing, JWTs, CORS restrictions, security headers, and rate limiting on authentication routes.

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
