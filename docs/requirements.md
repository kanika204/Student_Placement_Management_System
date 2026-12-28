# Software Requirements Specification — Student Placement Management System (SPMS)

## 1. Project Introduction
The **Student Placement Management System (SPMS)** is a full-stack web application designed to digitize, standardize, and streamline the campus placement activities of a college Training & Placement (T&P) Cell. It connects three core stakeholders—**Students**, **Companies / Recruiters**, and **Administrators (Placement Officers)**—on a unified, role-secured platform backed by MongoDB.

## 2. Problem Statement
In many colleges, campus placement workflows rely on manual spreadsheets, notice boards, and disconnected emails. This causes:
- Frequent errors when verifying student eligibility (CGPA, branch, active backlogs).
- Duplicate or late applications that are difficult to track manually.
- Lack of transparency for students regarding application status and interview schedules.
- Time-consuming manual report compilation for placement officers.

SPMS solves these problems by enforcing eligibility rules, application constraints, interview scheduling, and reporting directly in backend business logic and MongoDB.

## 3. Project Objectives
1. Provide secure, role-based access for Students, Companies, and Administrators using session cookies and hashed passwords.
2. Enable students to maintain verified academic/personal profiles, evaluate drive eligibility automatically, apply to eligible drives, withdraw applications, and track interview schedules.
3. Enable companies to publish placement drives, review eligible applicants, shortlist candidates, schedule interviews, and publish final selection results.
4. Enable placement officers (admins) to oversee student and company accounts, manage placement drives, monitor applications/interviews, and generate live placement reports.
5. Support thorough software testing across unit, API integration, system, and end-to-end browser workflows.

## 4. Scope of the Project
**Included in Scope:**
- Session-based authentication (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) using seeded user accounts.
- Student profile management with validation and completion percentage.
- Company profile management and admin account activation/deactivation.
- Placement drive creation, editing, publishing, closing, and safe deletion.
- Automated eligibility engine (CGPA, branch, backlogs, profile completion, deadline, drive status).
- Application submission, duplicate prevention, status transitions, and student withdrawal.
- Interview scheduling (restricted to shortlisted applicants) and result updates.
- In-app notifications for published drives, application submission, status changes, interviews, and final results.
- Admin dashboard and summary/company-wise/drive-wise placement reports.

**Out of Scope:**
- Public self-registration (accounts are provisioned via the database seed script).
- External email/SMS/WhatsApp gateways or external video-conferencing APIs.
- AI/ML placement prediction or resume parsing.

## 5. Functional Requirements

| Module | Requirement Summary |
|---|---|
| **M1: Authentication & RBAC** | Email/password login verified via `bcryptjs`; `HttpOnly` cookie session via `express-session`; role-based middleware (`requireAuth`, `requireRole`); inactive account blocking; role-specific redirects. |
| **M2: Student Profile** | View/edit personal, academic, and skill details; validate 10-digit phone, CGPA (0–10), non-negative integer backlogs; unique email and roll number; compute `profileCompletion` percentage; block cross-student profile access. |
| **M3: Company Management** | View/edit company profile (`companyName`, `hrName`, `contactNumber`, `industry`, `location`, `website`, `description`); admin toggle of `Active` / `Inactive` status synchronized with `User.isActive`. |
| **M4: Placement Drives** | Create, edit, publish, close, and delete drives (with 0 applications); hide `Draft` drives from students; restrict edits to owning company or admin; clearly display deadline and criteria. |
| **M5: Eligibility Engine** | Pure function checking drive status (`Published`), deadline, profile completeness, minimum CGPA, eligible branches (`ALL` or specific), and max backlogs; returns `Eligible` or `Not Eligible` with exact reasons. |
| **M6: Application Management** | Apply to eligible drives; database unique compound index `(studentId, driveId)` preventing duplicates; valid state transitions (`Applied` → `Under Review` → `Shortlisted` → `Selected`/`Rejected`, plus student `Withdrawn`); block overwriting `Selected`/`Rejected`/`Withdrawn`. |
| **M7: Interviews & Selection** | Schedule interviews strictly for `Shortlisted` applications; edit date/time/mode (`Online`/`Offline`)/location; update interview status (`Scheduled`, `Completed`, `Passed`, `Failed`, `Cancelled`). |
| **M8: Admin Reports & Notifications** | Live MongoDB counts on dashboard; company-wise, drive-wise, and selected student reports; in-app notifications with read/unread state. |

## 6. Non-Functional Requirements
- **Security:** Passwords hashed with `bcryptjs` (10 salt rounds); `HttpOnly` + `SameSite=Lax` cookies; server-side RBAC on every protected route; sensitive fields (`passwordHash`) stripped from JSON responses.
- **Usability:** Clean, responsive university portal UI with clear loading, empty, error, and confirmation states.
- **Reliability & Data Integrity:** Mongoose schema constraints and compound unique indexes prevent invalid states and duplicate applications.
- **Maintainability & Testability:** Layered backend (`config`, `models`, `controllers`, `routes`, `middleware`, `utils`) with pure, unit-testable validation and eligibility modules.

## 7. User Roles
1. **Student:** Manages own profile, checks eligibility, applies/withdraws applications, views interviews and notifications.
2. **Company / Recruiter:** Manages own company profile, creates/edits own drives, reviews applicants, shortlists/selects/rejects, schedules and updates interviews.
3. **Admin / Placement Officer:** Full oversight of students, companies (activate/deactivate), drives, applications, interviews, and placement reports.

## 8. Use Case Descriptions

### UC-01: Student Placement Application
- **Actor:** Student
- **Preconditions:** Logged in with an active Student account and 100% completed profile.
- **Main Flow:** Student opens Available Placement Drives → selects a Published drive → views Eligibility Assessment (`Eligible`) → clicks **Apply for This Drive** → backend re-verifies eligibility and uniqueness → saves `Application` in MongoDB → sends in-app notifications to student and company.
- **Alternate Flows:** Ineligible student sees exact reasons and Apply button is disabled (backend also returns `400`). Duplicate submission returns `409 Conflict`.

### UC-02: Company Recruitment & Interview Scheduling
- **Actor:** Company / Recruiter
- **Preconditions:** Logged in with an `Active` Company account.
- **Main Flow:** Company creates a drive (`Draft`) → publishes it (`Published`, notifying students) → opens Drive Applicants → shortlists an applicant (`Shortlisted`) → schedules an interview (`Online`/`Offline`) → updates interview status (`Passed`) → marks application `Selected`.

### UC-03: Placement Officer Monitoring & Reporting
- **Actor:** Admin
- **Preconditions:** Logged in as Admin.
- **Main Flow:** Admin opens Dashboard (live MongoDB summary) → reviews Students and Companies (toggles status if needed) → monitors Drives, Applications, and Interviews → opens Reports to view company-wise and drive-wise statistics.

## 9. Limitations
- User accounts are created through the database seed script rather than public self-registration.
- Notifications are strictly in-app; email/SMS alerts are not integrated.
- Interview meeting links are manually entered strings without video platform OAuth integration.

## 10. Future Enhancements
- Bulk CSV/Excel import for student records and export of placement reports.
- Automated email notifications via SMTP when drives are published or interviews scheduled.
- Resume PDF upload and preview support for student profiles.
