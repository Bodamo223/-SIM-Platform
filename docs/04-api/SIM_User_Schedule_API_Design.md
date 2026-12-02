# SIM Platform — User Schedule API Design

Status: Proposed API contracts under Owner delegation; implementation verification pending.
Base URL: `/api/v1`. Backend: Laravel; client: React; MySQL; Redis sessions.

## 1. Sources and scope

Reviewed `SIM_Schedule_Builder_PRD.md`, `SIM_Schedule_Builder_Database_Design.md`, `SIM_Courses_API_Design.md`, and `SIM_Detailed_Software_Architecture.md`. This document covers personal schedule retrieval and confirmation, administrative monitoring and proposed semester lifecycle routes. It does not change the PRDs or schema. Courses owns regular options and exceptions; no duplicate mutation endpoints are introduced.

## 2. Common contract

All routes require an authenticated active account. Student routes require the student role and derive user ID from the session. Management means Admin or Owner; lifecycle mutations require Owner. Use policies, form requests, services and resources. Cookie authentication and CSRF protection follow the common security design. All paths below omit `/api/v1`.

JSON keys use snake_case. Success responses use `{ "data": ... }`; paginated responses include `data`, `links`, `meta`. UTC timestamps use ISO 8601; dates and weekly times are Cairo local civil time. GET requests have no body. Reject undocumented mutable fields. Numeric IDs are positive integers (JS safe-integer compatibility remains an integration check). Common errors: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing target, 422 validation, 429 throttled, 500 unexpected error. Specific conflicts return 409. Error envelope: `{"message":"...","code":"STABLE_CODE"}` with `errors` for field-level validation where applicable. Never expose internal exceptions or storage details.

## 3. Resources

| Resource | Fields |
|---|---|
| Course | id, name, course_code, credit_hours, course_type |
| ScheduleOption | id, course_id, type, day, start_time, end_time, location (same as Courses API) |
| Selection | course (Course), lecture_option (ScheduleOption or null), section_option (ScheduleOption or null) |
| Schedule | id, status (complete/incomplete), total_credit_hours, selections (Selection[]), created_at, updated_at |
| ScheduleState | semester_id (nullable), schedule (Schedule or null) |
| Occurrence | course_id, course_name, option_id, type, original_date, date, start_time, end_time, location, change_type (nullable), cancelled (boolean) |
| StudentScheduleSummary | student_id (institutional string), user_id, name, schedule_id, status, total_credit_hours |
| Semester | id, number (1 or 2), started_at, ended_at (nullable) |

Resource names are API design choices. Totals are computed, not stored. No schedule is represented by null, not a fabricated incomplete record. Nullable options occur only in persisted invalidated schedules. Occurrence fields are derived, not new tables. Cancelled occurrences remain visibly marked, rather than presented as ordinary meetings. Historical exceptions are not exposed to students as a separate history. No full history snapshots are created.

## 4. Student API (3 routes)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/schedule` | Student | none | 200 ScheduleState | common |
| POST `/schedule/confirm` | Student | semester_id, selections[] | 201 ScheduleState on first confirmation; 200 on reconfirmation | 422 invalid selections, hours, overlaps; 409 NO_ACTIVE_SEMESTER, SEMESTER_CHANGED, SCHEDULE_OPTIONS_CHANGED or concurrent conflict |
| GET `/schedule/weekly` | Student | week_start, optional day | 200 WeeklySchedule | 422 invalid date/day; 409 NO_CONFIRMED_SCHEDULE or NO_ACTIVE_SEMESTER |

### GET /schedule

Returns the persisted selection state, including incomplete schedules, with the current term ID. Before first confirmation return `{"data":{"semester_id":"8","schedule":null}}`. With no active term return both values null. React directs the student to Build Schedule when appropriate. No draft is created by reading. Only the session user's data is returned.

### POST /schedule/confirm

Full desired selection set, not a partial update. Request:

```json
{"semester_id":"8","selections":[{"course_id":"5","lecture_option_id":"21","section_option_id":"22"},{"course_id":"6","lecture_option_id":"31","section_option_id":"32"},{"course_id":"7","lecture_option_id":"41","section_option_id":"42"},{"course_id":"8","lecture_option_id":"51","section_option_id":"52"},{"course_id":"9","lecture_option_id":"61","section_option_id":"62"}]}
```

Example IDs are illustrative; success assumes current courses total 13–21 hours and all intervals are valid. Validation: semester_id positive integer matching active term; selections required nonempty array; each item contains exactly three positive integer IDs; course_id distinct; course exists; both options exist, belong to that course, and have respectively lecture and section types. Recalculate current credit total (13–21 inclusive, zero-credit courses allowed); compare all weekly intervals on the same day using start A < end B and start B < end A. Adjacent intervals allowed. No Friday regular option, prerequisite enforcement, capacity restriction or exam conflict validation. Do not accept client totals, status, timestamps or user_id. UI enforces add/drop limits during editing, but backend validates final submitted set.

