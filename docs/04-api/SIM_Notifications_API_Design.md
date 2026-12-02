# SIM Platform — Notifications API Design

Status: proposed contracts under Owner delegation; implementation and integration verification pending.

## 1. Sources and scope

SIM_Notifications_PRD.md; SIM_Notifications_Database_Design.md; SIM_Identity_and_Access_API_Design.md; SIM_Database_Review.md.

## 2. Common contract

All paths are relative to `/api/v1`. Every route requires an authenticated active account. S = Student; M = Admin or Owner. Student identity is derived from the session. Apply Sanctum stateful authentication, CSRF protection for mutations, policies, Form Requests and API Resources. Authorize every target and nested relationship; never trust a client-supplied actor. GET has no body; query parameters are identified explicitly. IDs are positive integers; page is a positive integer; proposed page size 20 unless an approved module rule overrides it. Unknown mutable fields are rejected. JSON keys are snake_case. Success resources use `{ "data": ... }`; paginated collections also have `links` and `meta`; 204 has no body. Common failures for every route: 400 malformed request, 401 unauthenticated, 403 forbidden/banned, 404 missing or concealed target, 422 invalid input, 429 throttled, 500 unexpected error; 409 for state conflicts. Error body `{ "message": "...", "code": "STABLE_CODE" }`, with `errors` for validation. UTC timestamps use ISO 8601; academic local dates/times use Africa/Cairo. Read operations have no side effects except explicit read-status mutations. Use module services, transactions, constraints, and after-commit external delivery. Route names, proposed page sizes, resource projections and error codes are engineering choices, not new functional requirements. No PRD or schema edits.

## 3. Response resources

Notification: id, message, category, type, created_at, read_at (nullable, student only), group (today/yesterday/older, derived for student). AdminNotification: id,message,category,type,created_by (nullable),created_at,recipient_count,read_count,unread_count. Recipient: user_id, student_id, name, read_at, is_read. Counters: total,unread,read,today,this_week. Preference: push_enabled. Subscription result: id,expiration_time (nullable); never return keys or endpoint in ordinary responses.

## 4. Endpoint contracts (14 routes)

| Method and path | Access | Request / validation | Success response | Specific errors (in addition to common errors) |
|---|---|---|---|---|
| GET `/notifications` | S | query category?, page? | 200 paginated Notification[] | 422 invalid category/page |
| GET `/notifications/counters` | S | none | 200 Counters | common |
| POST `/notifications/{notification}/read` | S recipient | none | 200 Notification | 404 missing/deleted recipient |
| POST `/notifications/read-all` | S | none | 204 | common |
| DELETE `/notifications/{notification}` | S recipient | none | 204 | 404 missing/deleted recipient |
| GET `/notifications/preferences` | S | none | 200 Preference | common |
| PATCH `/notifications/preferences` | S | push_enabled required boolean | 200 Preference | 422 invalid boolean |
| POST `/notifications/push-subscriptions` | S | endpoint, keys.p256dh, keys.auth, expiration_time?; validate below | 201 Subscription result; 200 existing owned subscription | 409 SUBSCRIPTION_OWNERSHIP_CONFLICT |
| DELETE `/notifications/push-subscriptions/{subscription}` | S owner of subscription | none | 204 | 404 not owned |
| GET `/admin/notifications` | M | query page? | 200 paginated AdminNotification[] | common |
| GET `/admin/notifications/{notification}` | M | none | 200 AdminNotification | common |
| GET `/admin/notifications/{notification}/recipients` | M | query page? | 200 paginated Recipient[] | common |
| POST `/admin/notifications` | M | message, category, audience (all_students/course), course_id required for course only | 201 AdminNotification | 422 invalid target/category/message |
| DELETE `/admin/notifications/{notification}` | M | none | 204 | common |

## 5. Business rules and integration

Category allowlist: courses, schedule, assignments, exams, projects, announcements, account, system. Manual category selection policy is not explicitly specified; proposed category field restricted to approved values and confirm UI mapping. Message nonblank text within DB TEXT byte limit. No title, deep link, scheduled or individual targeting. Example `{"message":"Schedule announcement","category":"announcements","audience":"all_students"}`. Counters example `{"data":{"total":12,"unread":3,"read":9,"today":2,"this_week":5}}`. Admin recipient counts include student-hidden records. Student list and counters exclude hidden and expired records, newest first by created_at/id; group using Cairo dates. Opening drawer marks read via POST read; repeated read preserves original timestamp. Read-all applies to all visible unread notifications, not current page. Week-start convention proposed Saturday, pending confirmation. Student delete sets recipient.deleted_at, not global deletion.

Subscription endpoint HTTPS, validate length and Web Push key format (base64url, p256dh/auth decoded sizes and cryptographic validity), nullable expiration normalized from browser timestamp to ISO UTC; server computes SHA256 endpoint hash, never trust client hash/user ID. Validate destination to prevent SSRF and unsafe redirects/private addresses; exact provider allowlist/security rules pending. Same-owner registration updates existing subscription; cross-owner reassignment unresolved, reject until secure policy defined. Explicit per-device unregister route is a proposed technical lifecycle operation, not additional product feature. Browser permission independent of preference; disabling preserves subscriptions. Logout removes all subscriptions through Identity service; ban blocks push; delete invalid/expired subscriptions. Send only after committed records; recheck preferences, account and subscription ownership before push. No push delivery tracking. Automatic events internal, no public creation route. Retention 30 days; reset removes academic categories only. Audit manual sends/admin deletion in same transaction; no student action audit. Retry/deduplication and exact account/system triggers unresolved.

## 6. Verification checklist

Test read/delete isolation, counters and calendar boundaries, admin recipient statistics, global preferences, shared-browser collision, logout/ban, invalid subscription cleanup, retention, reset, after-commit dispatch and retry deduplication.

## 7. Implementation

Register module routes centrally in routes/api.php under v1. Use owning module controllers, services, policies, requests and resources; no repository or DTO required by default. No runtime tests performed.

## Implementation planning alignment — 2026-12-02

The categories are courses, schedule, assignments, exams, projects, announcements, account and system. Derive Today, Yesterday and Older using Africa/Cairo calendar dates. Retain notifications for 30 days. A subscription is account-owned. Suppress old-account delivery during shared-browser account switches, remove subscriptions on logout per the existing policy, block banned recipients, drop expired or invalid subscriptions, and recheck account and endpoint at dispatch. Keep unverified cross-owner transfer fail-closed (D12).

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
