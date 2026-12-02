# SIM Platform — Identity & Access API Design

Status: Contract design baseline; implementation and integration verification pending.
Base path: `/api/v1` | Transport: HTTPS | Format: JSON | Authentication: cookie-based Laravel Sanctum with Redis sessions.

## 1. Sources and decision precedence

Reviewed `SIM_Documents/SIM_Identity_and_Access_PRD.md`, `SIM_Documents/SIM_Identity_and_Access_Database_Design.md` and routing/session provisions in `SIM_Detailed_Software_Architecture.md`. Apply the subsequent conversational decisions: unified OTP send/verify routes, email OTP for both password recovery and authenticated password changes, a single current-user retrieval route, and centralized route loading from `routes/api.php`. These supersede the earlier current-password rule for password changes (PRD §8.1) and provider-based route loading. Account deletion still requires the current password (PRD §11.1). Original documents remain unchanged; these differences must be reconciled in a controlled documentation update. No new business tables are proposed.

## 2. Common contracts

- Success with a resource: `{ "data": { ... } }`; collection: `{ "data": [...] }`; paginated collection: Laravel resource collection with `data`, `links`, `meta`. A 204 response has no body. Accepted OTP dispatch uses 202 and a generic message.
- Error: `{ "message": "...", "code": "STABLE_CODE" }`; 422 validation additionally returns `errors` keyed by field. Messages may be localized to Arabic; codes remain stable. No stack traces or secrets.
- Common errors: 400 malformed JSON, 401 unauthenticated/invalid credentials, 403 unauthorized or banned authenticated account, 404 unavailable target, 409 business conflict, 422 invalid input, 429 rate limit (Retry-After where applicable), 500 unexpected failure. Endpoint tables below give additional relevant codes, not an exhaustive repetition of common failures.
- All protected routes require a valid stateful session, active account and appropriate Policy; public/dual-context routes apply purpose-specific authorization. CSRF protection applies to stateful browser mutations, including guest login/registration. Sanctum's `/sanctum/csrf-cookie` is framework infrastructure, not one of the 30 business endpoints. Idle 7 days, absolute 30 days, no remember-me; deployment domains/CORS still to verify.
- IDs are integer JSON values under the agreed API convention; JavaScript safe integer interoperability must be checked before production. Student ID and phone number are strings. Timestamps are ISO 8601 UTC. Do not accept role, status, presence or password hashes through mass assignment.

### Resource definitions

`CurrentUser`: id, name, student_id, email, phone_number, role, academic_level_id, group_id, academic_level (nullable Lookup), group (nullable Lookup), account_status. No online presence fields or secret attributes. Schedule readiness, if needed by React routing, must be sourced from User Schedule and finalized during integration, not stored as an identity field.

`AdminStudent`: CurrentUser fields plus created_at, updated_at, online_status (online/offline/away), last_seen_at (nullable). Only Admin/Owner. Never return credentials, OTP or session information. Proposed convention for never-connected users: offline with last_seen_at null; confirm against UI requirements.

`AdminAccount`: id, name, student_id, email, phone_number, role, academic_level_id, group_id, account_status; owner-only list of Admin accounts. No Owner entry in this list.

`Lookup`: id, name. `BanRecord`: id, user_id (nullable), student_name, student_id, banned_by (nullable), banned_by_name, banned_by_student_id, banned_at, unbanned_by (nullable), unbanned_by_name (nullable), unbanned_by_student_id (nullable), unbanned_at (nullable). Historical snapshots remain even when references become null. No ban reason, email or phone snapshots.

### Validation conventions

Name: required nonblank string, max 255. Student ID: digits only, 1–11 characters, unique globally, preserve zeros. Email: valid email, max 255, globally unique when assigning an identifier, consistent normalization. Phone: string matching `^01[0125][0-9]{8}$`, globally unique. Academic level/group: existing IDs, required for student creation. Password: 8–128 characters, uppercase, lowercase, digit, non-whitespace special character required; reject whitespace and common/breached passwords; confirmation must match on self-registration/reset. OTP: exactly six digits as a string. PATCH accepts only permitted fields; omitted fields unchanged; reject empty or forbidden updates. Uniqueness is checked both in validation and in MySQL, including concurrent writes. Existing banned accounts reserve their identifiers.

