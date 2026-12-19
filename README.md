# Daylight — Leave Management System

Daylight is a full-stack employee leave management application. Employees can request time off and track their leave balance; administrators can review requests, manage employee entitlements, and monitor team activity.

## Features

### Employees

- Register and sign in with a secure, role-specific account.
- Apply for annual, sick, or personal leave with dates and a reason.
- See request history and pending, approved, or rejected decisions.
- Track total, used, and remaining leave days.
- Weekends are excluded when calculating requested days.

### Administrators

- Sign in through a separate administrator entry point.
- View active employee, pending, approved, and rejected request totals.
- Search employee leave requests and approve or reject pending applications.
- Search the employee directory and manage each leave entitlement.
- Approved requests atomically update the employee's used balance.

### Security and operations

- Passwords are hashed with bcrypt; API sessions use signed JWT bearer tokens.
- Employee registration always assigns the employee role. Admin accounts are provisioned out of band.
- Role checks protect all administrative APIs and employee-only operations.
- Request validation, authentication rate limiting, security headers, CORS allowlisting, and JSON body size limits are enabled.
- Responsive React interface, Vite production build, REST API, and Cloud Firestore persistence.

## Architecture

```text
React + Vite + Tailwind CSS (Vercel)
        │ HTTPS / JSON + JWT bearer token
        ▼
Express REST API (Render or another Node host)
        │ Firebase Admin SDK
        ▼
Cloud Firestore
```

The browser application and API can be deployed independently. The frontend reads the API base URL from `VITE_API_URL`; the API only allows browser origins listed in `CLIENT_ORIGIN`. The API authenticates with a Firebase service account and uses Firestore transactions for atomic account creation and leave approvals.

## Live Demo Access

**Application URL:**  
https://leave-management-chi-sooty.vercel.app

### Employee Login
- Sign-in: https://leave-management-chi-sooty.vercel.app/login
- Registration: https://leave-management-chi-sooty.vercel.app/register
- Email: YOUR_EMPLOYEE_EMAIL
- Password: YOUR_EMPLOYEE_PASSWORD

### Admin Login
- Sign-in: https://leave-management-chi-sooty.vercel.app/admin/login
- Email: chaithanyacs24@gmail.com
- Password: Chaithanya@2429

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, React Router, Tailwind CSS, Lucide |
| Backend | Node.js 24.12+, Express 4, Firebase Admin SDK |
| Database | Firebase Cloud Firestore |
| Authentication | JSON Web Tokens, bcryptjs |
| Validation and protection | Zod, Helmet, CORS, express-rate-limit |
| Deployment | Vercel (frontend), Render (API), Firebase |

## Local installation

### Requirements

- Node.js 24.12 or newer and npm.
- A Firebase project with Cloud Firestore enabled and a service account.

### Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a Firebase project, enable Cloud Firestore in Native mode, and create a service account with the minimum Firestore permissions required by the app.
3. Copy `.env.example` to `.env` and set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` from the service account key. Store the private key exactly as a quoted value with `\n` between key lines. Never commit the service account key or `.env`.
4. Set a unique `JWT_SECRET`. Generate a private setup token with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and save it as `ADMIN_SETUP_TOKEN` in `.env`.
5. Start the frontend and API together:

   ```sh
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The Vite development server proxies `/api` requests to `http://localhost:5000`.

6. Open `http://localhost:5173/admin/setup`, enter the setup token and choose the first administrator's name, email, and password. Setup becomes permanently unavailable after the first administrator is created.
7. The setup page signs in the new administrator automatically. Employee accounts can still be created at `/register`.

Remove `ADMIN_SETUP_TOKEN` from the API environment after the initial administrator setup. If an administrator already exists, the setup flow is disabled and cannot reset the account.
Alternatively, create the first administrator from a trusted shell by setting `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`, then running `npm run seed:admin`. The seed command uses the same one-time Firestore transaction as the setup page and refuses to create a second administrator.

Firestore collections are created automatically when the app writes its first records. Existing records are not copied automatically; import any production data into Firestore before switching users to the new API.

### Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the frontend and API in development |
| `npm run dev:web` | Start only Vite |
| `npm run dev:api` | Start only the API with Node.js watch mode |
| `npm run build` | Create the optimized frontend in `dist/` |
| `npm start` | Start the API |
| `npm run seed:admin` | Create the initial administrator from `SEED_ADMIN_*` environment values |
| `npm test` | Run backend unit tests |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | No | API port; defaults to `5000`. Hosting platforms can provide this automatically. |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID used by the Admin SDK. |
| `FIREBASE_CLIENT_EMAIL` | Yes | Service account email from Firebase project settings. |
| `FIREBASE_PRIVATE_KEY` | Yes | Service account private key. Keep it secret; encode line breaks as `\n` in environment variables. |
| `JWT_SECRET` | Yes | Secret used to sign API tokens; minimum 32 characters. Keep it private and rotate it deliberately. |
| `JWT_EXPIRES_IN` | No | JWT lifetime accepted by `jsonwebtoken`; defaults to `8h`. |
| `CLIENT_ORIGIN` | No | Comma-separated exact browser origins allowed by CORS. Defaults to `http://localhost:5173`. |
| `ADMIN_SETUP_TOKEN` | For initial admin setup | Private, random token of at least 32 characters. Enables one-time setup at `/admin/setup`; remove it from the API environment after setup. |
| `SEED_ADMIN_NAME` | For seed command | Administrator name used only by `npm run seed:admin`. |
| `SEED_ADMIN_EMAIL` | For seed command | Administrator email used only by `npm run seed:admin`. |
| `SEED_ADMIN_PASSWORD` | For seed command | Administrator password (12–72 characters); supply it only through a protected shell or secret manager. |
| `VITE_API_URL` | No | Frontend API base URL. Defaults to `/api` for local Vite proxying. In production, set this to the deployed API origin plus `/api`, e.g. `https://your-api.example.com/api`. |

