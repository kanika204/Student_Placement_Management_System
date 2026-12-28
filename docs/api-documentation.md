# REST API Documentation — SPMS

Base URL (Development): `http://localhost:5000/api`  
Authentication: Cookie-based session (`spms.sid`, `HttpOnly`, `SameSite=Lax`).

Standard Response Format:
- Success: `{ "success": true, ... }`
- Error: `{ "success": false, "message": "...", "errors": [...] }`

HTTP Status Codes:
- `200` OK | `201` Created | `400` Bad Request / Business Rule Violation | `401` Unauthenticated | `403` Forbidden | `404` Not Found | `409` Conflict / Duplicate | `500` Server Error

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticates `{ email, password }`, sets session cookie, returns user object. |
| `POST` | `/api/auth/logout` | Public/Auth | Destroys current session and clears `spms.sid` cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns currently logged-in user details. |

## 2. Students (`/api/students`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/students/profile` | Student | Returns logged-in student profile and `profileCompletion`. |
| `PUT` | `/api/students/profile` | Student | Validates and updates logged-in student personal/academic/skills fields. |
| `GET` | `/api/students` | Admin | Lists all students (supports `?branch=` and `?search=`). |
| `GET` | `/api/students/:id` | Admin, Self, Applied Company | Returns student details; blocks unrelated students (`403`) or unrelated companies (`403`). |
| `PUT` | `/api/students/:id` | Admin, Self | Updates student record; blocks students editing others (`403`) and companies (`403`). |
| `PUT` | `/api/students/:id/status` | Admin | Activates or deactivates student login (`{ isActive: boolean }`). |

## 3. Companies (`/api/companies`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/companies/profile` | Company | Returns logged-in company profile. |
| `PUT` | `/api/companies/profile` | Company | Validates and updates own company profile. |
| `GET` | `/api/companies` | Admin | Lists all companies (supports `?status=` and `?search=`). |
| `PUT` | `/api/companies/:id/status` | Admin | Updates `accountStatus` (`'Active' | 'Inactive'`) and syncs `User.isActive`. |

## 4. Placement Drives & Eligibility (`/api/drives`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/drives` | Authenticated | Student: Published drives with computed `eligibility`. Company: own drives. Admin: all drives. |
| `GET` | `/api/drives/:id` | Authenticated | Returns drive details (Draft drives hidden from students with `403`). |
| `POST` | `/api/drives` | Company, Admin | Creates a placement drive; notifies students if created as `Published`. |
| `PUT` | `/api/drives/:id` | Owning Company, Admin | Edits drive fields (`403` for other companies). |
| `PUT` | `/api/drives/:id/status` | Owning Company, Admin | Updates `driveStatus` (`Draft`, `Published`, `Closed`); notifies students upon publishing. |
| `DELETE` | `/api/drives/:id` | Owning Company, Admin | Deletes drive if it has 0 applications (`409` if applications exist). |
| `GET` | `/api/drives/:id/eligibility` | Student | Evaluates and returns `{ eligible, status, reasons }`. |
| `GET` | `/api/drives/:id/applications` | Owning Company, Admin | Lists applicants for the specified drive. |

## 5. Applications (`/api/applications`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/applications` | Student | Submits `{ driveId }` after server-side eligibility & duplicate checks (`409` on duplicate). |
| `GET` | `/api/applications/my` | Student | Lists logged-in student's applications. |
| `GET` | `/api/applications` | Admin | Lists all applications across the system (filterable by `status`, `driveId`, `companyId`). |
| `PUT` | `/api/applications/:id/status` | Owning Company, Admin | Updates application status following valid transitions (`Applied` → `Under Review`/`Shortlisted`/`Rejected`; `Shortlisted` → `Selected`/`Rejected`). |
| `PUT` | `/api/applications/:id/withdraw` | Owning Student | Withdraws application if in `Applied`, `Under Review`, or `Shortlisted` state. |

## 6. Interviews (`/api/interviews`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/interviews` | Owning Company, Admin | Schedules interview for a `Shortlisted` application (`400` if not shortlisted). |
| `GET` | `/api/interviews/my` | Student | Lists interviews for the logged-in student. |
| `GET` | `/api/interviews` | Company, Admin | Company: interviews for own drives. Admin: all interviews. |
| `PUT` | `/api/interviews/:id` | Owning Company, Admin | Edits interview schedule or status (`Scheduled`, `Completed`, `Passed`, `Failed`, `Cancelled`). |

## 7. Notifications (`/api/notifications`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | Returns user's notifications and `unreadCount`. |
| `PUT` | `/api/notifications/:id/read` | Owner | Marks a single notification as read (`403` if owned by another user). |
| `PUT` | `/api/notifications/read-all` | Authenticated | Marks all user notifications as read. |

## 8. Reports & Dashboards (`/api/reports`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/reports/summary` | Admin | Returns live MongoDB counts (students, companies, drives, applications, selected, rejected). |
| `GET` | `/api/reports/placements` | Admin | Returns drive-wise application stats and selected students list. |
| `GET` | `/api/reports/company-wise` | Admin | Returns company-wise drives and recruitment counts. |
| `GET` | `/api/reports/student-overview` | Student | Returns student dashboard counts and profile completion. |
| `GET` | `/api/reports/company-overview` | Company | Returns company dashboard counts. |
