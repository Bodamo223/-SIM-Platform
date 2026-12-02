# SIM Platform — Admin Dashboard API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Documents/SIM_Admin_Dashboard_PRD.md; SIM_Audit_Log_PRD.md; SIM_Projects_and_Teams_PRD.md; SIM_Database_Review.md; SIM_Data_Ownership.md. Dashboard owns no tables.

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. No PRD or schema edits.

## 3. Response resources

Statistics: total_students,active_students,banned_students,total_courses,total_assignments,total_exams,total_projects,total_teams. SearchResult: entity_type,entity_id,label (derived from owning resource), secondary_label (nullable), route parameters for existing authorized detail view. AttentionItem: type,entity_type,entity_id,reason, route parameters. UpcomingEvent: entity_type,entity_id,course_id,label,starts_at (exam) or deadline (assignment). RecentActivity: AuditRecord projection with snapshots; no separate activity table.

## 4. Endpoint contracts (5 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/admin/dashboard/statistics` | M | none | 200 Statistics | common |
| GET `/admin/dashboard/search` | M | query search required nonblank string max 255, page? | 200 paginated SearchResult[] | 422 invalid search |
| GET `/admin/dashboard/attention` | M | query page? | 200 paginated AttentionItem[] | common |
| GET `/admin/dashboard/upcoming` | M | query page? | 200 paginated UpcomingEvent[] | common |
| GET `/admin/dashboard/recent-activity` | M | query action?,actor_id?,date_from?,date_to?,page? | 200 paginated RecentActivity[] | 422 invalid filters |

## 5. Business rules and integration

Example stats `{"data":{"total_students":100,"active_students":95,"banned_students":5,"total_courses":12,"total_assignments":20,"total_exams":8,"total_projects":4,"total_teams":15}}`. Derive from module services; no notification counts or pending reviews. Search students by name/institutional ID; courses name/code; assignments title; exams and projects via course/type as applicable (no title fields). Search ranking proposed deterministic entity type then ID; confirm frontend expectations; no unrelated personal data. Attention types derived from current missing lecture/section, missing educational file, project without teams and incomplete schedules. No synthetic stored issue records. Upcoming exams not yet started and assignment deadlines in future, chronological; default horizon proposed no extra cutoff, paginate. Dashboard PRD mentions project deadlines but Projects PRD explicitly excludes them: omit pending reconciliation, no schema addition. Quick actions use existing module routes and frontend links, not new mutation endpoints. Recent activity uses audit service, excludes bans/unbans, filters create/update/delete and other operations only as approved dashboard scope (project/team coverage unresolved). Date filters same Cairo interval as audit API. Proposed independent section loading. Optional registration statistics not implemented as requirement; no exports. Cache only if measured need; never bypass policies.

## 6. Verification checklist

Test aggregate counts against owning modules, empty search, search privacy, attention disappears when resolved, upcoming ordering/timezone, audit filtering, deleted entity links, and admin/owner parity.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.


## AI summary alignment 0.2
Use Courses management resources and the two Courses retry/withdraw routes; no new Admin Dashboard endpoints or direct AI table writes.

## Implementation planning alignment — 2026-12-02

The Admin Dashboard remains read-only. Recent Activity reads approved project and manual AI audit through Audit Log. Apply the shared D14 identifier policy to each projection.

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