The API starts only when Firebase service account credentials and a valid `JWT_SECRET` are present. Never use example credentials in production.

## REST API

All API routes are prefixed with `/api`. JSON request and response bodies are used. Authenticated endpoints require `Authorization: Bearer <token>`. Error responses use `{ "message": "..." }`.

### Health and authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Liveness check |
| `POST` | `/auth/register` | Public | Create an employee account and initial leave balance |
| `POST` | `/auth/login` | Employee | Employee sign-in |
| `POST` | `/auth/admin/login` | Admin | Administrator sign-in |
| `GET` | `/auth/admin/setup-status` | Public | Check whether first-admin setup is available |
| `POST` | `/auth/admin/setup` | Public, one time | Create the first administrator using the configured setup token |
| `GET` | `/auth/me` | Authenticated | Return the current account |

The first-admin setup request contains `setupToken`, `name`, `email`, and a password of at least 12 characters. The setup token must match the server's `ADMIN_SETUP_TOKEN`. The API returns a JWT session after the account is created.

Example registration:

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "a-unique-password",
  "department": "Design",
  "title": "Product Designer"
}
```

Example successful authentication response:

```json
{
  "token": "<signed-jwt>",
  "user": {
    "_id": "<user-id>",
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "department": "Design",
    "title": "Product Designer",
    "role": "employee"
  }
}
```

### Employee leave

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/leaves` | Authenticated | List the signed-in employee's requests; administrators can list all requests |
| `POST` | `/leaves` | Employee | Submit an application |
| `GET` | `/leaves/balance` | Employee | Return total, used, and remaining balances by leave type |

Example leave application:

```json
{
  "type": "annual",
  "startDate": "2026-07-06",
  "endDate": "2026-07-08",
  "reason": "Family trip"
}
```

`type` must be `annual`, `sick`, or `personal`. Dates use `YYYY-MM-DD`; start dates cannot be in the past. The inclusive count excludes Saturdays and Sundays and must include at least one weekday (maximum 90 requested business days). Public holidays are not currently excluded.

### Administrator

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/overview` | Admin | Employee and leave-request dashboard statistics |
| `GET` | `/admin/employees?search=<text>` | Admin | Search active employees and return their balances |
| `PATCH` | `/admin/employees/:userId/balance` | Admin | Set annual, sick, and personal entitlements |
| `PATCH` | `/admin/leaves/:leaveId/approve` | Admin | Approve a pending request and atomically update its used balance |
| `PATCH` | `/admin/leaves/:leaveId/reject` | Admin | Reject a pending request |

Example balance update:

```json
{
  "annual": 20,
  "sick": 10,
  "personal": 5
}
```

Approvals are only allowed for pending requests and fail if the current balance is insufficient. An entitlement cannot be reduced below the number of days already used. Firestore transactions commit request status changes and balance deductions together.

## Deployment

The application is prepared for Vercel (frontend), Render (API), and Cloud Firestore. The repository does not contain a live deployment URL; add the actual URLs after deployment.

### API on Render

1. Create a Render Web Service from this repository and use the included `render.yaml`, or configure a Node web service manually.
2. Use `npm install` as the build command and `npm start` as the start command.
3. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` from a service account in the Firebase project; add a strong unique `JWT_SECRET` and set `CLIENT_ORIGIN` to the exact Vercel production origin. For preview origins, add only the exact origins you intend to allow, comma-separated.
4. Temporarily set `ADMIN_SETUP_TOKEN` as a protected API environment variable, deploy, and open `https://<your-frontend>/admin/setup` to create the first administrator. Remove `ADMIN_SETUP_TOKEN` from the API environment after setup.
5. Confirm `https://<your-api-host>/api/health` returns `{"status":"ok"}`.

### Frontend on Vercel

1. Import the repository into Vercel and set the project root to this application directory.
2. Set the build command to `npm run build` and output directory to `dist` (also defined in `vercel.json`).
3. Set `VITE_API_URL` to `https://<your-api-host>/api` before building.
4. Deploy and add the resulting exact Vercel origin to the API's `CLIENT_ORIGIN`.
5. Verify employee registration/login, administrator login, leave submission, and an approval in the deployed environment.

### Deployment URLs

### Deployment URLs

- Frontend: https://leave-management-chi-sooty.vercel.app
- Backend API: https://leave-management-rhuy.onrender.com
- API Health Check: https://leave-management-rhuy.onrender.com/api/health

## Project structure

```text
src/
  components/       Shared layout and interface components
  pages/            Authentication, dashboards, requests, leave forms, employees
  api.js            Authenticated API client and display helpers
  auth.jsx          Browser session state
server/
  db.js             Firebase Admin SDK and Firestore serialization
  store.js          Firestore account and leave-reference operations
  middleware/       JWT roles and centralized errors
  routes/           Authentication, employee leave, administrator APIs
  lib/              Leave-day calculation and focused tests
scripts/
  seed-admin.js     One-time Firestore administrator seed command
```

## Notes and limitations

- Default initial entitlements are 20 annual, 10 sick, and 5 personal days. Administrators can adjust them.
- Business days exclude Saturday and Sunday; regional/public holidays, carry-over, accrual, and multi-level approvals are not configured.
- The frontend stores the short-lived bearer token in `sessionStorage`; use HTTPS in deployment and keep dependencies updated.
- There is no live deployment URL until the hosting steps above have been completed.
