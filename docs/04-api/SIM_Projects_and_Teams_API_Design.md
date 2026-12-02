# SIM Platform — Projects & Teams API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Projects_and_Teams_PRD.md; SIM_Projects_and_Teams_Database_Design.md; SIM_Audit_Log_PRD.md; SIM_Database_Review.md. No project titles, deadlines, marks or uploads.

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. Approved all-team listing amendment is reflected in the companion PRD; no project schema changes.

## 3. Response resources

Project: id, course_id, created_at, updated_at. Person: user_id, name, student_id only where authorized (administrative monitoring; student visibility limited to necessary name/ID for team interaction). Team: id, project_id, leader (Person), name derived from leader, max_members, member_count, available_slots, created_at, updated_at. TeamDetail: Team plus members (Person[] with joined_at). Invitation: id, team_id, invited_user (Person), created_at. JoinRequest: id, team_id, requesting_user (Person), created_at. ProjectState: Project plus course (id, name, course_code, credit_hours, course_type) and my_team (Team or null). Management project lists include the same course projection, without my_team. No stored derived names/counts.

## 4. Endpoint contracts (25 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/projects` | S | none | 200 ProjectState[] | common |
| GET `/projects/{project}/teams` | S | query page?; list all teams including full teams; optional availability filter is not required | 200 paginated Team[] | 403 unselected course |
| GET `/projects/{project}/teams/{team}` | S | team belongs to project; eligible course; member or team with vacancy | 200 TeamDetail (limited member projection) | 403 forbidden |
| POST `/projects/{project}/teams` | S | max_members integer 1–65535 | 201 TeamDetail | 409 ALREADY_IN_TEAM |
| POST `/projects/{project}/teams/{team}/leave` | S | none; current member | 204 | 409 NOT_TEAM_MEMBER |
| DELETE `/projects/{project}/teams/{team}` | S current leader | none | 204 | 403 not leader |
| DELETE `/projects/{project}/teams/{team}/members/{user}` | S current leader | target current member other than leader | 204 | 409 NOT_TEAM_MEMBER; 403 self removal |
| GET `/projects/{project}/eligible-students` | S current leader | query page?; eligible course students not in a team | 200 paginated Person[] (limited projection) | 403 not leader |
| POST `/projects/{project}/teams/{team}/invitations` | S current leader | user_id eligible target, not self | 201 Invitation | 409 DUPLICATE_INVITATION or TEAM_FULL or ALREADY_IN_TEAM |
| GET `/projects/{project}/invitations` | S | none; own pending invitations | 200 Invitation[] | common |
| POST `/projects/{project}/invitations/{invitation}/accept` | S invited user | none | 200 TeamDetail | 409 TEAM_FULL or ALREADY_IN_TEAM |
| POST `/projects/{project}/invitations/{invitation}/reject` | S invited user | none | 204 | 409 already resolved |
| POST `/projects/{project}/teams/{team}/join-requests` | S | none; eligible requester | 201 JoinRequest | 409 TEAM_FULL or ALREADY_IN_TEAM or DUPLICATE_REQUEST |
| GET `/projects/{project}/teams/{team}/join-requests` | S current leader | none | 200 JoinRequest[] | 403 not leader |
| POST `/projects/{project}/teams/{team}/join-requests/{request}/accept` | S current leader | none | 200 TeamDetail | 409 TEAM_FULL or ALREADY_IN_TEAM |
| POST `/projects/{project}/teams/{team}/join-requests/{request}/reject` | S current leader | none | 204 | 403 not leader |
| GET `/admin/projects` | M | query page? | 200 paginated Project[] | common |
| POST `/admin/projects` | M | course_id exists and unique per term | 201 Project | 409 PROJECT_ALREADY_EXISTS |
| PATCH `/admin/projects/{project}` | M | course_id exists and unique; see unresolved reassignment policy | 200 Project | 409 PROJECT_ALREADY_EXISTS or PROJECT_REASSIGNMENT_UNRESOLVED |
| DELETE `/admin/projects/{project}` | M | none | 204 | 409 concurrent conflict |
| GET `/admin/projects/{project}/teams` | M | query page? | 200 paginated Team[] | common |
| GET `/admin/projects/{project}/teams/{team}` | M | none | 200 TeamDetail | common |
| GET `/admin/projects/{project}/teams/{team}/invitations` | M | none | 200 Invitation[] | common |
| GET `/admin/projects/{project}/teams/{team}/join-requests` | M | none | 200 JoinRequest[] | common |
| PATCH `/admin/projects/{project}/teams/{team}/leader` | M | user_id must be existing member | 200 TeamDetail | 409 NOT_TEAM_MEMBER |

## 5. Business rules and integration

Example team create `{"max_members":5}`. Example response `{"data":{"id":"3","project_id":"2","leader":{"user_id":"9","name":"Ahmed"},"name":"Ahmed","max_members":5,"member_count":1,"available_slots":4,"members":[{"user_id":"9","name":"Ahmed","joined_at":"2026-11-26T08:00:00Z"}],"created_at":"2026-11-26T08:00:00Z","updated_at":"2026-11-26T08:00:00Z"}}`. All nested IDs must match parent. No admin membership mutations or student leader reassignment. Create team and creator membership atomically. All capacity/leader/member operations lock stable rows and recheck enrollment, role, pending record, capacity and membership uniqueness; delete accepted/rejected pending row in same transaction. Joining cancels other same-project pending invitations and join requests. Oldest remaining member by created_at then id becomes leader on departure; empty team deleted. Project deletion cleans dependents. Course removal/account deletion triggers owner service cleanup. Project course reassignment with existing teams is not defined: route contract provisional, do not implement mutation until policy reconciled. Eligible-student discovery and team detail visibility are proposed projections supporting approved interaction; confirm privacy and UI scope. Invitation creation capacity check proposed; acceptance always rechecks. Notify only PRD events after commit. Audit administrative project CRUD and administrative leader changes on success. No public history of resolved invitations or requests.

## 6. Verification checklist

Test nested IDs, cross-course access, leader authorization, duplicate pending records, simultaneous last-slot acceptance, simultaneous join across teams, leader replacement, empty-team deletion, membership cleanup, and admin limits.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.

## Implementation planning alignment — 2026-12-02

Successful membership cancels all other pending invitations and join requests for that student in the same project. Students may request again after leaving and rechecking eligibility. No time-based expiration. Upcoming work must confirm how the pending-only contract represents cancellation and stale concurrent accepts before enabling it. No new status, table or endpoint is approved. Audit only successful administrative project create/update/delete and leader reassignment. Student actions and automatic succession stay outside the Administrative Audit Log (D04/D10).

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
