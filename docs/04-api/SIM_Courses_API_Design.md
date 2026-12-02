# SIM Platform — Courses API Design

Status: Contract baseline; implementation, security and frontend verification pending.
Base path: `/api/v1` | HTTPS | JSON except multipart uploads and binary PDF responses | Stateful Sanctum sessions.

## 1. Sources and scope

Reviewed the mounted `SIM_Documents/SIM_Courses_PRD.md` (including Approved AI Summary Update), `SIM_Documents/SIM_Courses_Database_Design.md`, `SIM_Schedule_Builder_PRD.md`, `SIM_Schedule_Builder_Database_Design.md`, `SIM_Database_Review.md`, `SIM_Detailed_Software_Architecture.md` and existing Identity & Access API conventions. Courses owns eight tables: six content tables plus regular schedule options and one-time changes. User Schedule owns enrollment and schedule validation. Audit Log owns administrative records. Revision applies the approved course_type and student list amendments; see companion revised PRD/schema.

The reviewed Courses and Schedule Builder PRDs use 13–21 confirmed credit hours. Course definitions cannot be deleted or deactivated. Earlier architecture wording differs; preserve the later detailed module rules for this contract and confirm version precedence before release. D03 removes course prerequisites entirely. Gemini summaries are generated per educational file, not per student; no student summary-generation endpoint.

## 2. Common contracts and authorization

- Every route requires an authenticated active account. `Student` means active student only; `Management` means active Admin or Owner; `Content access` means either management or a student whose persisted course selections include the target course. A previously confirmed but subsequently incomplete schedule retains its persisted course access. Unsubmitted edits do not change access. No course enrollment restriction applies to management.
- The catalog and regular option reads for schedule building are accessible to active students before confirmation, but reveal no protected educational content. Check parent-child relationships and authorization at every endpoint, including file delivery, summary access and view reporting. Use Policies, Form Requests, Services and Resources.
- Success: `{ "data": ... }` for JSON resources or collections; paginated lists use `data`, `links`, `meta`. `204` has no body. Binary PDF responses are exceptions to the JSON envelope. No request body for GET or DELETE routes in this document. Only documented query parameters and mutable fields are accepted.
- Common failure contract: `{"message":"...","code":"STABLE_CODE"}`; 422 includes field-level `errors` where applicable. Common statuses for all routes: 401 unauthenticated, 403 forbidden or banned, 404 missing/mismatched parent or target, 429 throttled, 500 unexpected error; 400 malformed request and 422 invalid parameters where applicable. The endpoint tables add operation-specific failures. CSRF applies to browser mutations; cookie/CORS details belong to Security Design.
- JSON keys snake_case; paths kebab-case; numeric IDs (JavaScript safe integer compatibility remains an integration check); UTC ISO 8601 timestamps. Academic DATE and TIME represent Africa/Cairo local civil time. PATCH changes supplied permitted fields only; reject unknown fields and empty updates. Never accept actor IDs, view timestamps, file paths, derived counts or schedule status from clients.
- Pagination on large management lists: proposed fixed 20/page, positive integer `page`, stable secondary ordering by ID. This is an API engineering choice, not an existing Courses PRD requirement. No export or content search endpoint.

## 3. Resource definitions

| Resource | Fields |
|---|---|
| Course | id, name, course_code, credit_hours, course_type |
| StudentCourse | Course plus lectures_count, sections_count |
| CourseListStatistics | courses_count, total_credit_hours, lectures_count, sections_count |
| AdminCourse | Course fields plus enrolled_students_count, created_at, updated_at |
| ContentItem | id, course_id, number, topic, has_file, file (nullable FileMetadata), has_summary, summary_status (management only, nullable) |
| FileMetadata | id, file_size (bytes), updated_at; no storage path |
| CourseContent | course (Course), lectures (ContentItem array), sections (ContentItem array) |
| EnrollmentStudent | id, name, student_id |
| Analytics | total_views, unique_viewers |
| Viewer | user_id, name, student_id, views_count, last_viewed_at |
| ScheduleOption | id, course_id, type, day, start_time, end_time, location |
| ScheduleChange | id, schedule_option_id, type, original_date, original_location, new_date, new_start_time, new_end_time, new_location, revoked_at |

