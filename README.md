# MarketLens

**Competitor & market research intelligence for BASIXERA TECH.**

MarketLens is an internal research workspace that turns scattered competitor information into a structured, queryable market map. This repository contains all six phases: the platform foundation, competitor profiles and comparison, website extraction, the research workspace, market intelligence and reports/export.

![Stack](https://img.shields.io/badge/stack-React%20%2B%20TypeScript%20%2B%20Express%20%2B%20PostgreSQL-4fe3c1)
![Phase](https://img.shields.io/badge/phase-06%20%C2%B7%20reports%20%26%20export-4fe3c1)

---

## What Phase 2 delivers

- **Dashboard** — live, database-derived totals, competitor density by industry (Recharts), service coverage, and the most recently added profiles. No hardcoded statistics.
- **Competitor profiles** — create, read, update, delete, search, filter, sort, and paginate. Search spans company, industry, service, and technology.
- **Service comparison** — a searchable multi-select builds a shareable comparison from saved profiles, with a side-by-side details table and service/technology matrices that mark shared versus unique capabilities and explicitly flag “not offered” cells.
- **Normalised catalogs** — industries, services and technologies are first-class records, so filters, comparison and future trend analysis reuse the same data.
- **Premium dark UI** — responsive shell, collapsible mobile navigation, tables that become cards on small screens, sticky comparison columns, toasts, skeleton and empty states, accessible dialogs with focus trapping.
- **Validated, structured API** — Zod request validation, consistent error envelopes with request IDs, duplicate detection, rate limiting, Helmet and CORS allow-listing.
- **Integration tests** — 36 API tests running against an isolated PostgreSQL test database.

Later-phase modules (website metadata extraction, research workspace, trends, opportunity register, reports, PDF/CSV export) are intentionally **not implemented** and are marked “Soon” in the navigation.

---

## Tech stack

| Layer    | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, Recharts 3, Lucide React, React Router 7, Zod |
| Backend  | Node.js, Express 5, TypeScript, Zod, Helmet, CORS, express-rate-limit                       |
| Data     | PostgreSQL 17, Prisma 7 with the `@prisma/adapter-pg` driver adapter                        |
| Tooling  | npm workspaces, Vitest + Supertest, Docker Compose, Prettier, EditorConfig                  |

---

## Architecture

```
MarketLens/
├── client/                 React single-page application
│   ├── public/             Static assets (favicon)
│   └── src/
│       ├── components/     UI primitives, layout shell, dashboard chart
│       ├── hooks/          Fetching, debounce, document title
│       ├── lib/            Typed API client, shared types, validation mirror
│       └── pages/          Dashboard, list, detail, form, comparison, not-found
├── server/                 Express REST API
│   ├── prisma/             Schema, migration, demo seed
│   ├── src/
│   │   ├── modules/        competitors, comparison, meta, stats, health
│   │   ├── middleware/     Request ID, error handler
│   │   ├── lib/            Prisma client, normalisation, errors, helpers
│   │   └── generated/      Prisma Client (generated, git-ignored)
│   └── tests/              Vitest integration suite + isolated test DB setup
├── docker/                 Test database bootstrap SQL
├── docker-compose.yml      PostgreSQL 17 (dev + test databases)
└── package.json            Workspace scripts
```

The client talks to `/api`, which Vite proxies to `http://localhost:4000` in development. The API is stateless and reads/writes PostgreSQL through Prisma.

### Data model

```
Industry 1 ──── * Competitor * ──── * Service
                        │
                        └──── * Technology
```

- `Competitor` holds the core profile: name, website, location, description and industry.
- `CompetitorService` and `CompetitorTechnology` are explicit join tables, ready for per-relationship notes and comparison features.
- Every catalog row has a `nameKey` (lower-cased, whitespace-collapsed) with a unique index, giving case-insensitive uniqueness without a PostgreSQL extension.
- Websites are canonicalised on the server: scheme added when missing, host lower-cased, credentials/hash/query removed, `http` upgraded to `https`, and trailing slashes stripped. Duplicate sites are rejected at the database level.
- Deleting a competitor removes its service and technology joins, then prunes catalog rows that no competitor references. Updates that replace tags or move a competitor to another industry prune the same way, so filters and counts never show stale entries.

---

## Getting started

### Prerequisites

- Node.js **20.19+** (developed on Node 26)
- npm 10+
- Docker Engine with Compose v2

Ensure ports `5432`, `4000` and `5173` are free.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the environment

```bash
cp server/.env.example server/.env
```

Defaults:

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL="postgresql://marketlens:marketlens_dev@localhost:5432/marketlens?schema=public"
CLIENT_ORIGIN="http://localhost:5173"
```

`server/.env` is git-ignored. Never commit real credentials. The values above are local development defaults only.

### 3. Start the database, migrate and seed

```bash
npm run setup
```

This starts `marketlens-db` (PostgreSQL 17), waits for readiness, applies the committed migration, generates the Prisma client, and loads the fictional 14-competitor demo dataset.

### 4. Run the application

```bash
npm run dev
```

| Service | URL                              |
| ------- | -------------------------------- |
| Web app | http://localhost:5173            |
| API     | http://localhost:4000/api        |
| Health  | http://localhost:4000/api/health |

`npm run dev` runs the API and Vite together with `concurrently`. The API is also available directly via `npm run dev:server`.

---

## Available scripts

Run from the repository root unless noted.

| Script                      | Purpose                                                                |
| --------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`               | Start API + web app in watch mode                                      |
| `npm run build`             | Type-check and build the server and client                             |
| `npm start`                 | Run the compiled API (`server/dist`)                                   |
| `npm test`                  | Run the integration test suite                                         |
| `npm run test:watch`        | Run tests in watch mode                                                |
| `npm run typecheck`         | Type-check the server (client: `npm run typecheck --workspace client`) |
| `npm run db:up` / `db:down` | Start/stop the PostgreSQL container                                    |
| `npm run db:migrate`        | Create and apply a migration in development                            |
| `npm run db:deploy`         | Apply committed migrations                                             |
| `npm run db:generate`       | Regenerate the Prisma client                                           |
| `npm run db:seed`           | Re-run the demo seed                                                   |
| `npm run db:studio`         | Open Prisma Studio                                                     |
| `npm run setup`             | Database + migrations + client + seed                                  |
| `npm run format`            | Format the repository with Prettier                                    |

---

## API reference

All routes are prefixed with `/api`. JSON in, JSON out.

### Conventions

- List responses: `{ "data": [...], "meta": { ... } }`
- Single-resource responses: `{ "data": { ... } }`
- Deletes return `204 No Content`.
- Validation failures return `422` with field-level `details`.
- Every response carries an `X-Request-Id`; errors echo it as `error.requestId`.

### Endpoints

| Method   | Path                   | Description                                                       |
| -------- | ---------------------- | ----------------------------------------------------------------- |
| `GET`    | `/api`                 | Service name, version and endpoint index                          |
| `GET`    | `/api/health`          | Liveness and database connectivity                                |
| `GET`    | `/api/competitors`     | Search, filter, sort and paginate profiles                        |
| `POST`   | `/api/competitors`     | Create a profile (`201`)                                          |
| `GET`    | `/api/competitors/:id` | Fetch a profile                                                   |
| `PATCH`  | `/api/competitors/:id` | Partially update a profile                                        |
| `DELETE` | `/api/competitors/:id` | Delete a profile (`204`)                                          |
| `GET`    | `/api/comparison`      | Compare saved competitors by services and technologies            |
| `GET`    | `/api/meta`            | Industry, service and technology catalogs with counts             |
| `GET`    | `/api/stats`           | Dashboard totals, industry density, top services, recent profiles |
| `GET/POST` | `/api/market-trends`  | List or create market trends                                     |
| `GET/PATCH/DELETE` | `/api/market-trends/:id` | Trend detail, update and delete                          |
| `GET/POST` | `/api/trend-observations` | Historical trend observations                                 |
| `GET`    | `/api/category-intelligence/*` | Industries, distribution, services, technologies, gaps, summaries |
| `GET/POST` | `/api/opportunities`  | Opportunity register list and create                             |
| `GET/PATCH/DELETE` | `/api/opportunities/:id` | Opportunity detail, update and delete                        |
| `POST`   | `/api/opportunities/scoring/:id/score` | Deterministic opportunity scoring                 |
| `GET`    | `/api/opportunities/scoring/:id/history` | Preserved score history                          |
| `GET`    | `/api/market-intelligence/*` | Dashboard stats, distributions, activity and top opportunities |
| `GET/POST` | `/api/research/notes` | Research workspace notes                                         |
| `GET/POST` | `/api/reports`        | List generated reports or generate a PDF/CSV report              |
| `GET`    | `/api/reports/:id/download` | Download a generated report                                 |
| `DELETE` | `/api/reports/:id`     | Delete a generated report                                        |

#### `GET /api/competitors` query parameters

| Parameter    | Type                                 | Notes                                    |
| ------------ | ------------------------------------ | ---------------------------------------- |
| `search`     | string (≤120)                        | Company, industry, service or technology |
| `industry`   | string (≤80)                         | Exact industry name (case-insensitive)   |
| `service`    | string (≤80)                         | Exact service name (case-insensitive)    |
| `technology` | string (≤80)                         | Exact technology name (case-insensitive) |
| `sort`       | `name` \| `createdAt` \| `updatedAt` | Default `createdAt`                      |
| `order`      | `asc` \| `desc`                      | Default `desc`                           |
| `page`       | integer ≥1                           | Default `1`                              |
| `limit`      | integer 1–50                         | Default `10`                             |

`meta` contains `total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPreviousPage`.

#### Create/update payload

```json
{
  "name": "Northbeam Analytics",
  "website": "northbeam.example",
  "industry": "Product Analytics",
  "location": "London, United Kingdom",
  "description": "Product analytics platform for cross-functional growth teams.",
  "services": ["Market Intelligence", "Real-time Dashboards"],
  "technologies": ["PostgreSQL", "React"]
}
```

`PATCH` accepts any subset of the fields but rejects an empty object. Unknown fields are rejected.

#### `GET /api/comparison` query parameters

| Parameter | Type   | Notes                                                       |
| --------- | ------ | ----------------------------------------------------------- |
| `ids`     | string | Comma-separated or repeated competitor IDs; 1–20 unique IDs |

The endpoint loads the selected competitors from PostgreSQL and returns them in request order along with derived comparison data:

```json
{
  "data": {
    "competitors": [{ "id": "...", "name": "PaperTrail", "services": [], "technologies": [] }],
    "services": [
      {
        "id": "...",
        "name": "Real-time Dashboards",
        "competitorIds": ["..."],
        "shared": true,
        "uniqueTo": null
      }
    ],
    "technologies": [],
    "industries": [],
    "summary": {
      "competitorCount": 2,
      "sharedServiceCount": 2,
      "uniqueServiceCount": 4,
      "sharedTechnologyCount": 2,
      "uniqueTechnologyCount": 4,
      "commonIndustries": []
    }
  }
}
```

- `shared` is `true` when more than one selected competitor offers the item.
- `uniqueTo` holds the owning competitor ID when exactly one selected competitor offers it, otherwise `null`.
- Repeated IDs are de-duplicated. An empty or missing selection returns `422`.
- Unknown competitor IDs return `404` with `COMPETITORS_NOT_FOUND` and one detail per missing ID.

The comparison page keeps the selected IDs in the URL (`/compare?ids=...`), so a comparison can be bookmarked or shared.

### Error format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid data",
    "details": [
      { "path": "website", "message": "Enter a valid public URL, e.g. https://acme.com" }
    ],
    "requestId": "0f9c2b1e-..."
  }
}
```

| Status | Codes                                |
| ------ | ------------------------------------ |
| `400`  | `BAD_REQUEST`, `INVALID_QUERY`       |
| `403`  | `CORS_NOT_ALLOWED`                   |
| `404`  | `NOT_FOUND`, `COMPETITORS_NOT_FOUND` |
| `409`  | `CONFLICT` (duplicate name/website)  |
| `413`  | `PAYLOAD_TOO_LARGE`                  |
| `422`  | `VALIDATION_ERROR`                   |
| `429`  | `RATE_LIMITED`                       |
| `500`  | `INTERNAL_ERROR`, `DATABASE_ERROR`   |
| `503`  | `DATABASE_UNAVAILABLE`               |

The API allows 240 requests per minute per client in non-test environments.

---

## Testing

```bash
npm test
```

The suite uses Vitest + Supertest and an **isolated** database:

- `tests/global-setup.ts` creates `marketlens_test` if it does not exist and syncs the Prisma schema with `prisma db push`.
- `vitest.config.ts` derives the test URL from `DATABASE_URL`, or uses `TEST_DATABASE_URL` when provided.
- A hard guard refuses to run if the target database name does not end in `_test`.
- Test tables are truncated between tests; the development database is never touched.

Override the target with:

```bash
TEST_DATABASE_URL="postgresql://marketlens:marketlens_dev@localhost:5432/marketlens_test?schema=public" npm test
```

Current coverage: **161 integration tests** across 11 suites. Phase 1/2 cover health, CRUD, validation, search/filter, pagination, duplicate handling and comparison matrices. Phase 3 covers metadata extraction, invalid URLs, fetch failures, timeouts and SSRF guards. Phase 4 covers research notes, evidence, verification/confidence, activity history and secure attachments. Phase 5 covers trend CRUD and history, trend observations, category intelligence, opportunity CRUD, scoring boundaries and the market dashboard. Phase 6 covers PDF generation, CSV (BOM/escaping), report history, downloads, deletion and invalid export requests.

---

## Validation and normalisation

The server is the source of truth; the client mirrors the same rules for fast feedback.

| Field                   | Rules                                                      |
| ----------------------- | ---------------------------------------------------------- |
| Name                    | 2–120 characters, case-insensitive unique                  |
| Website                 | Valid public `http(s)` URL, canonicalised, unique          |
| Industry                | 2–80 characters; created on demand, case-insensitive reuse |
| Location                | 2–120 characters                                           |
| Description             | 10–3000 characters                                         |
| Services / technologies | Up to 30 each, trimmed, case-insensitively de-duplicated   |

---

## Design system

- Dark canvas with layered surfaces (`canvas`, `surface`, `raised`) and a mint accent (`brand-400`, `#4fe3c1`).
- Inter for UI text, Space Grotesk for display headings.
- Tailwind CSS 4 theme tokens in `client/src/index.css`; `cn()` combines `clsx` with `tailwind-merge` so responsive overrides resolve predictably.
- Responsive breakpoints: tables become cards below `md`; navigation becomes a drawer below `lg`. Comparison tables scroll horizontally with a sticky label column on narrow screens.
- Motion is limited to purposeful fades, hover transitions and chart entrance animations.

