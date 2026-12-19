# Business Requirements Document — Daylight Leave Management

## 1. Introduction

Daylight is a secure web application for employees to apply for leave and for administrators to review requests, manage leave entitlements, and monitor organization-wide activity. It replaces scattered messages and manual tracking with one auditable workflow.

## 2. Problem statement

When leave is requested through informal channels or tracked in disconnected spreadsheets, employees cannot reliably see their available balance or application status. Administrators must reconcile records manually, decisions may be delayed, and approved leave can be deducted inconsistently.

## 3. Objectives

1. Provide employees with a straightforward way to register, request leave, and follow decisions.
2. Give employees a clear view of annual, sick, and personal leave balances.
3. Give administrators a single dashboard for requests, employees, and entitlements.
4. Ensure only authorized administrators can make administrative decisions.
5. Keep request status and balance deductions consistent when a request is approved.
6. Deliver a responsive application that can be deployed using managed hosting services.

## 4. Scope

### In scope

- Employee account registration and sign-in.
- Separate administrator sign-in, provisioned outside public registration.
- Leave application for annual, sick, and personal leave.
- Pending, approved, and rejected request tracking.
- Employee leave history and balance summary.
- Administrator dashboard, request review, employee search, and balance management.
- Cloud Firestore persistence, validated REST APIs, and cloud deployment configuration.

### Out of scope for this release

- Holiday calendars, country-specific leave regulations, accrual schedules, or carry-over rules.
- Multi-step approval chains, email notifications, payroll integrations, or document uploads.
- Employee self-service balance overrides and administrator self-registration.

## 5. User roles

| Role | Description | Permissions |
| --- | --- | --- |
| Employee | An authenticated staff member | View own account, submit leave requests, view own request history and balances |
| Administrator | A trusted, separately provisioned operations user | View organization-level requests and employees, approve/reject pending requests, manage employee entitlements |

Registration always creates an employee. The administrator role is assigned only by the explicit administrator provisioning script or trusted database operations. Every administrator API performs authentication and role checks.

## 6. Functional requirements

### Authentication and account management

- **FR-01:** Employees can register with name, email, password, department, and optional title.
- **FR-02:** The system validates input and rejects duplicate email addresses.
- **FR-03:** Passwords are stored as bcrypt hashes and never returned in API responses.
- **FR-04:** Employees and administrators use separate sign-in flows.
- **FR-05:** Authenticated requests use signed JWT bearer tokens; protected routes reject missing, invalid, expired, inactive-user, or role-mismatched sessions.
- **FR-06:** Public registration cannot create administrator accounts; a separately token-protected setup flow may create only the first administrator and closes after success.

### Leave applications

- **FR-07:** Employees can submit a request with type, start date, end date, and reason.
- **FR-08:** Supported types are annual, sick, and personal leave.
- **FR-09:** Date ranges are validated; past start dates, invalid dates, reversed ranges, and ranges without a weekday are rejected.
- **FR-10:** Requested days are calculated inclusively, excluding Saturday and Sunday, with a maximum of 90 business days per request.
- **FR-11:** Submission is rejected when the employee has fewer available days than requested.
- **FR-12:** Employees can view only their own history and see pending, approved, or rejected status.
- **FR-13:** Administrators can search and view organization-wide requests and employee context.

### Review and balances

- **FR-14:** An administrator can approve or reject a pending request; a request that has already been reviewed cannot be reviewed again.
- **FR-15:** Approval deducts requested business days from the matching used balance in the same Firestore transaction as the status change.
- **FR-16:** Approval is rejected if the balance has become insufficient by the time the request is reviewed.
- **FR-17:** Rejection records the reviewer and decision time without deducting leave.
- **FR-18:** Administrators can update annual, sick, and personal entitlements between zero and 365 days.
- **FR-19:** An entitlement cannot be lowered below the number of days already used.
- **FR-20:** Employees can view total, used, and remaining days for each leave type.
- **FR-21:** The administrator dashboard reports active employees and pending, approved, and rejected requests.