All summary content is structured JSON validated against the eventual Gemini output schema; return `{data: <validated summary object>}` without exposing file paths, prompts, API keys or raw provider metadata. See AI Summary application schema draft 0.2 and server-owned metadata envelope. `has_summary` is a derived availability indicator, not a new database field or an execution status. Nullable file and exception fields use JSON null. IDs for lectures and sections are distinct namespaces: `contentType` below is strictly `lectures` or `sections`, never a dynamic arbitrary table name.

## 4. Course definitions and student access (5 routes)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/courses/catalog` | Student | none | 200 Course[] (all course definitions for builder) | common |
| GET `/courses` | Student | optional search (name/code, max 255), course_type (specialization/faculty/university) | 200 StudentCourse[] in data, statistics alongside data; persisted selections only | 422 invalid filter |
| GET `/courses/{course}/content` | Content access | none | 200 CourseContent | 403 unselected course |
| GET `/admin/courses` | Management | query page | 200 paginated AdminCourse[] | 422 invalid page |
| POST `/admin/courses` | Management | name, course_code, credit_hours, course_type | 201 AdminCourse | 422 invalid fields or duplicate code; 409 concurrent uniqueness conflict |

Additional course mutation (1 route):

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| PATCH `/admin/courses/{course}` | Management | name and/or course_code and/or credit_hours and/or course_type | 200 AdminCourse | 422 invalid fields or duplicate code; 409 concurrent conflict |

Course name: nonblank string max 255. Code: nonblank string max 50, globally unique using database collation. Credit hours: integer 0–255 (approved TINYINT UNSIGNED storage capacity; no new business maximum for an individual course). Course type is required on create and optional on PATCH; accept only specialization, faculty, university. No default and no stored all value. GET /courses statistics cover all persisted selections before filtering; return zero counts and empty data if no selections. Search is case-insensitive contains on name or code under database collation. Example response: `{"data":[],"statistics":{"courses_count":0,"total_credit_hours":0,"lectures_count":0,"sections_count":0}}`. Counts include all lecture/section records, not schedule options. Confirmed schedule total remains 13–21. New courses available immediately; no publish/deactivate/delete route. Catalog, selected and admin lists have proposed deterministic ordering by name then ID. Course content arrays ordered by number ascending. On credit change, coordinate revalidation with User Schedule in the same transaction, preserve selections, mark affected invalid schedules incomplete and notify affected students after commit. Do not directly update another module's tables. Record required administrative audit data within the transaction.

Example POST request:

```json
{"name":"Database Systems","course_code":"CS205","credit_hours":3,"course_type":"specialization"}
```

Example 201:

```json
{"data":{"id":"5","name":"Database Systems","course_code":"CS205","credit_hours":3,"course_type":"specialization","enrolled_students_count":0,"created_at":"2026-11-26T08:00:00Z","updated_at":"2026-11-26T08:00:00Z"}}
```

## 5. Lecture and section management (6 route templates)

Each `{contentType}` route serves both lecture and section collections through a constrained route parameter or two explicit registered paths. Use one approach consistently; template count is not necessarily the Laravel route:list count.

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| POST `/admin/courses/{course}/{contentType}` | Management | multipart: number, topic, file | 201 ContentItem | 422 invalid number/topic/type/file or conversion/compression failure; 409 duplicate number; 413 transport limit |
| PATCH `/admin/courses/{course}/{contentType}/{item}` | Management | number and/or topic | 200 ContentItem | 422 invalid input; 409 duplicate number |
| DELETE `/admin/courses/{course}/{contentType}/{item}` | Management | none | 204 | 409 conflicting concurrent mutation |
| POST `/admin/courses/{course}/{contentType}/{item}/file` | Management | multipart: file | 201 ContentItem | 409 FILE_ALREADY_EXISTS; 422 invalid file/processing failure; 413 transport limit |
| DELETE `/admin/courses/{course}/{contentType}/{item}/file` | Management | none | 204 | 404 missing file; 409 conflicting mutation |
| GET `/courses/{course}/{contentType}/{item}` | Content access | none | 200 ContentItem | 403 unselected course |

