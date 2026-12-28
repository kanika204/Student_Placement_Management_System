# Database Design — Student Placement Management System (SPMS)

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o| STUDENT : "owns profile"
    USER ||--o| COMPANY : "owns profile"
    USER ||--o{ NOTIFICATION : "receives"
    COMPANY ||--o{ PLACEMENT_DRIVE : "publishes"
    STUDENT ||--o{ APPLICATION : "submits"
    PLACEMENT_DRIVE ||--o{ APPLICATION : "receives"
    APPLICATION ||--o{ INTERVIEW : "has rounds"

    USER {
        ObjectId _id PK
        string email UK
        string passwordHash
        string role
        string name
        boolean isActive
    }

    STUDENT {
        ObjectId _id PK
        ObjectId userId FK
        string fullName
        string email UK
        string phone
        string address
        string rollNumber UK
        string collegeName
        string course
        string branch
        number currentYear
        number cgpa
        number backlogCount
        number graduationYear
        string[] skills
    }

    COMPANY {
        ObjectId _id PK
        ObjectId userId FK
        string companyName
        string companyEmail UK
        string hrName
        string contactNumber
        string industry
        string description
        string website
        string location
        string accountStatus
    }

    PLACEMENT_DRIVE {
        ObjectId _id PK
        ObjectId companyId FK
        string jobTitle
        string jobDescription
        string jobLocation
        string jobType
        string[] eligibleBranches
        number minCgpa
        number maxBacklogs
        string[] requiredSkills
        number packageOrStipend
        date applicationDeadline
        string driveStatus
        ObjectId createdBy FK
    }

    APPLICATION {
        ObjectId _id PK
        ObjectId studentId FK
        ObjectId driveId FK
        ObjectId companyId FK
        date applicationDate
        string status
        string remarks
    }

    INTERVIEW {
        ObjectId _id PK
        ObjectId applicationId FK
        ObjectId studentId FK
        ObjectId driveId FK
        ObjectId companyId FK
        string interviewRound
        date interviewDate
        string interviewTime
        string interviewMode
        string locationOrLink
        string interviewStatus
        string remarks
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string message
        string type
        ObjectId relatedId
        boolean isRead
    }
```

## 2. Collections & Schema Details

### 1. `users` (`User.js`)
- `email`: String, required, unique, lowercase.
- `passwordHash`: String, required (excluded from JSON output).
- `role`: Enum `['student', 'company', 'admin']`, required.
- `name`: String, required.
- `isActive`: Boolean, default `true`.

### 2. `students` (`Student.js`)
- `userId`: ObjectId ref `User`, unique, required.
- `fullName`, `email` (unique), `phone`, `address`.
- `rollNumber`: String, unique, uppercase, required.
- `collegeName`, `course`, `branch` (indexed), `currentYear` (1–5), `cgpa` (0–10), `backlogCount` (>= 0), `graduationYear`.
- `skills`: Array of Strings.

### 3. `companies` (`Company.js`)
- `userId`: ObjectId ref `User`, unique, required.
- `companyName`, `companyEmail` (unique), `hrName`, `contactNumber`, `industry`, `description`, `website`, `location`.
- `accountStatus`: Enum `['Active', 'Inactive']`, default `'Active'`, indexed.

### 4. `placementdrives` (`PlacementDrive.js`)
- `companyId`: ObjectId ref `Company`, required, indexed.
- `jobTitle`, `jobDescription`, `jobLocation`, `jobType` (`'Full-time' | 'Internship'`).
- `eligibleBranches`: Non-empty array of branch codes (`CSE`, `IT`, `ECE`, `EE`, `ME`, `CE`, or `ALL`).
- `minCgpa` (0–10), `maxBacklogs` (>= 0), `requiredSkills`, `packageOrStipend` (>= 0).
- `applicationDeadline`: Date, indexed.
- `driveStatus`: Enum `['Draft', 'Published', 'Closed']`, default `'Draft'`, indexed.
- Compound Index: `{ driveStatus: 1, applicationDeadline: 1 }`.

### 5. `applications` (`Application.js`)
- `studentId`: ObjectId ref `Student`, required.
- `driveId`: ObjectId ref `PlacementDrive`, required.
- `companyId`: ObjectId ref `Company`, required.
- `applicationDate`: Date, default `Date.now`.
- `status`: Enum `['Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected', 'Withdrawn']`.
- `remarks`: String.
- **Unique Compound Index:** `{ studentId: 1, driveId: 1 }` (`unique: true`) enforces duplicate prevention at the database level.
- Additional Indexes: `{ driveId: 1, status: 1 }`, `{ companyId: 1, status: 1 }`.

### 6. `interviews` (`Interview.js`)
- `applicationId` (ref `Application`), `studentId` (ref `Student`), `driveId` (ref `PlacementDrive`), `companyId` (ref `Company`).
- `interviewRound`, `interviewDate`, `interviewTime`, `interviewMode` (`'Online' | 'Offline'`), `locationOrLink`.
- `interviewStatus`: Enum `['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled']`, default `'Scheduled'`.
- `remarks`: String.

### 7. `notifications` (`Notification.js`)
- `userId`: ObjectId ref `User`, indexed.
- `title`, `message`, `type` (`'drive' | 'application' | 'interview' | 'result' | 'system'`), `relatedId`.
- `isRead`: Boolean, default `false`, indexed.
