# SIM Platform — Exams API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Exams_PRD.md; SIM_Exams_Database_Design.md; SIM_Database_Review.md; SIM_User_Schedule_API_Design.md. No grades or exam administration.

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. No PRD or schema edits.

## 3. Response resources

Exam: id, course_id, type, date, start_time, end_time, location, topics (string[]), created_at, updated_at. No separate description, publication date or grades.

## 4. Endpoint contracts (7 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/exams` | S | query type? (quiz/midterm/final/practical_or_oral), direction? (asc/desc) | 200 Exam[] | 422 invalid filter |
| GET `/exams/{exam}` | S | none | 200 Exam | 403 unselected course; 404 expired exam |
| GET `/admin/exams` | M | query type?, direction?, page? | 200 paginated Exam[] | 422 invalid filters |
| GET `/admin/exams/{exam}` | M | none | 200 Exam | common |
| POST `/admin/exams` | M | course_id,type,date,start_time,end_time,location,topics; validate below | 201 Exam | 409 EXAM_CONFLICT; 422 invalid input |
| PATCH `/admin/exams/{exam}` | M | nonempty subset of create fields; validate merged data | 200 Exam | 409 EXAM_CONFLICT; 422 invalid input |
| DELETE `/admin/exams/{exam}` | M | none | 204 | 409 concurrent conflict |

## 5. Business rules and integration

Course exists; type allowlist as above; date valid YYYY-MM-DD; time HH:mm:ss, end strictly later on same date; location nonblank max 255; topics nonempty JSON list of nonblank strings. No separate title. Example: `{"course_id":"5","type":"quiz","date":"2026-12-10","start_time":"10:00:00","end_time":"11:00:00","location":"Lab 2","topics":["ERD"]}`. Response `{"data":{"id":"12","course_id":"5","type":"quiz","date":"2026-12-10","start_time":"10:00:00","end_time":"11:00:00","location":"Lab 2","topics":["ERD"],"created_at":"2026-11-26T08:00:00Z","updated_at":"2026-11-26T08:00:00Z"}}`.

Student access uses persisted course selections. Proposed chronological ascending default; expiry is at the Cairo end time; admins see expired records. Overlap same date iff A.start < B.end and B.start < A.end, same course or at least one shared enrolled student across courses. Exclude current exam on edit. Do not check weekly schedule or add exam validation to schedule confirmation. Serialize competing exam writes with stable locking target even when no exam exists, coordinate enrollment changes, recheck under lock. Error example `{"message":"Exam conflicts with an existing exam.","code":"EXAM_CONFLICT"}`; do not expose unrelated student identities. Audit writes same transaction; notifications after commit, capture recipients before deletion. On course change use the old-only/new/overlap audience rules of D09. Exact lock protocol and expiry boundary require implementation validation.

## 6. Verification checklist

Test same-course/shared-student overlap, adjacency, unrelated courses, concurrent inserts, past exam visibility, type filters, timezone/DST, rollback, notification recipients and authorization.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.

## Implementation planning alignment — 2026-12-02

An exam expires exactly at its end time. Hide expired exams from student listings and detail responses while retaining admin access until reset. On a course change, notify previous-only students of the change using a projection that excludes unauthorized details, notify the new course and send a single appropriate notification to students in both audiences. Recheck authorization at delivery (D09).

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