Example success resource shape (abbreviated selections for readability, not a literal valid confirmation payload):

```json
{"data":{"semester_id":"8","schedule":{"id":"19","status":"complete","total_credit_hours":15,"selections":[],"created_at":"2026-11-26T08:00:00Z","updated_at":"2026-11-26T08:00:00Z"}}}
```

Actual success includes every persisted Selection; the empty example array is only a placeholder. Validation failure example:

```json
{"message":"Schedule contains overlapping weekly options.","code":"SCHEDULE_CONFLICT","errors":{"selections":["Selected lecture and section times overlap."]}}
```

Atomic persistence: lock the stable student identity even on first confirmation; coordinate with lifecycle and course/option writers using a consistent lock protocol; validate current values under locks; create/update schedule and selections; record confirmation timestamp and relevant modification history; coordinate required membership cleanup for removed courses via owning service; commit. Any failure preserves previous effective schedule (unless independently invalidated by administration). Course access changes only when new selections commit. An incomplete persisted schedule retains selected-course access. No automatic changes from temporary conflicts. Notify relevant recipients only according to existing module requirements; no new student confirmation notification requirement. No administrative audit record for student self-confirmation. Concurrent reconfirmations must serialize; stale edit overwrite policy is not finalized, so no optimistic version column is assumed. No automatic network retry of POST unless outcome is reconciled; successful reconfirmations each have history.

### GET /schedule/weekly

Required `week_start` ISO date YYYY-MM-DD, must be Saturday in Cairo. Optional `day`: saturday, sunday, monday, tuesday, wednesday, thursday, friday. Friday may contain a rescheduled occurrence if permitted by Courses exception rules; no regular Friday option. Week is seven calendar days starting Saturday. Validate date and enum; do not take student ID. Return `{data:{week_start,week_end,status,occurrences}}` with Occurrence array ordered by date, start time, option ID. Include base occurrences of valid persisted selections, substitute active changes at their original occurrence, omit original meeting for rescheduling and place moved occurrence on destination date (including cross-week moves); mark cancelled occurrence; restore regular occurrence when revoked. Return empty array for an empty filtered day. Null options are omitted from occurrences; incomplete status remains visible. No exams/quizzes. Current/upcoming exception visibility follows PRD; historical exception behavior for past requested weeks is not approved, so past-week UI and contract must be reconciled before exposing it. Temporary conflicts do not invalidate persisted selections. No active semester/no schedule yields specified 409. Week parameter and error choices are engineering proposals for existing display behavior.

## 5. Reuse Courses API (not counted)

`GET /courses/catalog` provides all available definitions before schedule confirmation. `GET /courses/{course}/schedule-options?type=lecture` (or section; omit type for both) provides selectable weekly options. No duplicate builder catalog route. Administrative create/edit/delete options and create/edit/revoke one-time changes remain exclusively in Courses API. Revalidation uses internal User Schedule services, not client HTTP calls. Do not expose protected educational content through builder endpoints.

## 6. Administrative monitoring (2 routes)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/admin/student-schedules` | Management | optional search, page | 200 paginated StudentScheduleSummary[] | 422 invalid search/page |
| GET `/admin/student-schedules/{user}` | Management | positive integer user path ID | 200 `{data:{student:{user_id,name,student_id},schedule:Schedule or null}}` | 404 missing student |

Search matches student name or institutional Student ID; proposed contains matching, trimmed string max 255; page positive integer, fixed 20/page proposed; stable order by schedule updated_at DESC then ID DESC. List contains persisted schedules only (complete or incomplete); no schedule can be inspected via detail by student user ID, returning null rather than inventing a record. Administrative filters beyond search not introduced here; dashboard incomplete counts may use internal query services. Detail exposes selected courses, options, derived total and status. Admin/Owner cannot change a student's selections. No write, delete, draft, history-browsing or export routes. Management authorization enforced on server, not merely UI.

## 7. SemesterManagement lifecycle (3 existing design templates)