Number: integer 1–65535, unique per course and content type; deleted numbers reusable. Topic: nonblank string max 255. Initial creation requires a valid file. Only PDF/PPT/PPTX accepted after checking actual file type and safe parsing. Do not allow course_id/type changes in item PATCH. No direct replace route: delete existing file then upload. File-only deletion keeps the item, number, topic and existing historical views; content deletion removes views as well. Independent file deletion also invalidates/removes its AI summary so stale summaries are not exposed; this is a safety/consistency engineering decision from review, not a new feature.

Upload rules: original size evaluated before conversion, files above 10 MB must be compressed and rejected if still above limit; only final PDF retained. Exact MB byte convention, compression formats, PDF output limit and transport hard ceiling require implementation confirmation. Do not set the transport ceiling at 10 MB because it would prevent the required compression attempt. Conversion must finish successfully before publication and 201; bounded request duration or an explicitly approved asynchronous upload contract is needed if processing is slow. No upload-status table is assumed. Stage file, validate, commit item/metadata/audit atomically, clean temporary files on failure; schedule physical cleanup after commit with retries. Generate Gemini summary only after valid file publication; guard against stale jobs and term reset, using source file identity and active term context. AI failure does not invalidate the PDF by default (engineering proposal; confirm UX). No raw PPT download.

Example multipart form fields: `number=1`, `topic=Relational model`, `file=<binary>`.

Example 201:

```json
{"data":{"id":"12","course_id":"5","number":1,"topic":"Relational model","has_file":true,"file":{"id":"43","file_size":829144,"updated_at":"2026-11-26T08:00:00Z"},"has_summary":false}}
```

## 6. PDF delivery, view tracking and summaries (4 route templates)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/courses/{course}/{contentType}/{item}/file/view` | Content access | none; optional HTTP Range | 200 application/pdf inline, or 206 partial content | 404 FILE_NOT_AVAILABLE; 416 invalid range if range support enabled |
| GET `/courses/{course}/{contentType}/{item}/file/download` | Content access | none | 200 application/pdf attachment | 404 FILE_NOT_AVAILABLE |
| POST `/courses/{course}/{contentType}/{item}/views` | Content access | file_id, viewer_open_id (proposed UUID per successful opening) | 201 `{data:{id,created_at}}`; 200 same result for recognized retry | 404 FILE_NOT_AVAILABLE; 409 STALE_FILE; 422 invalid report |
| GET `/courses/{course}/{contentType}/{item}/summary` | Content access | none | 200 validated summary JSON envelope | 404 SUMMARY_NOT_AVAILABLE |

Use protected controller delivery or an equivalently authorized mechanism. Never return permanent public storage URLs. Set appropriate private cache policy and safe Content-Disposition. Recheck access for each range request; range support to be verified with the existing PDF viewer. Direct download, preview request failure and range fetches do not increment counts. React reports exactly one successful viewer opening after successful display, including management previews. Reload/reopen legitimately counts again. Server derives user/time from session, validates current file ID and course selection. `viewer_open_id` is a proposed short-lived Redis deduplication key scoped to user/item/file, not a new SQL column; ensure atomic deduplication and DB-write recovery, or revise this contract before implementation. Client reporting cannot prove actual display against a malicious client; rate-limit and test retry behavior. Do not pretend perfect view integrity. Summary read is a proposed retrieval route supporting the approved AI feature; student-facing availability remains derived from the current ready record. Missing summaries return 404 without leaking provider failures; no student-triggered regeneration route.

## 7. Enrollment and analytics (4 route templates)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/admin/courses/{course}/students` | Management | query search?, page? | 200 paginated EnrollmentStudent[] | 422 invalid query |
| GET `/admin/courses/{course}/analytics` | Management | none | 200 Analytics | common |
| GET `/admin/courses/{course}/{contentType}/{item}/analytics` | Management | none | 200 Analytics | common |
| GET `/admin/courses/{course}/{contentType}/{item}/analytics/viewers` | Management | query page? | 200 paginated Viewer[] | 422 invalid page |