### User experience and operations

- **FR-22:** The interface provides responsive navigation, dashboards, searchable/filterable request lists, clear validation feedback, and empty/loading/error states.
- **FR-23:** Local development runs the Vite frontend and Express API with `/api` proxying.
- **FR-24:** The production frontend and API can be deployed independently, with environment-based configuration and a health endpoint.

## 7. Non-functional requirements

### Security

- Use bcrypt password hashing, signed expiring JWTs, role-based access control, and HTTPS in production.
- Never hardcode production credentials. Secrets are supplied as environment variables and excluded from Git.
- Validate API inputs, limit authentication attempts, apply standard security headers, restrict CORS to configured origins, and cap JSON payload size.
- Avoid exposing password hashes, JWT signing keys, or database credentials in logs or responses.

### Reliability and data integrity

- Persist users, balances, and requests in Cloud Firestore.
- Use Firestore transactions for atomic account creation and approval workflows.
- Use atomic transactional balance updates and reject duplicate/stale decisions.
- Return explicit client errors for validation and authorization failures and generic messages for unexpected server errors.

### Performance and scalability

- Use indexed user email, request status, employee, and request-date access paths.
- Bound administrative list responses and employee search results.
- Keep the API stateless so multiple application instances can serve requests.

### Usability and compatibility

- Support contemporary desktop and mobile browsers.
- Use responsive layouts, visible status labels, semantic form controls, and clear success/error messaging.
- Keep browser UI independent of the API deployment origin through `VITE_API_URL`.

### Maintainability

- Separate UI pages, shared components, API routes, data models, and authorization middleware.
- Keep secrets in environment configuration and document API contracts and deployment operations.
- Provide focused automated tests for leave-day calculation.

## 8. System architecture

```text
Employee / Administrator browser
        │ React 18 + Vite + Tailwind CSS
        │ HTTPS JSON requests, Authorization: Bearer <JWT>
        ▼
Express 4 / Node.js REST API
  ├── Authentication and role middleware
  ├── Zod request validation
  ├── User and leave workflows
  └── Firebase Admin SDK / Firestore transactions
        │ Secure service-account connection
        ▼
Cloud Firestore
```

The React application is a static Vite build hosted on Vercel. The Express service runs separately on Render or a compatible Node host. Cloud Firestore stores application data. `CLIENT_ORIGIN` configures the API CORS allowlist, and `VITE_API_URL` sets the API origin at frontend build time.

## 9. Database design

### Users

| Field | Type | Constraints / purpose |
| --- | --- | --- |
| Document ID | String | Firestore document identifier |
| `name` | String | Required, 2–100 characters |
| `email` | String | Required, unique, normalized to lowercase |
| `passwordHash` | String | Required bcrypt hash; excluded from normal queries and JSON |
| `department` | String | Required, 2–80 characters |
| `title` | String | Optional, up to 80 characters |
| `role` | Enum | `employee` or `admin`; registration only sets `employee` |
| `active` | Boolean | Inactive accounts cannot authenticate |
| `createdAt`, `updatedAt` | Timestamp | Creation and update times |

### LeaveBalances

| Field | Type | Constraints / purpose |
| --- | --- | --- |
| Document ID | String | Same as the employee document ID |
| `user` | String → Users | Required, unique employee reference |
| `annual`, `sick`, `personal` | Number | Non-negative integer entitlements |
| `usedAnnual`, `usedSick`, `usedPersonal` | Number | Non-negative integer approved usage |
| `createdAt`, `updatedAt` | Timestamp | Creation and update times |

The initial entitlement is 20 annual, 10 sick, and 5 personal days. Remaining days are calculated as entitlement less approved usage.

### LeaveRequests