---

## Security and operational notes

- No credentials are committed; `.env*` files are git-ignored except `.env.example`.
- Helmet sets secure headers; CORS is restricted to `CLIENT_ORIGIN`.
- JSON bodies are limited to 100 kB.
- Prisma parameterises all queries; input is validated and normalised before it reaches the database.
- Request IDs are attached to every request and surfaced in logs and error responses.
- **No deployment configuration is included.** MarketLens runs locally only.

---

## Roadmap

| Phase             | Scope                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| **01 — Complete** | Foundation, schema, dashboard, competitor profiles, search/filter, tests |
| **02 — Complete** | Service comparison, shared/unique matrices, comparison API and tests     |
| **03 — Complete** | Website metadata extraction and assisted profile creation                |
| **04 — Complete** | Research workspace, evidence notes, attachments and activity history      |
| **05 — Complete** | Market trends, category intelligence, opportunity register and scoring   |
| **06 — Complete** | Reports, PDF/CSV export, report history and downloads                     |

---

## Troubleshooting

| Symptom                       | Fix                                                              |
| ----------------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL is required`    | Copy `server/.env.example` to `server/.env`                      |
| API exits on start            | Ensure PostgreSQL is running: `npm run db:up`                    |
| `Can't reach database server` | Wait for the container, then `npm run db:deploy`                 |
| Port already in use           | Stop the conflicting process on `5432`, `4000` or `5173`         |
| Prisma client missing         | `npm run db:generate`                                            |
| Duplicate competitor error    | Names and websites are unique; edit the existing profile instead |
| Empty dashboard               | Run `npm run db:seed`, or create a competitor from the UI        |

---

© 2026 BASIXERA TECH. MarketLens is an internal research workspace.
