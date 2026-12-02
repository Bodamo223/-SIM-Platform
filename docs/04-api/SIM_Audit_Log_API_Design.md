# SIM Platform — Administrative Audit Log API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Audit_Log_PRD.md; SIM_Audit_Log_Database_Design.md; SIM_Database_Review.md; Projects & Teams PRD (conflicting audit coverage).

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. No PRD or schema edits.

## 3. Response resources

AuditRecord: id, actor_id (nullable), actor_name, actor_student_id (string), actor_role, module, action, entity_type, entity_id, entity_name (nullable), old_values (object/null), new_values (object/null), created_at. All fields historical snapshots except nullable reference. No secrets.

## 4. Endpoint contracts (2 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/admin/audit-logs` | M | query actor_id?, module?, action?, date_from?, date_to?, page? | 200 paginated AuditRecord[] | 422 invalid filter/range |
| GET `/admin/audit-logs/{audit}` | M | none | 200 AuditRecord | 404 missing/expired record |

## 5. Business rules and integration

Actor_id positive integer, filter does not require current user existence. Module allowlist identity_access,courses,schedule_builder,assignments,exams,projects_teams,notifications; action allowlist create,update,delete,ban,unban,promote,demote,send,start,end,revoke. Dates valid YYYY-MM-DD in Cairo; inclusive dates converted to UTC half-open interval, date_from <= date_to. Sort created_at DESC,id DESC. Example `GET /api/v1/admin/audit-logs?module=assignments&action=update&page=1`. Example response `{"data":{"id":"1","actor_id":"4","actor_name":"Admin","actor_student_id":"<STUDENT_ID>","actor_role":"admin","module":"assignments","action":"update","entity_type":"assignment","entity_id":"7","entity_name":"ERD","old_values":{"max_marks":10},"new_values":{"max_marks":20},"created_at":"2026-11-26T08:00:00Z"}}`. No write/delete/export endpoints. Internal AuditLogService saves required record in same transaction; explicit snapshot allowlists exclude credentials, OTP, sessions, push secrets. Retention 365 days; preserve history after actor/entity deletion and term reset. Admin Dashboard reads filtered projection, not separate log. Project audit scope remains unresolved between PRDs. Actor filtering by historical name/ID for deleted actors is not specified; no additional filter assumed.

## 6. Verification checklist

Test admin/owner only, filters, snapshot correctness, null actor reference, rollback, retention, reset preservation and secret exclusion.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.

## Implementation planning alignment — 2026-12-02

D04 records only successful administrative project create, update, delete and leader changes. D05 uses update on ai_summary with safe before/after status and actor information for manual retry and withdrawal. Exclude automated AI and student team activity. Apply explicit allowlists and atomic audit writes. Preserve 365-day audit retention. D16 proposes 14 days for separate operational logs.

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.

## Implementation planning alignment — 2026-12-02

The existing audit_logs.module enum includes schedule_builder and has no SemesterManagement value. D01 changes ownership, and D04/D05 do not change that enum. Before enabling lifecycle audit producers, agree whether existing start/end records use the legacy serialized token with a SemesterManagement UI label or whether to approve an enum/API change. Preserve historical filters and snapshots. See OD-09.