| Field | Type | Constraints / purpose |
| --- | --- | --- |
| Document ID | String | Firestore document identifier |
| `employee` | String → Users | Required submitter reference |
| `type` | Enum | `annual`, `sick`, or `personal` |
| `startDate`, `endDate` | Timestamp | Required inclusive date range |
| `requestedDays` | Number | Positive count of weekdays, excluding weekends |
| `reason` | String | Required, 5–1,000 characters |
| `status` | Enum | `pending`, `approved`, or `rejected` |
| `reviewedBy` | String → Users | Optional administrator reference |
| `reviewedAt` | Timestamp | Optional decision timestamp |
| `reviewerNote` | String | Optional note, up to 500 characters |
| `createdAt`, `updatedAt` | Timestamp | Creation and update times |

### AdminSetup

| Field | Type | Constraints / purpose |
| --- | --- | --- |
| Document ID | String | Fixed singleton identifier for initial administrator setup |
| `adminId` | String → Users | Administrator created by the one-time setup |
| `completedAt` | Timestamp | Time initial setup completed |

The singleton record is written in the same transaction as the first administrator account. It permanently closes the public setup flow after successful creation, including if the administrator user is later removed.

The `emailIndexes` collection maps a deterministic email hash to a user document. Employee balances use the employee document ID as their document ID. Firestore indexes support the status and date-based request queries.

### Relationships

- One employee has one leave balance.
- One employee can create many leave applications.
- One administrator can review many leave applications.
- A successful approval updates application status and the corresponding balance atomically.

## 10. Deployment and operations

### Hosting platform and services

| Component | Platform | Configuration |
| --- | --- | --- |
| Frontend | Vercel | Vite build command `npm run build`; output `dist`; `VITE_API_URL` points to the API |
| REST API | Render Web Service | Build `npm install`; start `npm start`; health check `/api/health` |
| Database | Cloud Firestore | Firebase project, Firestore database, restricted service account |
| Source | GitHub | Application source, Vercel and Render deployment integration |

The repository includes `vercel.json` and `render.yaml`. The actual deployment URLs must be added after deployment; they are not fabricated in this document.

### Initial deployment instructions

1. Create a Firebase project, enable Cloud Firestore in Native mode, and create a service account with the minimum required Firestore permissions.
2. Connect the GitHub repository to Render and deploy the API. Configure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, a strong random `JWT_SECRET`, `NODE_ENV=production`, and the frontend origin in `CLIENT_ORIGIN`.
3. Temporarily configure a random `ADMIN_SETUP_TOKEN` of at least 32 characters in the API environment. Create the first administrator through the `/admin/setup` frontend route, then remove the token from the API environment.
4. Verify the API health check before configuring the UI.
5. Import the repository into Vercel with this application as the project root. Configure `VITE_API_URL=https://<api-host>/api`, build using `npm run build`, and publish `dist`.
6. Add the exact Vercel production origin to the API `CLIENT_ORIGIN`, redeploy the API, and verify employee and administrator end-to-end flows.
7. Record the production frontend, API, and health-check URLs in `README.md` and the operational service inventory.

### Updates and rollback

1. Commit and push a reviewed change to the GitHub deployment branch.
2. Review build and deployment logs for both Vercel and Render; Vercel rebuilds the frontend and Render restarts the API.
3. Keep production secrets in host-managed secret configuration and update `VITE_API_URL` when the API origin changes. Rebuild the frontend after any `VITE_*` setting changes.
4. Verify `/api/health`, authentication, authorization boundaries, leave application, admin review, and employee balance after deployment.
5. If a release is unhealthy, roll back to the last known-good deployment on the hosting platform and investigate logs before retrying.
6. Export and back up Firestore before data migrations or production changes.

### Deployment URL record

Frontend URL: https://leave-management-chi-sooty.vercel.app
Backend API URL: https://leave-management-rhuy.onrender.com
Health Check Endpoint: https://leave-management-rhuy.onrender.com/api/health
GitHub Repository: https://github.com/chaithanyax08/Leave_management
