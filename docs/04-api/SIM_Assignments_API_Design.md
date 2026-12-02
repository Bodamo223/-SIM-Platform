# SIM Platform — Assignments API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Assignments_PRD.md; SIM_Assignments_Database_Design.md; SIM_User_Schedule_API_Design.md; SIM_Database_Review.md. No actual submissions or attachments.

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. No PRD or schema edits.

## 3. Response resources

Assignment: id, course_id, title, submission_requirements, max_marks (nullable), location, deadline, created_at, updated_at. StudentAssignment: Assignment plus status and submitted_at (nullable). StudentStatus: user_id, student_id (institutional string), name, status, submitted_at. Statistics: proposed total, not_submitted, submitted, missed counts derived from accessible assignments; exact frontend counters to reconcile. Group: course {id,name,course_code}, assignments StudentAssignment[].

## 4. Endpoint contracts (10 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/assignments` | S | query sort? (deadline/max_marks), direction? (asc/desc), status? (not_submitted/submitted/missed/all; UI filter mapping proposed) | 200 StudentAssignment[] when explicit global sort; default Group[] | 422 invalid query |
| GET `/assignments/statistics` | S | none | 200 Statistics | common |
| GET `/assignments/{assignment}` | S | positive path ID; course access | 200 StudentAssignment | 403 unselected course |
| PATCH `/assignments/{assignment}/submission-status` | S | status required, submitted or not_submitted only | 200 StudentAssignment | 409 DEADLINE_PASSED; 403 unselected course |
| GET `/admin/assignments` | M | query page? | 200 paginated Assignment[] | 422 invalid page |
| GET `/admin/assignments/{assignment}` | M | none | 200 Assignment | common |
| POST `/admin/assignments` | M | course_id, title, submission_requirements, max_marks?, location, deadline; validate below | 201 Assignment | 422 invalid fields; 409 lifecycle conflict |
| PATCH `/admin/assignments/{assignment}` | M | nonempty subset of create fields; validate merged values | 200 Assignment | 422 invalid fields; 409 concurrent conflict |
| DELETE `/admin/assignments/{assignment}` | M | none | 204 | 409 concurrent conflict |
| GET `/admin/assignments/{assignment}/students` | M | query page? | 200 paginated StudentStatus[] | common |

## 5. Business rules and integration

Create/update: course exists via Courses service; title/location nonblank strings max 255; submission_requirements nonblank text within storage limit; max_marks null or integer 0–65535; deadline ISO 8601 with offset, normalized to UTC. Require a strictly future value on creation or deadline change. Example POST body: `{"course_id":"5","title":"ERD","submission_requirements":"Submit at lab","max_marks":20,"location":"Lab 2","deadline":"2026-12-10T10:00:00Z"}`. Example status response: `{"data":{"id":"7","course_id":"5","title":"ERD","submission_requirements":"Submit at lab","max_marks":20,"location":"Lab 2","deadline":"2026-12-10T10:00:00Z","created_at":"2026-11-26T08:00:00Z","updated_at":"2026-11-26T08:00:00Z","status":"submitted","submitted_at":"2026-11-27T08:00:00Z"}}`.

Only persisted selected courses grant access, even if schedule is incomplete. Expired assignments remain visible. Default group by course and nearest deadline first; explicit global sort uses null marks last in either direction, ID tie-breaker. Status changes before deadline only; repeat same status is a no-op, do not replace original submitted_at. Scheduler and read projection must agree on missed status even if job delayed; lazy status creation is required, preserve existing records across course drop/re-add. Lock assignment and coordinate eligibility and status changes with schedule mutations. On deadline extension missed returns to not_submitted if new deadline is future. Retain submitted records. Reject a deadline change to an instant at or before authoritative server time. Course correction retains existing statuses and suppresses notification for correction; mixed course+other edits recipient behavior requires reconciliation. Create/update/delete notify eligible students per PRD; capture deletion recipient context before delete. Audit same transaction; no student status audit. No admin submission mutation. Statistics field mapping and sorting UI remain integration checks.

## 6. Verification checklist

Test past deadlines, boundary at deadline, deadline edits vs scheduler, lost access and re-add, null marks ordering, concurrent status updates, course correction, deletion cascade, audit rollback, and student isolation.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.

## Implementation planning alignment — 2026-12-02

New or changed deadlines must be strictly future by authoritative server time. At or after the deadline, an eligible missing or unsubmitted status is effectively missed. Before the deadline, a missing status is not_submitted. Persist explicit student actions as needed without eager rows. Future extensions restore eligible missed statuses to not_submitted and retain explicit submissions. Recheck the current deadline under lock for writes, use a consistent clock for listings and statistics, and review existing-row scheduler semantics before implementation (D08).

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