## 3. Authentication (4 endpoints)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| POST `/auth/register` | Guest | name, student_id, email, phone_number, academic_level_id, group_id, password, password_confirmation | 202 `{message, challenge_id, expires_in, resend_after}` | 422 invalid fields/duplicate identifiers; 429 OTP limit |
| POST `/auth/login` | Guest | student_id, password | 200 CurrentUser for Student; 202 pending login challenge for Admin/Owner | 401 INVALID_CREDENTIALS (generic for unknown/incorrect/banned login); 429 throttled |
| POST `/auth/logout` | Authenticated active | none | 204; revoke all sessions and push subscriptions | 401 invalid session |
| GET `/auth/me` | Authenticated active | none | 200 CurrentUser | 401, 403 |

Registration stages validated data in Redis with a short TTL and a hashed password; no active users row exists until registration OTP verification succeeds. This is an engineering choice consistent with the pre-account nullable OTP user_id and absence of an unverified account state. Revalidate identifiers and lookup references atomically at final creation; assign Student role server-side. No university verification. Proposed challenge TTL is 15 minutes, renewable only through an eligible resend; OTP itself always expires after five minutes. Verification returns the created account, and login remains a separate explicit operation (confirm existing frontend expectation). Admin creation does not use this flow.

## 4. Unified OTP (2 endpoints)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| POST `/auth/otp/send` | Guest or active authenticated, according to purpose | purpose and context below | 202 `{message, challenge_id, expires_in:300, resend_after:60}` | 403 forbidden purpose/context; 422 invalid format; 429 limits |
| POST `/auth/otp/verify` | Same context as originating challenge | purpose, challenge_id, otp | 201 CurrentUser for registration; 200 CurrentUser for completed privileged login; 202 next email stage for old-email verification; otherwise 200 `{data:{verification_token, expires_in:300}}` | 422 OTP_INVALID_OR_EXPIRED; 409 registration no longer valid; 429 attempts/rate limit |

| Purpose | Send context | Email destination | Verification result |
|---|---|---|---|
| email_verification | Guest; challenge_id from register (resend) | Staged registration email | Create active student atomically |
| password_recovery | Guest: email; authenticated: derive own email, reject different supplied email | Registered email | Single-use reset proof |
| email_change | Authorized self-profile actor; new_email, challenge_id on resend | Old registered email then validated new email | Old stage starts new stage; final proof bound to both addresses |
| login_verification | Guest; pending login challenge_id | Registered email | Complete privileged login and regenerate session |
| sensitive_operation | Active Owner; action and target_id | Registered email | Single-use proof bound to exact operation and target |
| phone_number_change | Active Student; new_phone_number | Current registered email | Proof bound to new_phone_number |

Authenticated Admin/Owner self-profile edit scope beyond password is not explicitly defined in the PRD; do not grant identifier changes without confirmation. Re-sends reuse the operation context; change of destination or target value invalidates old proof and challenge. Server binds challenge to purpose, identity, target, and browser/session context as appropriate. Guest password recovery response must be indistinguishable for unknown, banned and eligible accounts (opaque decoy challenge if needed); only eligible accounts receive mail. Do not disclose account existence via recovery verification. Never allow a caller to choose an arbitrary delivery destination. Registration uniqueness feedback remains as specified for registration; apply abuse limits.

OTP: six digits, 5 minutes, 60-second resend, 5 incorrect attempts, 5 sends/hour/account/purpose (pre-registration keyed by normalized email), additional IP throttling; new OTP invalidates old. Store OTP hash only; serialize verification and issuance; `verified_at` prevents reuse. Retain OTP rows for 24 hours after expiry per approved retention convention. A Redis challenge/proof store holds opaque random tokens (hash token keys), expiry, purpose, actor/target binding and OTP record reference. Verification proof TTL of five minutes is proposed, not the OTP TTL extension. Consume once using atomic state transitions; for final mutation serialize on proof/identity, recheck identity and bound values and use a database transaction. Design failure recovery across Redis/MySQL before implementation so a retry cannot repeat a successful mutation or grant a second proof. Never log OTPs, tokens or staged passwords. No new OTP table; purpose ENUM extended and users.auth_version added.

## 5. Password management (1 endpoint)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| POST `/auth/reset-password` | Guest with valid proof, or active authenticated proof owner | verification_token, password, password_confirmation | 204 | 422 invalid password/proof; 403 wrong identity or banned; 409 consumed/stale proof |

