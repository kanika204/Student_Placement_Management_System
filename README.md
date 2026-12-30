# Student Placement Management System (SPMS)

A full-stack **Student Placement Management System** built as a B.Tech Computer Science & Engineering Software Engineering project using **React.js, Node.js, Express.js, MongoDB (Mongoose), and Session-based Authentication**.

---

## Technology Stack

- **Frontend:** React.js (JavaScript), Vite, React Router DOM, Fetch API, CSS3
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication & Security:** `express-session`, `connect-mongo`, `bcryptjs`, `HttpOnly` cookies, role-based access control
- **Testing:** Node.js built-in test runner (`node --test`), `supertest`, `@playwright/test`

---

## Software Engineering Deliverables

* **Requirement Engineering & SRS Submission**  
  Elicited and documented functional and non-functional requirements for SPMS roles (Student, Company, Admin) in a structured SRS.

* **UML Use Case Modeling**  
  Modeled role-based interactions across Student, Company, and Placement Officer workflows, capturing core boundaries like drive publishing, eligibility checks, and applications.

* **Data Flow Diagram (DFD)**  
  Mapped how data moves through SPMS—from authentication and profile updates to drive applications, interview scheduling, and notifications—using context and multi-level DFDs.

* **UML Class Diagram Design**  
  Designed the static object structure reflecting the Mongoose schemas (`User`, `Student`, `Company`, `PlacementDrive`, `Application`, `Interview`, `Notification`) and their relationships.

* **UML Sequence & Activity Diagram Modeling**  
  Traced dynamic workflows such as session-based authentication, automated eligibility validation, application status transitions, and interview scheduling.

* **Design Analysis Report**  
  Evaluated the modular MVC backend (`controllers/`, `middleware/`, `utils/`) and React frontend architecture for coupling, cohesion, and alignment with SPMS requirements.

* **System Architecture Diagram**  
  Illustrated the full-stack blueprint connecting the React.js/Vite client, Express.js REST API, MongoDB (Mongoose), and `express-session`/`connect-mongo` authentication layer (`docs/architecture.md`).

* **Software Metrics & Complexity Analysis**  
  Calculated size-oriented metrics, Halstead metrics, Function Point Analysis (FPA), and Cyclomatic Complexity using Control Flow Graphs (CFG) in a Metrics Calculation Report.

* **Unit & Integration Testing (Test Case Document)**  
  Documented and automated 17 unit tests (auth, validators, eligibility) and 11 Supertest API integration tests against `spms_test` (`docs/test-cases.md`, `backend/tests/`).

* **Functional & Performance Testing**  
  Validated end-to-end user journeys via Playwright browser tests (`e2e/tests/`) alongside functional verification of role-based access, eligibility rules, and system responsiveness.

* **Agile Workflow & Project Management (Agile Sprint Board)**  
  Managed SPMS development iteratively using an Agile sprint board to track user stories across backend APIs, React UI pages, seeding, and automated testing.

* **Final Project Design Review & Project Documentation**  
  Reviewed the finalized full-stack architecture and compiled complete technical documentation covering requirements, database design, REST APIs, and test reports (`docs/`).

## Project Structure