SemesterManagement owns these three existing templates. The OTP proof is issued through IdentityAccess. No table or endpoint is added.

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/owner/semesters/current` | Owner | none | 200 Semester or null | common |
| POST `/owner/semesters` | Owner | number, verification_token | 201 Semester | 422 number not 1 or 2; 409 SEMESTER_ALREADY_ACTIVE |
| POST `/owner/semesters/{semester}/end` | Owner | verification_token | 200 ended Semester | 404 missing semester; 409 SEMESTER_NOT_ACTIVE or RESET_IN_PROGRESS |

Start request `{"number":1,"verification_token":"opaque"}`. Server sets started_at; ended_at null. End uses the explicit active semester ID to avoid resetting a different term following a stale request. Server sets ended_at; no client timestamps. Only terms 1 and 2; no summer. Completed rows are permanently retained. No extra sequence requirement or history list is approved. Both operations serialize through a stable lifecycle guard (including when no row exists), reject stale operations, and record required Audit Log in the same transaction. Example success:

```json
{"data":{"id":"8","number":1,"started_at":"2026-09-20T07:00:00Z","ended_at":"2027-01-20T10:00:00Z"}}
```

End coordinates current-term cleanup through module services, in dependency-safe order, in one database transaction where feasible; no success response until DB reset commits. Physical file deletion follows commit with recovery. Block competing term writes and stale jobs using the same lifecycle protocol and active term identity. Users must rebuild schedules next term. Database Review recommends retaining identity data/lookups, courses, ban/audit history, notification preferences/subscriptions and unexpired nonacademic notifications while removing term operational data. The scope is governed by BASELINE_RULES. Verify owning-module cleanup and fencing before enabling destructive execution. No background reset/status API is assumed; if request duration proves unacceptable, review asynchronous contract before implementing. No changes to existing retention decisions.

## 8. Internal integration and transaction rules

- Courses regular option deletion clears selected references and marks affected schedules incomplete; option edits revalidate affected schedules, invalidating only conflicting selections as required; credit changes revalidate totals. Coordinate updates and history in the mutation transaction, not merely via FK SET NULL. Required notifications after commit. Exact selection invalidation precedence for multiple conflicts must follow PRD interpretation and tests.
- One-time changes do not alter base selections or status; only display/notification logic responds. Revocation restores regular occurrence. One active exception per original option/date. The previous exception must be revoked before replacement.
- User Schedule is authoritative for persisted course IDs, including incomplete schedules; other modules call public service methods. No direct access to another module's private tables. Schedule course removals preserve assignment submission history and trigger required team membership cleanup; do not add exam conflict validation to confirmation.
- Confirmation history is immutable timestamp-only; modification history action/source/before-after JSON follows schema. No history endpoints required by PRD. Exact JSON schema and initial course-add history interpretation remain implementation review items.
- Account deletion invokes owning service in coordinated transaction; cascade selections and histories; no independent student schedule-delete endpoint.
- Keep system timestamps UTC and academic dates/times Cairo-local. Test boundary and DST cases. Locking protocol must cover schedule/option/course/account changes and term reset; avoid external calls during transactions. Use bounded deadlock retries. After-commit delivery still requires recovery for failure and duplicate execution.

## 9. Laravel organization

Register `app/Modules/UserSchedule/routes.php` from `routes/api.php` under `v1`, using Sanctum session authentication and policies. Proposed controllers: ScheduleController (show, confirm, weekly), StudentScheduleController (index, show), lifecycle controllers registered from SemesterManagement. Use ScheduleService and relevant query/validation services, Eloquent models, Form Requests, Resources. No repository, DTO or action layers required. Courses routes stay in Courses. Route registration is illustrative, not implemented.

## 10. Test requirements

- Role/access matrix, banned accounts, identity spoofing, invalid IDs, request shape and response envelopes.
- No schedule before confirmation; first confirmation/reconfirmation, invalid update rollback, one persisted schedule per user; 13/21 accepted, 12/22 rejected, zero-credit courses; duplicate course, wrong option type/course, missing options, overlap vs adjacency, Friday regular options; no prerequisite or exam validation.
- Concurrent first confirms, reconfirms, course credit and option edits/deletions, account deletion, term reset; consistent locks and current reads on MySQL; required history and rollback.
- Incomplete selection preservation, access retention, required notifications, replacement and reconfirmation; temporary exception conflict does not invalidate base schedule.
- Weekly filtering, cancellation, location change, revocation, moves across dates/weeks, Cairo date boundaries, multiple exception policy once resolved.
- Admin search by name/Student ID, stable pagination, no admin selection writes; Owner-only lifecycle; concurrent starts, stale end request, reset rollback, stale jobs, external cleanup recovery, retained data scope after reconciliation.

## 11. Route inventory and remaining decisions

3 student + 2 administrative monitoring + 3 SemesterManagement lifecycle = 8 method/path contracts; Courses reuse excluded. All specify method/path, authentication, authorization, input, validation, output and status codes through common and operation-specific rules. No OpenAPI schema or runtime tests executed. Remaining issues: exact reset and lock protocols, stale reconfirmation, exception history for past weeks, history JSON, integration with current React UI, security configuration. Proposed pagination, week parameter, response resource shape and route naming are engineering decisions, not new business requirements. Preserve original source files unchanged.

## Security amendment
Semester reset/end requires a fresh single-use `sensitive_operation` proof bound to `semester_end` and the active semester ID, obtained via Identity OTP routes. Consume once and recheck role, account state and auth_version in transaction. Semester start requires its own fresh single-use proof. Confirm action target binding without an existing term ID before enabling it (D07).

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