Use only password_recovery proof, recheck account status and identity, hash password, invalidate proof and outstanding recovery challenges after success. No current password required, no email notification per existing PRD; revoke all sessions and require explicit login. No administrator password-reset-on-behalf endpoint.

## 6. Profile management (4 endpoints)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| PATCH `/profile` | Active Student | name and/or student_id | 200 CurrentUser | 422 invalid/duplicate/forbidden fields |
| PATCH `/profile/email` | Active Student | new_email, verification_token | 200 CurrentUser | 422 invalid/duplicate/proof; 409 stale proof |
| PATCH `/profile/phone-number` | Active Student | new_phone_number, verification_token | 200 CurrentUser | 422 invalid/duplicate/proof; 409 stale proof |
| DELETE `/profile` | Active Student | password | 204 | 422 incorrect password; 409 account state changed |

Email/phone updates require the matching purpose proof and exact proposed value; old identifiers remain until commit. No academic level/group changes by students. Self-deletion requires current password (not OTP), coordinates all owning modules in one transaction, preserves historical snapshots, revokes sessions and cleans external files after commit with recovery. No administrative audit record for student self-deletion. GET /profile is intentionally omitted; GET /auth/me supplies account data.

## 7. Student management (7 endpoints)

Access: active Admin or Owner, target role Student only, checked at execution.

| Method and path | Request | Success | Specific failures |
|---|---|---|---|
| GET `/admin/students` | query parameters below | 200 paginated AdminStudent | 422 invalid filters |
| GET `/admin/students/{id}` | none | 200 AdminStudent | 404 student not found |
| POST `/admin/students` | name, student_id, email, phone_number, academic_level_id, group_id, password | 201 AdminStudent | 422 invalid or duplicate fields |
| PATCH `/admin/students/{id}` | permitted profile fields only | 200 AdminStudent | 422 invalid/duplicate/forbidden fields; 409 banned identifiers locked |
| DELETE `/admin/students/{id}` | none | 204 | 409 ACCOUNT_BANNED |
| POST `/admin/students/{id}/ban` | none | 200 AdminStudent | 409 ACCOUNT_ALREADY_BANNED |
| POST `/admin/students/{id}/unban` | none | 200 AdminStudent | 409 ACCOUNT_NOT_BANNED |

Admin creation is immediately active, without OTP. Initial password permitted at creation only; no password changes through PATCH. Active students: approved name, student_id, phone_number, academic_level_id and group_id fields only. Direct email update is forbidden. Banned students: name, academic_level_id and group_id only. No reason for ban. Ban creates a new cycle and revokes sessions; unban completes the current cycle, without issuing a session. Deletion requires prior unban; no Student ID confirmation. All successful administrative mutations write Audit Log in the same MySQL transaction. Account/session authorization must reject banned/deleted users even if Redis cleanup fails.

### List query

`GET /admin/students?search=Ahmed&academic_level_id=2&group_id=1&account_status=active&online_status=offline&page=1`

- `search`: contains matching across name, student_id, phone_number, not email; combine with all filters using AND; literal wildcard escaping.
- Optional academic_level_id, group_id: positive existing IDs; account_status: active/banned; online_status: online/offline/away; page: positive integer. Fixed page size 20. Sort created_at DESC, id DESC. No new sort modes or page size override.
- Presence derives from connection count and last_seen_at; online if connected, offline if disconnected and last visit <7 days, away >=7 days. Null last_seen_at convention pending as above. No client-editable presence endpoint; Reverb connection lifecycle handles it.

## 8. Admin role management (3 endpoints)

Access: active Owner only.

| Method and path | Request | Success | Specific failures |
|---|---|---|---|
| GET `/owner/admins` | none | 200 AdminAccount collection | 403 non-Owner |
| POST `/owner/users/{id}/promote` | verification_token | 200 AdminAccount | 409 target not eligible Student |
| POST `/owner/users/{id}/demote` | verification_token | 200 CurrentUser resource for target Student | 409 target not eligible Admin or student profile incomplete |

No public owner initialization endpoint; no role fields in generic updates. Recheck role and account status atomically and audit changes. Proposed active-only promotion/demotion policy and handling of missing academic fields on demotion require confirmation against the frontend and role requirements; do not automatically assign level/group or change the PRD. Ensure authorization reads current role rather than trusting stale session roles. Existing profile values are preserved unless an approved rule requires otherwise.

