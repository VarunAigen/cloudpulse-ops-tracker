# CloudPulse

A MERN (`MongoDB`, `Express.js`, `React.js`, `Node.js`) tracker for managing cloud services, release deployments, and incident triage timelines.

## Why This Exists

Small engineering teams often track service ownership in one doc, deployment tags in CI logs, and active outages in chat threads. CloudPulse connects those three records in one authenticated workspace:

- **Service Inventory (`/services`, `/services/:id`)**: Track services per environment (`production`, `staging`, `development`), owner team, SLA uptime target, repo URL, health status, and open incident count. Clicking a service opens its metadata, health toggle, recent deployments, and linked incidents.
- **Deployments (`/deployments`)**: Log release versions, commit SHAs, and outcomes (`success`, `failed`, `rolled_back`), mark releases as rolled back, or file an incident pre-filled from a failed deployment.
- **Incident Triage (`/incidents`, `/incidents/:id`)**: Filter and paginate incidents by status, severity, service, or search text. Each incident has a dedicated detail view with state transitions (`open` -> `investigating` -> `mitigated` -> `resolved`), automatic `resolvedAt` tracking for MTTR, and an investigation timeline.
- **Overview (`/`)**: Aggregates service health distribution, active/critical incidents, MTTR, and recent deployments.

## Tech Stack

- **Backend**: Node.js 22, Express 5, Mongoose 9, Zod 4, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `morgan`
- **Database**: MongoDB (local MongoDB Server or MongoDB Atlas) + `mongodb-memory-server` for isolated tests
- **Frontend**: React 19, Vite 6, React Router 7, `lucide-react`, custom CSS
- **Testing & Linting**: Vitest, Supertest, React Testing Library, ESLint

## Architecture

- `server/src/app.js` configures middleware and mounts `/api/health`, `/api/auth`, `/api/services`, `/api/incidents`, `/api/deployments`, and `/api/dashboard` without binding a port so Supertest can import `app` directly.
- Every service, incident, and deployment query is scoped by `userId` from the verified JWT (`requireAuth` middleware), and cross-entity references (`serviceId` on incidents/deployments) verify ownership before write.
- Deleting a service cascades cleanup of its linked incidents and deployments.
- Request payloads and Mongo `ObjectId` route parameters are validated via shared Zod and Mongoose ID middleware before reaching controllers.

### Folder Layout

```text
├── .gitignore
├── .vscode/
│   └── extensions.json
├── package.json
├── README.md
├── docs/
│   └── screenshots/
│       └── overview.png
├── client/
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── api/
│       │   └── http.js
│       ├── components/
│       │   ├── Layout.jsx
│       │   ├── Modal.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── StatusBadge.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── pages/
│       │   ├── DashboardPage.jsx
│       │   ├── DeploymentsPage.jsx
│       │   ├── IncidentDetailPage.jsx
│       │   ├── IncidentsPage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── ServiceDetailPage.jsx
│       │   └── ServicesPage.jsx
│       ├── tests/
│       │   ├── App.test.jsx
│       │   └── setup.js
│       └── utils/
│           └── formatters.js
└── server/
    ├── .env.example
    ├── eslint.config.js
    ├── package.json
    ├── vitest.config.js
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── seed.js
    │   ├── config/
    │   │   ├── db.js
    │   │   └── env.js
    │   ├── controllers/
    │   │   ├── authController.js
    │   │   ├── dashboardController.js
    │   │   ├── deploymentController.js
    │   │   ├── incidentController.js
    │   │   └── serviceController.js
    │   ├── middleware/
    │   │   ├── auth.js
    │   │   ├── errorHandler.js
    │   │   └── validate.js
    │   ├── models/
    │   │   ├── Deployment.js
    │   │   ├── Incident.js
    │   │   ├── Service.js
    │   │   └── User.js
    │   ├── routes/
    │   │   ├── authRoutes.js
    │   │   ├── dashboardRoutes.js
    │   │   ├── deploymentRoutes.js
    │   │   ├── incidentRoutes.js
    │   │   └── serviceRoutes.js
    │   ├── utils/
    │   │   ├── AppError.js
    │   │   └── ownership.js
    │   └── validators/
    │       ├── authValidator.js
    │       ├── deploymentValidator.js
    │       ├── incidentValidator.js
    │       └── serviceValidator.js
    └── tests/
        ├── auth.test.js
        ├── ops.test.js
        └── setup.js
```

## Setup & Installation

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

Set `MONGO_URI` (local MongoDB or Atlas) and `JWT_SECRET`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/cloudpulse
JWT_SECRET=replace-with-a-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 3. Seed Sample Data (Optional)

```bash
npm run seed
```

Seeds `demo@cloudpulse.dev` / `DemoPass123!` with 4 services, 4 deployments, and 2 incidents (also selectable via the **Fill seeded demo credentials** button on `/login`).

## Running Locally

Start backend and frontend in separate terminals:

```bash
npm run dev:server   # API at http://localhost:5000
npm run dev:client   # UI at http://localhost:5173
```

### Tests & Linting

```bash
npm test   # Server integration tests (mongodb-memory-server) + Client Vitest suite
npm run lint
```

## Known Limitations

- Records are scoped per user (`userId`) rather than multi-member shared teams.
- Dashboard and detail pages update on navigation or mutations rather than WebSocket push.
- Incidents are created manually or from failed deployments rather than ingested from external webhook alerts.

## Screenshots

![CloudPulse Overview](docs/screenshots/overview.png)

## AI Development Experience (Code0 VS Code Extension)

Used the [CodeZero / Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) across both Agent and Ask modes during development and testing:

| # | Development Task | How Code0 Helped | What Was Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | Deployment `environment` filter & integration tests (`deploymentController.js`, `ops.test.js`) | Added `SERVICE_ENVIRONMENTS` validation and `?environment=` filtering in `listDeployments`, plus multi-environment and invalid-value test cases. | Inspected `git diff`; confirmed Code0 initially asserted `body.message` instead of `body.error.message` and fixed the assertion to match `errorHandler.js`. Ran `npm run lint` and `npm run test:server` (10/10 passing). | Merged (`e9999c8`); filtering and 400 error responses verified. |
| 2 | `ServicesPage` empty-state UI test (`App.test.jsx`) | Generated a Vitest + React Testing Library test mocking `/api/services` returning `[]`. | Caught that Code0's snippet omitted the `ServicesPage` import and wrapped the component in `AuthProvider`, which triggers an extra `/api/auth/me` fetch that consumes `mockResolvedValueOnce`. Added the import, rendered `ServicesPage` directly inside `MemoryRouter`, and ran `npm run test:client`. | All 5 client tests passing. |
| 3 | Malformed JSON body error handling (`errorHandler.js`, `auth.test.js`) | Generated the `SyntaxError` (`err.status === 400` and `'body' in err` / `entity.parse.failed`) branch in `errorHandler.js` and added a Supertest broken-JSON test in `auth.test.js`. | Caught and corrected a fallback-string regression in the Mongo `11000` duplicate-key branch introduced during the rewrite, then ran `npm run lint` and `npm test` (11 server + 5 client tests). | Invalid JSON now returns HTTP 400 `{ success: false, error: { message: 'Malformed JSON request body' } }`. |