Enrollment count included in AdminCourse; list comes from User Schedule service, never direct membership writes. Search contains name or Student ID; proposed max 255 characters, pagination 20, stable name/ID ordering. Include persisted incomplete selections. Content totals COUNT(*) and distinct user IDs; course totals combine lecture and section views and deduplicate accounts across content types. Per-item viewer grouping includes Admin/Owner, uses current account name/Student ID, count and latest view timestamp. Proposed viewer ordering latest view descending then user ID. No course-level viewer-details endpoint unless later required; PRD explicitly describes individual details per content. Hard deletion removes views and therefore historical contributions from course totals (schema consequence). File-only removal preserves existing views; verify this behavior against analytics UI. No CSV/Excel export.

Example analytics response:

```json
{"data":{"total_views":120,"unique_viewers":43}}
```

## 8. Weekly schedule options (4 routes)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/courses/{course}/schedule-options` | Student or Management | query type? | 200 ScheduleOption[] | 422 invalid type |
| POST `/admin/courses/{course}/schedule-options` | Management | type, day, start_time, end_time, location | 201 ScheduleOption | 422 invalid fields |
| PATCH `/admin/courses/{course}/schedule-options/{option}` | Management | day and/or start_time and/or end_time and/or location | 200 ScheduleOption | 422 invalid interval; 409 concurrent conflict |
| DELETE `/admin/courses/{course}/schedule-options/{option}` | Management | none | 204 | 409 concurrent conflict |

Type lecture/section; day saturday–thursday; HH:mm:ss valid time-of-day, end later than start (no overnight option); nonblank location max 255. Validate merged PATCH fields. Course and type immutable in proposed API to prevent invalidating semantic identity; PRD does not explicitly settle changing type, so confirm before release. No option capacity or mandatory global option conflict rule. Proposed ordering day in academic week order, start time, ID. Edit/delete coordinates revalidation/invalidation in User Schedule and audit in same transaction, notify affected students after commit. Deletion clears selected references, retains selected course and marks incomplete; no administrative replacement selection. Students read options for any catalog course during building. Student-facing exception display belongs to User Schedule API, not the builder's regular options.

## 9. One-time schedule changes (4 routes)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/admin/courses/{course}/schedule-options/{option}/changes` | Management | none | 200 ScheduleChange[] | common |
| POST `/admin/courses/{course}/schedule-options/{option}/changes` | Management | type, original_date, conditional new fields | 201 ScheduleChange | 422 invalid occurrence/type fields; 409 concurrency conflict |
| PATCH `/admin/courses/{course}/schedule-options/{option}/changes/{change}` | Management | permitted original_date/type/new fields | 200 ScheduleChange | 422 invalid merged values; 409 CHANGE_REVOKED or concurrent conflict |
| POST `/admin/courses/{course}/schedule-options/{option}/changes/{change}/revoke` | Management | none | 200 ScheduleChange | 409 CHANGE_ALREADY_REVOKED |

Original_date is the local date of the regular occurrence, must match option weekday; original_location captured server-side and kept as historical snapshot. `cancelled`: no new fields; `rescheduled`: new_date/new_start_time/new_end_time required, new_location null; `location_changed`: new_location required, all other new fields null. Follow approved DB CHECK rules. Use YYYY-MM-DD, time-of-day and end later than start, nonblank location max 255. PATCH type changes must clear irrelevant fields, then validate full state. Proposed edit/revoke of active records only; no hard-delete endpoint. Revocation sets revoked_at, restores original occurrence subject to base option still existing. Regular option itself remains unchanged. Proposed admin list order original_date then ID; history scope includes revoked records while parent survives. PRD permits notifications on create/edit/revoke and temporary conflicts, but precise allowed dates still require review. Allow one active exception per original option/date. Revoke before replacing and reject concurrent duplicates. Parent deletion cascades exception records per schema. No change to student selections for temporary conflicts. Notify after commit.

Example POST:

```json
{"type":"rescheduled","original_date":"2026-12-06","new_date":"2026-12-07","new_start_time":"10:00:00","new_end_time":"12:00:00"}
```

## 10. Consistency, audit, events and routing