## 9. Academic levels (4 endpoints)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/academic-levels` | Public | none | 200 Lookup collection | — |
| POST `/admin/academic-levels` | Admin/Owner | name | 201 Lookup | 422 duplicate/invalid name |
| PATCH `/admin/academic-levels/{id}` | Admin/Owner | name | 200 Lookup | 404, 422 duplicate/invalid name |
| DELETE `/admin/academic-levels/{id}` | Admin/Owner | none | 204 | 404, 409 LOOKUP_IN_USE |

## 10. Groups (4 endpoints)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/groups` | Public | none | 200 Lookup collection | — |
| POST `/admin/groups` | Admin/Owner | name | 201 Lookup | 422 duplicate/invalid name |
| PATCH `/admin/groups/{id}` | Admin/Owner | name | 200 Lookup | 404, 422 duplicate/invalid name |
| DELETE `/admin/groups/{id}` | Admin/Owner | none | 204 | 404, 409 LOOKUP_IN_USE |

Lookup names nonblank, max 255, globally unique within each table. Groups independent of levels. Public reads return id/name only, proposed order name ASC then id ASC. Referenced names may be edited; deletion restricted by FK even under concurrent registration. Audit administrative mutations according to Audit Log PRD; identity PRD's explicit list is narrower, so confirm cross-document coverage before implementation.

## 11. Ban history (1 endpoint)

| Method and path | Access | Request | Success | Specific failures |
|---|---|---|---|---|
| GET `/admin/ban-history` | Admin/Owner | optional search, page | 200 paginated BanRecord | 422 invalid query |

Search historical student_name and student_id, including deleted accounts. Proposed contains search, 20/page and banned_at DESC, id DESC for stable display (not fixed by the PRD). No mutation endpoint; unban uses student management route.

## 12. Representative JSON examples

Login request: `{"student_id":"00123456789","password":"Example@123"}`.

OTP send (authenticated email change): `{"purpose":"email_change","new_email":"new@example.com"}`.

OTP verify: `{"purpose":"email_change","challenge_id":"opaque-challenge","otp":"012345"}`.

Proof response (200): `{"data":{"verification_token":"opaque-single-use-proof","expires_in":300}}`.

Email update: `{"new_email":"new@example.com","verification_token":"opaque-single-use-proof"}`.

Validation failure (422): `{"message":"Validation failed","code":"VALIDATION_FAILED","errors":{"phone_number":["Invalid Egyptian mobile number."]}}`.

Business conflict (409): `{"message":"Unban this account before deletion.","code":"ACCOUNT_BANNED"}`.

## 13. Laravel routing and implementation

`routes/api.php` loads `app/Modules/IdentityAccess/routes.php` under `Route::prefix('v1')->group(...)`. Laravel supplies `/api`; module routes do not repeat it. Do not also load the same routes from a provider. Register policies, services and listeners through module providers as needed. Controllers delegate to Services, Form Requests validate, Policies authorize, Resources allowlist responses. Dual-context OTP routes must resolve stateful authentication without requiring it for guest purposes; apply explicit policy per purpose. Use Laravel Sanctum SPA session authentication, not bearer token issuance. Verify framework-specific route/middleware configuration against installed Laravel version. Confirm with `php artisan route:list --path=api`.

## 14. Verification and remaining decisions

30 business endpoints: authentication 4, OTP 2, password 1, profile 4, student management 7, roles 3, levels 4, groups 4, ban history 1. No additional business endpoints implied by examples.

Test guest/authenticated purpose isolation, OTP resend/expiry/attempts/concurrent consumption, proof substitution and replay, registration uniqueness races, password rules, banned access and stale sessions, admin role escalation, all profile field permissions, account deletion rollback and team leadership cleanup, lookup FK races, presence visibility, combined filters and pagination, audit snapshots, and Redis/mail failure recovery. Test Arabic responses and existing React forms.

Outstanding: reconcile approved password change and route-loading amendments in source documentation; finalize role-transition edge cases, Admin/Owner self-profile permissions, never-connected presence, history pagination/order, challenge/proof TTL and atomic recovery protocol, session lifetime/CSRF/CORS/rate limits, notification subscription lifecycle, and frontend contract compatibility. These are proposed engineering details or unresolved requirements, not silently approved business changes. Companion PRD/schema updated in security review; no migrations, runtime or integration tests performed.

## Approved security amendments (2026-11-28)

