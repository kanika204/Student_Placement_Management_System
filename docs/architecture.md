# System Architecture — Student Placement Management System (SPMS)

## 1. High-Level Architecture
SPMS follows a clean **Three-Tier Web Architecture**:

1. **Presentation Tier (Frontend):** React.js SPA (JavaScript, React Router DOM, Fetch API, plain CSS3) served via Vite (`http://localhost:5173`), proxying `/api` requests to the backend.
2. **Application Tier (Backend):** Node.js + Express.js REST API (`http://localhost:5000`) organized into routes, middleware, controllers, and pure utility modules.
3. **Data & Session Tier (Database):** MongoDB + Mongoose ODM (`mongodb://127.0.0.1:27017/spms`) storing all application collections plus persistent HTTP session records via `connect-mongo`.

```mermaid
flowchart LR
    Browser["React SPA (Vite :5173)"] -->|"Fetch API + Session Cookie (/api/*)"| Express["Express.js REST API (:5000)"]
    Express -->|"Auth & RBAC Middleware"| Controllers["Controllers & Business Rules"]
    Controllers -->|"Mongoose ODM"| MongoDB[("MongoDB (:27017)")]
    Express -->|"express-session + connect-mongo"| MongoDB
```

## 2. Backend Layered Structure
- `backend/config/db.js` — MongoDB connection and disconnection lifecycle.
- `backend/models/` — Mongoose schemas and indexes (`User`, `Student`, `Company`, `PlacementDrive`, `Application`, `Interview`, `Notification`).
- `backend/middleware/authMiddleware.js` — `requireAuth` (session + active user check) and `requireRole(...roles)` (RBAC enforcement).
- `backend/utils/` — Pure, independently testable logic:
  - `authHelpers.js` — Login validation, password hashing, and verification.
  - `validators.js` — Phone, CGPA, backlog, deadline, profile completion, and status transition validators.
  - `eligibility.js` — `checkStudentEligibility(student, drive)` engine.
  - `notificationHelper.js` — In-app notification creation helpers.
- `backend/controllers/` — Request validation, authorization ownership checks, database operations, and JSON responses.
- `backend/routes/` — REST endpoint bindings mapped to middleware and controllers.
- `backend/app.js` & `backend/server.js` — Separated Express factory (for Supertest) and HTTP server startup (with graceful shutdown).

## 3. Data Flow Diagram (DFD) Description

### Level 0 (Context Diagram)
- **External Entities:** Student, Company/Recruiter, Admin/Placement Officer.
- **Process:** `0.0 Student Placement Management System`.
- **Flows:**
  - Student → credentials, profile updates, drive applications, withdrawal requests → SPMS → drive listings, eligibility results, application status, interview schedule, notifications.
  - Company → credentials, company profile, placement drives, applicant decisions, interview schedules → SPMS → applicant lists, recruitment overview, notifications.
  - Admin → credentials, status updates, drive management → SPMS → student/company/drive/application/interview records, placement reports.

### Level 1 (Core Processes)
1. **1.0 Authentication:** Validates login credentials against `Users`, establishes session in `sessions`, returns user role.
2. **2.0 Profile Management:** Updates `Students` or `Companies` records and computes student profile completion.
3. **3.0 Drive & Eligibility Processing:** Stores `PlacementDrives`; evaluates `Students` against drive rules to produce eligibility verdicts.
4. **4.0 Application & Interview Processing:** Creates `Applications` (enforcing unique index), validates transitions, schedules `Interviews` for shortlisted candidates, and writes `Notifications`.
5. **5.0 Reporting:** Aggregates counts across `Students`, `Companies`, `PlacementDrives`, `Applications`, and `Interviews` for Admin reports.

## 4. Security Architecture
- Passwords hashed with `bcryptjs` (`saltRounds = 10`); `passwordHash` is stripped in `User.toJSON` and excluded in auth queries.
- Sessions stored in MongoDB (`connect-mongo`), keyed by an `HttpOnly`, `SameSite=Lax` cookie (`spms.sid`) with `secure: true` enabled when `NODE_ENV=production`.
- Role-based authorization and resource ownership checks are enforced on every backend route (`401` unauthenticated, `403` forbidden).
- CORS configured strictly for `FRONTEND_ORIGIN` with `credentials: true`.
- Global Express error handler prevents leaking internal stack traces.
