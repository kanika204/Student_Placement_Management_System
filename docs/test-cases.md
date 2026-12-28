# Testing Strategy & Test Case Documentation — SPMS

## 1. Testing Strategy
SPMS uses a multi-layered testing approach:
1. **Unit Testing (`node --test`):** Tests isolated pure business functions in `backend/utils/` (`authHelpers.js`, `eligibility.js`, `validators.js`) without database dependencies.
2. **API Integration Testing (`Supertest` + MongoDB `spms_test`):** Tests every REST endpoint, authentication cookie flow, RBAC permission, validation error, and business rule against real MongoDB models.
3. **End-to-End Browser Testing (`Playwright`):** Tests full-stack user workflows in Chromium against live Express and Vite servers using seeded MongoDB data.

---

## 2. Test Case Matrix (Verified Against Executed Test Suites)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-AUTH-01** | Auth | Valid login for Student, Company, Admin | Seeded users in DB | `POST /api/auth/login` with valid credentials | `student1@spms.edu` / `Student@123` | `200 OK`, session cookie set, role returned, no `passwordHash` | Returned `200 OK` with role `student` and no `passwordHash` (Integration & E2E) | PASS |
| **TC-AUTH-02** | Auth | Incorrect password / unknown email | Seeded users in DB | `POST /api/auth/login` with wrong password or unknown email | `student1@spms.edu` / `WrongPassword` | `401 Unauthorized` with error message | Returned `401 Unauthorized` | PASS |
| **TC-AUTH-03** | Auth | Empty login credentials | None | `POST /api/auth/login` with empty email/password | `{ email: "", password: "" }` | `400 Bad Request` | Returned `400 Bad Request` | PASS |
| **TC-AUTH-04** | Auth | Protected API access without login & after logout | Unauthenticated or logged out | Call `GET /api/auth/me`, login, logout (`POST /api/auth/logout`), call `/me` again | Valid student session | `401` before login, `200` when logged in, `401` after logout | Returned `401` → `200` → `401` | PASS |
| **TC-AUTH-05** | Auth | Deactivated account login blocked | Company deactivated by Admin | Admin sets `accountStatus: 'Inactive'`, then company attempts login | `talent@coregrid.com` | `403 Forbidden` | Returned `403 Forbidden` | PASS |
| **TC-STU-01** | Student | View & update own profile | Logged in as `student1` | `GET /api/students/profile`, then `PUT /api/students/profile` with valid fields | `cgpa: 8.75`, `phone: "9876543219"` | `200 OK`, updated data saved in MongoDB | Returned `200 OK`, persisted in DB (Integration & E2E) | PASS |
| **TC-STU-02** | Student | Invalid CGPA & invalid phone rejected | Logged in as `student1` | `PUT /api/students/profile` with `cgpa: 11.5` or `phone: "123"` | `cgpa: 11.5`, `phone: "123"` | `400 Bad Request` | Returned `400 Bad Request` for both | PASS |
| **TC-STU-03** | Student | Cross-student profile access/edit blocked | Logged in as `student1` | Call `GET /api/students/:otherId` and `PUT /api/students/:otherId` | `student2` ID | `403 Forbidden` | Returned `403 Forbidden` for both | PASS |
| **TC-CMP-01** | Company | Create & edit own placement drive | Logged in as `TechNova` | `POST /api/drives`, then `PUT /api/drives/:id` | `Frontend Engineer` → `Frontend Engineer II` | `201 Created`, then `200 OK` | Returned `201` then `200` (Integration & E2E) | PASS |
| **TC-CMP-02** | Company | Cross-company drive edit & student drive creation blocked | Logged in as `CoreGrid` / `student1` | Attempt `PUT /api/drives/:technovaDriveId` or `POST /api/drives` as student | Another company's drive ID | `403 Forbidden` | Returned `403 Forbidden` | PASS |
| **TC-DRV-01** | Drives | Draft drives hidden from students | Seeded Draft drive exists | Student calls `GET /api/drives` and `GET /api/drives/:draftId` | Draft drive (`Platform Reliability Intern`) | Excluded from list; `403` on direct GET | Excluded from list; `403` returned | PASS |
| **TC-ELG-01** | Eligibility | Eligible student passes all checks | `student1` (CSE, 8.6 CGPA, 0 backlogs, 100% profile) | Check eligibility on `Cloud Systems Engineer` (min 8.0, CSE, 0 backlogs) | `student1` + Drive C | `eligible: true`, status `Eligible` | Returned `eligible: true` (Unit, Integration, E2E) | PASS |
| **TC-ELG-02** | Eligibility | Ineligible CGPA, branch, backlogs, incomplete profile, expired deadline | Students 4, 5, 7, 8 + Closed Drive D | Call `GET /api/drives/:id/eligibility` for each negative case | `student5` (CGPA 6.2), `student4` (ECE), `student7` (2 backlogs), `student8` (incomplete) | `eligible: false` with clear specific reason | Returned `eligible: false` with exact reasons | PASS |
| **TC-APP-01** | Application | Eligible student applies & duplicate prevented | `student1` eligible for Drive A | `POST /api/applications` twice for Drive A | `{ driveId: DriveA }` | `201 Created` first time, `409 Conflict` second time | Returned `201` then `409` (Integration & E2E) | PASS |
| **TC-APP-02** | Application | Ineligible / closed / draft drive application blocked | `student5` / `student1` | `POST /api/applications` for ineligible or Draft/Closed drive | `{ driveId: Closed/Draft }` | `400 Bad Request` | Returned `400 Bad Request` | PASS |
| **TC-APP-03** | Application | Student withdraws active application | `student1` applied to Drive B | `PUT /api/applications/:id/withdraw` | Active `Applied` application | `200 OK`, status set to `Withdrawn` | Returned `200 OK`, status `Withdrawn` | PASS |
| **TC-APP-04** | Application | Unauthorized or invalid status update blocked | `student1` or `TechNova` | Student calls `/status`; or Company tries to overwrite `Selected` → `Rejected` | `{ status: 'Selected' }` / `{ status: 'Rejected' }` | `403` for student; `400` for invalid transition | Returned `403` and `400` respectively | PASS |
| **TC-INT-01** | Interview | Schedule interview only for shortlisted applicant | `student1` application in `Applied`, then `Shortlisted` | Call `POST /api/interviews` before and after shortlisting | `Tech Round 1`, `Online` | `400` before shortlisting; `201` after shortlisting | Returned `400` then `201` (Integration & E2E) | PASS |
| **TC-INT-02** | Interview | Update interview result & cross-company protection | Scheduled interview for `TechNova` | `CoreGrid` attempts `PUT`; `TechNova` updates `Passed` | `interviewStatus: 'Passed'` | `403` for unrelated company; `200` for owner | Returned `403` and `200` | PASS |
| **TC-ADM-01** | Admin | Admin reports & RBAC isolation | Logged in as Admin vs Student | Student calls `/api/students`, `/api/reports/summary`; Admin calls all report endpoints | Seeded dataset | `403` for student; `200` with live counts for Admin | Returned `403` for student; `200` for Admin (Integration & E2E) | PASS |
| **TC-E2E-01** | System E2E | Role-based route protection in browser | Playwright Chromium | Navigate to `/admin/dashboard` unauthenticated and as student | `student1@spms.edu` | Redirected to `/login` then `/student/dashboard` | Redirected accurately in Chromium | PASS |

---

## 3. Bug / Defect Report Template

| Field | Description |
|---|---|
| **Defect ID** | e.g., `DEF-001` |
| **Module / Page** | e.g., Placement Drive Management |
| **Severity** | Critical / High / Medium / Low |
| **Priority** | P1 / P2 / P3 |
| **Environment** | OS, Browser, Node.js version, MongoDB version |
| **Preconditions** | User role, seeded state |
| **Steps to Reproduce** | Numbered steps |
| **Expected Result** | Expected system behavior |
| **Actual Result** | Observed failure or incorrect output |
| **Status** | Open / In Progress / Fixed / Verified Closed |