- Sign in with `student_id` (1–11 digits, string, leading zeros preserved) and password. Student receives a full session after successful authentication; Admin/Owner must first complete registered-email OTP. Self-registration email verification and manual student creation exemption remain unchanged. Email OTP is two-step verification, not phishing-resistant MFA.
- Idle timeout 7 days; absolute lifetime 30 days for every role; no remember-me. Only eligible authenticated user activity extends idle expiry; background polling, push and WebSocket heartbeats must not extend it. Both limits enforced server-side. Long privileged sessions increase residual takeover risk.
- Global logout, successful email change, password reset/change, ban and role transition increment `users.auth_version` atomically with the authoritative account mutation, then delete indexed Redis sessions and invalidate pending authentication/proofs; retry failed cleanup. Compare session version to current authoritative user on every protected request and sensitive mutation; fail closed on store errors. Unban never resurrects sessions. Account deletion rejects missing identities. No extra query when current user already fetched. Disconnect revoked WebSockets and reauthorize subscriptions; in-flight responses cannot be retroactively withdrawn.
- Owner must verify registered-email OTP before semester start, semester reset/end, promotion or demotion. Self-account deletion remains current-password verified for Students. Self-email change requires OTP to both old and new addresses before commit; existing role permissions otherwise remain unchanged. No expansion of Admin/Owner profile-edit rights is implied; exact scope must be confirmed against the PRD. Admin and Owner cannot directly edit a student email address. A student verifies the old and new email addresses through OTP. Revoke all sessions after successful commit. Recovery without the old email and unspecified privileged self-profile or administrative fields remain denied pending clarification (D06–D07).
- Engineering contract: reuse unified OTP routes. Add `login_verification` and `sensitive_operation` purposes; the latter binds proof to exact action and target. Email change uses the existing `email_change` purpose with server-side stage `old` then `new`, shared issuance quota; new address is the validated target, never arbitrary recipient. All proof/challenge states bind actor, purpose, target, auth_version and initiating browser context; 5-minute single-use proof, 5-minute login challenge, atomic consume and fail closed. No extra SQL OTP table. Resend does not restart password verification indefinitely. Require a new password login when pending login expires; recheck role, ban and epoch before issuing full session. No privileged session before OTP success.
- Password policy: Password: 8–128 Unicode characters, uppercase, lowercase, digit and non-whitespace punctuation/symbol required; reject all whitespace and common/breached passwords; Argon2id salted hash only; no plaintext or reversible password storage.
- Password recovery uses registered email and existing proof flow, with all-device revocation after success; no automatic login. Email-only recovery and email OTP are not independent phishing-resistant factors; stronger authenticator remains a future recommendation, not approved requirement. No new Owner recovery bypass.

### OTP response contracts (engineering decisions)
Privileged login 202: `{ "message": "Verification required", "challenge_id": "opaque", "expires_in": 300, "resend_after": 60 }`. Verify with `purpose: login_verification`, challenge_id and otp; 200 CurrentUser plus regenerated session cookie. `sensitive_operation` send accepts action (promote, demote, semester_start, semester_end) with exact action target context. The semester_start proof context requires implementation detail approval (D07). Other actions provide target_id; verification returns single-use verification_token. Semester end and role transition consume exact proof. Old email verify returns 202 with next challenge_id, expiry and resend_after; final new-email verify returns proof for PATCH /profile/email. Rate limit stages jointly; if second dispatch fails, allow bounded resend without skipping old proof. Existing endpoints retained.

## Implementation planning alignment — 2026-12-02

Admin and Owner cannot directly edit a student email address. A student verifies the old and new email addresses through OTP. Revoke all sessions after successful commit. Recovery without the old email and unspecified privileged self-profile or administrative fields remain denied pending clarification (D06–D07). Owner step-up applies to semester start and end/reset using the existing Identity OTP routes. Recheck action, account and session epoch before mutation. See [open decisions](../00-governance/OPEN_DECISIONS.md) for start binding.

## Implementation planning alignment — 2026-12-02

D14 applies to all JSON response resources, nested projections and DB identifiers in allowlisted snapshots. Serialize them as decimal strings. Counts, grades, status values, OTP/proof tokens and academic Student IDs retain their contract types. Validate numeric path identifiers for unsigned BIGINT format and range without JavaScript number coercion. Confirm request-side compatibility and precision above 2^53−1 under FND-08 and FE-01. No route additions.