- Keep Routes in `app/Modules/Courses/routes.php`, loaded once by `routes/api.php` under v1. Register literal `/courses/catalog` before parameterized course routes; constrain IDs and contentType. Use native session and active-account middleware, management authorization and resource Policies.
- Coordinate course and option writes with User Schedule services, lock in a consistent order, revalidate inside transaction. Use unique course code and content number constraints as final guards; handle duplicate key races. Do not dispatch an event after rollback; audit required successful administrative operations atomically. Course create/update and timetable audits follow the later Audit Log design; reconcile source scope before implementation. No separate audit list in Courses: use Audit Log API.
- Dispatch approved notifications for credit/option invalidation and one-time changes. Courses PRD does not establish general new lecture/upload notifications, so do not add them. Use after-commit dispatch, bounded retries and recovery for external actions. No duplicate notifications on retries. Do not allow ended-term jobs to recreate content. Secure file storage and Gemini credentials; never expose paths or secrets.
- No new permission, business table, course deletion, manual enrollment, student-generated summary, file history, or term lifecycle endpoint is introduced. Course definitions retained at reset under current detailed Courses PRD; destructive reset boundary remains a cross-module review item.

## 11. Review checklist and remaining gates

Test catalog vs selected content access; no selection and incomplete selection; cross-parent ID tampering; Admin/Owner access; banned/guest denial; uniqueness and number ordering; zero hours and credit invalidation; initial file requirement; compression and conversion failure; delete/upload lifecycle; stale summary job; PDF authorization on every range; download vs successful display; repeated view reports; distinct viewers across content; account deletion; enrollment refresh; option edit/delete and invalidation; all exception payloads and revocation; temporary conflict notification; audit rollback; term reset and concurrency. Test actual migrations and PHP/React integration. No implementation, runtime tests or frontend source inspection performed here.

Pending decisions: canonical source versions, exact Gemini summary schema and UI, upload processing/size transport constraints, reliable view deduplication, one-time exception overlap and date rules, timetable locking, audit scope, pagination/UI alignment and lifecycle recovery. These are explicitly not claimed as finalized behavior. Only explicitly approved amendments are applied in this revision; other requirements remain unchanged.

## 12. Route inventory

6 course definition/content routes + 6 content management/detail templates + 4 PDF/view/summary templates + 4 analytics/enrollment templates + 4 weekly option routes + 4 exception routes = 28 baseline method/path templates. Ten templates contain `{contentType}` (six in section 5, four in section 6), plus two analytics templates in section 7: 12 total. A constrained shared route per template yields 28 baseline registered business routes; explicit separate lecture and section routes yield 40. Count does not include framework infrastructure, User Schedule, Audit Log or semester endpoints.


## AI administration — revision 0.2
Existing GET summary remains 200 `{data: {metadata: {...}, ...validated_payload}}` when current and ready; otherwise 404 SUMMARY_NOT_AVAILABLE. Metadata is generated by Laravel; includes schema_version, prompt_version, model_name, source_file_id, source_version, source_page_count, generated_at. Private no-store. ContentItem has_summary derives from current ready metadata and storage availability. Management reads additionally expose summary_status (nullable), next_attempt_at, attempt_count and safe last_error_code; never raw provider content.

| Method/path | Authorization | Success | Failure |
|---|---|---|---|
| POST `/admin/courses/{course}/{contentType}/{item}/summary/retry` | Admin/Owner | 202 safe summary state | 409 not failed/current, 429 manual cap, 403 prohibited processing |
| POST `/admin/courses/{course}/{contentType}/{item}/summary/withdraw` | Admin/Owner | 200 failed state | 409 not ready/current |

Both accept empty body; check parent and current file under lock, audit successful state changes in same DB transaction, enqueue after commit for retry, clear ready metadata and schedule cleanup after commit for withdrawal. Retry one manual operation per file per Pacific day, max three generation attempts per operation, shared quota enforced by worker; no bypass. Withdraw sets error SUMMARY_WITHDRAWN. Preserve delete/upload replacement and existing PDF endpoints. New total 30 Courses method/path templates, 131 platform templates assuming unchanged other modules; no Laravel runtime route verification yet.

## Implementation planning alignment — 2026-12-02

D03 removes course prerequisites entirely. D11 allows one active exception per original option/date and requires revocation before replacement. Temporary conflicts notify without changing selections or completeness. D13 records successful PDF display reported by the frontend and suppresses duplicate student/content events within 30 minutes. D15 publishes only after successful validation, conversion, compression and storage. AI pending or failure does not gate PDF delivery. Apply D05 and D22 to manual summary actions and verify D17/D18/D20 before activation.

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