```text
student-placement-management-system/
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Request handlers & business workflows
│   ├── middleware/      # Session auth & role-based authorization
│   ├── models/          # Mongoose schemas (User, Student, Company, PlacementDrive, Application, Interview, Notification)
│   ├── routes/          # Express REST API routes
│   ├── tests/
│   │   ├── unit/        # Unit tests for auth, validators, eligibility
│   │   └── integration/ # Supertest API integration tests
│   ├── utils/           # Reusable eligibility, validation, notification helpers
│   ├── app.js           # Express app factory
│   ├── seed.js          # Idempotent MongoDB seed script
│   └── server.js        # Backend HTTP server entry point
├── frontend/
│   └── src/
│       ├── components/  # Layout, ProtectedRoute, StatusBadge, ConfirmDialog
│       ├── context/     # AuthContext
│       ├── pages/       # auth/, student/, company/, admin/, NotificationsPage
│       ├── services/    # Fetch API wrapper
│       ├── App.jsx
│       ├── main.jsx
│       └── style.css
├── e2e/
│   ├── tests/           # Playwright browser E2E tests
│   ├── global-setup.js  # Resets & seeds DB before E2E run
│   ├── playwright.config.js
│   └── run-e2e.js       # Starts backend/frontend, runs Playwright, cleans up
└── docs/
    ├── requirements.md
    ├── architecture.md
    ├── database-design.md
    ├── api-documentation.md
    ├── test-cases.md
    └── test-report-template.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on v23.8.0)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017`

---

## Setup & Running Locally

### 1. Configure Backend & Seed Database
```bash
cd backend
npm install
# Copy .env.example to .env if needed (already configured for local MongoDB)
npm run seed
```
> Re-running `npm run seed` is safe and will not duplicate users or drives. Use `node seed.js --reset` to wipe and reseed fresh demo data.

### 2. Start Backend Server
```bash
cd backend
npm start
# Runs on http://localhost:5000
```

### 3. Start Frontend Application
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

Open `http://localhost:5173` in your browser.

---

## Seeded Demo Login Credentials

> All demo accounts below are generated by `backend/seed.js` for testing and college demonstration.

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin (Placement Officer)** | `admin@spms.edu` | `Admin@123` | Full dashboard, student/company management, reports |
| **Company 1 (TechNova)** | `hr@technova.com` | `Company@123` | Active company with Published drives (`Associate Software Engineer`, `Backend Developer Intern`) |
| **Company 2 (CoreGrid)** | `talent@coregrid.com` | `Company@123` | Active company with Published, Closed, and Draft drives |
| **Student 1 (Aarav Sharma)** | `student1@spms.edu` | `Student@123` | CSE, CGPA `8.6`, Backlogs `0`, 100% profile — Eligible for all active drives |
| **Student 2 (Priya Nair)** | `student2@spms.edu` | `Student@123` | CSE, CGPA `7.4`, Backlogs `0` — Shortlisted + Scheduled Interview on Drive A |
| **Student 3 (Rohan Verma)** | `student3@spms.edu` | `Student@123` | IT, CGPA `7.1`, Backlogs `1` — Eligible for Drive B (max 1 backlog), ineligible for Drive A |
| **Student 4 (Sneha Kulkarni)** | `student4@spms.edu` | `Student@123` | ECE, CGPA `7.8`, Backlogs `0` — Ineligible for CSE/IT-only drives |
| **Student 5 (Kabir Mehta)** | `student5@spms.edu` | `Student@123` | ME, CGPA `6.2`, Backlogs `0` — Ineligible due to CGPA < 7.0 |
| **Student 6 (Ananya Joshi)** | `student6@spms.edu` | `Student@123` | IT, CGPA `8.1`, Backlogs `0` — Selected on Drive A |
| **Student 7 (Vikram Singh)** | `student7@spms.edu` | `Student@123` | CSE, CGPA `6.8`, Backlogs `2` — Ineligible due to excess backlogs |
| **Student 8 (Diya Patel)** | `student8@spms.edu` | `Student@123` | CSE, CGPA `8.4`, Backlogs `0` — Incomplete profile (missing phone, address, skills) |

---

## Running Automated Tests

### Backend Unit & API Integration Tests
```bash
cd backend
npm run test:unit         # 17 unit tests (auth, eligibility, validators)
npm run test:integration  # 11 Supertest API integration tests (uses spms_test DB)
npm test                  # Runs all 28 backend tests
```

### Playwright End-to-End Browser Tests
```bash
cd e2e
npm install
npx playwright install chromium   # One-time browser download
npm test                          # Starts servers, seeds DB, runs 5 E2E workflows
```
