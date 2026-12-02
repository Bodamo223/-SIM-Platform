# SIM Platform — Detailed Software Architecture

**Status:** Approved architectural direction; implementation and verification pending  
**Date:** 2026-11-26  
**Scope:** Laravel backend for the Software Industry & Multimedia (SIM) platform, Faculty of Science, Alexandria University.

## 0. Purpose and authority

This document consolidates the twelve detailed architecture topics approved by the Owner. It is a code-organization and engineering reference, not a replacement for the module PRDs, database designs, module boundaries, communication rules, data ownership rules, or unified ERD. No business requirements or database tables are added or changed by this document. Where older documents conflict, resolve the authoritative requirement before implementing the affected operation; do not silently reinterpret it.

The platform uses React (Arabic RTL interface), a single Laravel backend, MySQL/InnoDB, Redis, Laravel Reverb and external integrations for email, web push and Gemini. Students, Admins and the single Owner use the same application. There is no university registration-system integration.

## 1. Laravel Modular Monolith Structure

Use native Laravel facilities, PHP namespaces, Composer autoloading, service providers and the service container. No third-party modular framework is required. Deploy one backend application with supporting worker and realtime processes; these are not separate business microservices.

```text
app/
├── Modules/
│   ├── IdentityAccess/
│   ├── SemesterManagement/
│   ├── Courses/
│   ├── UserSchedule/
│   ├── Assignments/
│   ├── Exams/
│   ├── ProjectsTeams/
│   ├── Notifications/
│   └── AuditLog/
├── AdminDashboard/
├── Shared/
└── Providers/
bootstrap/
config/
database/
    migrations/
    seeders/
    factories/
routes/
storage/
tests/
public/
composer.json
artisan
```

| Business module | Ownership |
|---|---|
| IdentityAccess | Accounts, authentication, authorization, OTP, levels/groups, bans, sessions and presence |
| Courses | Course definitions, learning content, weekly options, one-time changes, files, AI summaries and content analytics |
| UserSchedule | Student course selections, weekly schedule, confirmation, validity and history |
| Assignments | Assignments, deadlines and submission tracking |
| Exams | Exams, time conflicts and exam visibility |
| ProjectsTeams | Projects, teams, membership, leaders, invitations and requests |
| Notifications | Notifications, recipients, read state, preferences and push subscriptions |
| AuditLog | Administrative history and historical snapshots |

AdminDashboard is read-only and owns no business tables. SemesterManagement is the ninth business module and owns semesters. Shared provides technical capabilities. The 31-table logical baseline remains unchanged.

Load each module routes.php exactly once from routes/api.php under the v1 prefix; Laravel supplies the api prefix and middleware group. Module providers register bindings, policies and listeners, not duplicate routes. The application registers providers using the mechanism appropriate to the selected Laravel version. Central migrations follow the dependency order in SIM_ERD.md. Namespaces identify classes but do not enforce isolation; dependency rules and tests must enforce it.

## 2. Internal Module Structure

Illustrative standard layout (create directories only when required):

```text
Assignments/
├── Controllers/
├── Models/
├── Services/
├── Requests/
├── Resources/
├── Policies/
├── Events/
├── Listeners/
├── Jobs/
├── Exceptions/
├── Providers/
└── routes.php
```

| Component | Responsibility |
|---|---|
| Controllers | HTTP coordination |
| Models | Eloquent persistence and relationships |
| Services | Business rules, use cases, orchestration and transactions |
| Requests | Input validation; may delegate authorization to a policy |
| Resources | Explicit API response representation |
| Policies | Resource and operation authorization |
| Events | Facts about business changes |
| Listeners | React to events and delegate work to services |
| Jobs | Queue-executed operations |
| Exceptions | Meaningful business failures |
| Providers | Registration and module initialization |
| routes.php | Module endpoint definitions |

Controllers, Models, Services, Requests, Resources and Policies are standard components where relevant. Events, Listeners, Jobs and Exceptions are used for actual requirements rather than generated for every feature. Actions, DTOs, repositories, interfaces and enums are optional, justified by a concrete need. No compulsory separate domain entity or strict four-layer directory hierarchy.

## 3. Architectural Patterns

| Pattern | Decision |
|---|---|
| Modular Monolith | Adopt |
| Service Layer | Adopt |
| Active Record | Adopt through Eloquent |
| Event-driven communication | Adopt for relevant business changes |
| Dependency Injection | Adopt through Laravel's container |
| Middleware | Adopt for common request concerns |
| Repository Pattern | Not required by default |
| Strict Clean Architecture / full DDD | Not adopted |
| CQRS / Event Sourcing / Microservices | Not adopted |

Apply separation of concerns, cohesion, loose coupling, SOLID where useful, KISS and YAGNI. Avoid speculative abstraction and optimization. Events do not constitute event sourcing; MySQL tables remain the source of truth.

## 4. Dependency Management

Normal HTTP path: Route and middleware → authorization/validation → Controller → Service → owning Model → MySQL. A Resource formats the response. Exact authorization/validation order depends on the route and Form Request configuration.

- Use constructor injection. Laravel resolves concrete classes when possible; register interface bindings only when needed. No custom dependency container.
- Controllers may use services; services use their own models and explicitly exposed services of other modules. Policies may use relevant data/services. Listeners and jobs delegate to services. Resources format already-loaded data rather than performing hidden queries or mutations.
- Cross-module queries and required coordinated actions use public service methods. A public service is a defined contract even if no PHP interface is needed. Do not import another module's internal persistence implementation to read or modify its tables.
- Cross-module foreign keys remain part of the schema. They do not authorize arbitrary cross-module data access. Any cross-owner Eloquent relation used as a navigation mechanism must respect ownership and the public service boundary; no cross-owner writes through relationships.
- AdminDashboard consumes read services; Shared technical facilities must not depend on business modules. Business rules remain in their owning modules.
- Prohibit circular constructor/service dependencies. Split a service by responsibility or use an event where the semantics permit it; never use an asynchronous event to hide a required atomic invariant.
- Test dependencies and event mappings as code becomes available. This is an architectural rule set, not a verified runtime dependency graph.

Example: Assignments calls a public UserSchedule service to retrieve persisted course IDs; it queries its own assignment records. It does not query schedule selections directly. Course access follows the existing approved schedule semantics, including the distinction between enrollment and schedule validity.

## 5. Controllers and Services

Use thin controllers: accept validated input, authorize through policies, call a service and return a resource with the appropriate HTTP status. Do not place business rules or transactions in controllers.

Services implement cohesive business operations, coordinate other owning services, access Eloquent, manage transactions, and dispatch events/jobs appropriately. Split services by responsibility, not mechanically by table. For example, IdentityAccess may contain authentication, registration, OTP, password, ban, account, session and online presence services. Names are illustrative, not a final class inventory. The approved Session Management Service owns revocation of Redis sessions.

Use validated arrays and typed parameters by default. Add a DTO or Action only when it improves a concrete use case. Avoid god services and unnecessary pass-through wrappers. Controllers, listeners, jobs and scheduled tasks reuse the same business rules rather than implementing separate versions.

```php
// Illustrative only; imports and final authorization/error contracts omitted.
class AssignmentController extends Controller
{
    public function __construct(private AssignmentService $service) {}

    public function store(StoreAssignmentRequest $request)
    {
        // Form Request delegates authorization to the registered policy.
        $assignment = $this->service->create($request->validated(), $request->user());
        return (new AssignmentResource($assignment))->response()->setStatusCode(201);
    }
}
```

The real service must apply course checks, audit and consistency rules in the PRD. The route and response above are not final API specifications.

## 6. Models and Database Access

Use Eloquent Active Record directly; no generic repository wrapper. Models define table mapping, fillable/guarded attributes, casts, hidden serialization fields, relationships and reusable query scopes. Business rules spanning records or modules belong in services. Hidden fields are not a substitute for Resource allowlists or authorization.

- Use Eloquent and Query Builder for most queries; parameterized SQL when justified.
- Use eager loading to avoid N+1, appropriate pagination, selective columns and database aggregation. Avoid unbounded retrieval for large lists. Preserve PRD-specific pagination, filters and sorting.
- Keep the approved PK/FK types, constraints, indexes and delete policies. Verify actual generated DDL, including explicit UTC DATETIME timestamps rather than assuming Laravel defaults match the design.
- Use UTC system timestamps/deadlines; display Africa/Cairo time. Academic clock/date fields use Cairo local civil time under the existing database-review convention. Test DST and expiry boundaries.
- Enforce data integrity both in application validation and MySQL constraints. Use EXPLAIN and representative workloads before adding performance indexes or caches.
- Derive counts and totals unless the existing design explicitly stores a snapshot. No new duplicated operational data.

```php
// Example inside the Courses module.
$courses = Course::query()->with('lectures')->paginate(20);
```

The page size in this snippet is illustrative, not a new Courses requirement.

## 7. Domain Events and Listeners

Use native Laravel Events and Listeners. The source module owns its event; the receiving module owns its listener. Name facts in past tense, such as AssignmentCreated. Carry only the information needed (identifiers or necessary immutable snapshots); never expose secrets. A listener delegates business work to its own service.

| Event examples | Receiving responsibility |
|---|---|
| AssignmentCreated / Updated / Deleted | Notifications: approved affected audience |
| ExamCreated / Updated / Deleted | Notifications: approved affected audience |
| ScheduleOptionUpdated / Deleted | UserSchedule: required validity updates; Notifications: approved delivery |
| One-time schedule change created/updated/revoked | Notifications and required schedule processing |
| CourseRemovedFromSchedule | ProjectsTeams: required membership/leadership cleanup |
| Team invitation/request/leadership changes | Notifications: approved project events |

Examples are not an exhaustive event catalog or new notification triggers. Map the actual event set to the approved module PRDs. Do not generate events for every CRUD operation.

Use synchronous service calls or synchronous listeners inside the same transaction for mandatory consistency changes (e.g. membership cleanup when a course is removed). Use after-commit events/listeners or jobs for non-atomic side effects and external delivery. Required audit records are written synchronously within the business transaction, not queued after it. Avoid double recording. Never broadcast a change that rolled back.

```php
// Illustrative event payload.
class AssignmentCreated
{
    public function __construct(
        public readonly int $assignmentId,
        public readonly int $courseId
    ) {}
}
```

Register listener mappings explicitly or using the chosen Laravel version's discovery mechanism. A queued listener can be retried; it must tolerate repeated delivery. After-commit dispatch does not alone guarantee durable delivery if a process fails between commit and enqueue. Define recovery and deduplication during implementation; no additional business table or message broker is authorized here.

## 8. Transactions and Concurrency

Services own transaction boundaries. Use Laravel DB::transaction with MySQL InnoDB for multi-step mutations. Each module operates on its own data through public services; participating operations must share the transaction connection. Required audit writes participate in the same transaction. Rollback undoes database changes, not external operations.

Use pessimistic row locks (lockForUpdate), atomic conditional updates and database constraints where necessary. Acquire locks in consistent order; re-read relevant state after acquiring locks and before writes. Keep transactions short and retry deadlocks a bounded number of times. Do not perform email, push, Gemini calls or file deletion inside a transaction that may be retried.

| Operation | Required protection |
|---|---|
| Registration / OTP / roles / bans | Unique identifiers, atomic OTP issuance/consumption, single Owner and active ban cycle; consistent account locks |
| Account deletion | One coordinated database transaction, block competing writes, preserve historical snapshots, reject banned account deletion; revoke sessions and clean external state with recovery |
| Schedule confirmation | Serialize competing confirmations and administrative option/credit changes; revalidate hours, option ownership and conflicts |
| Assignment confirmation / deadline changes / expiry | Recheck current deadline and status atomically; serialize competing writes |
| Exam creation or editing | Protect conflict check and insert/update against concurrent operations, including when no existing conflicting row exists; stable lock target required |
| Team creation / membership / leadership | Lock appropriate team and other relevant records, recheck eligibility and capacity; unique(project_id,user_id); resolve invitation/request atomically |
| Notifications | Atomic creation of related records as required; prevent duplicate delivery effects and respect current account/subscription state |
| Semester lifecycle | Serialize start/end/reset and term-scoped writes; stable lifecycle guard even when no term is active; reject stale jobs |

Team example (partial, not a complete acceptance use case):

```php
DB::transaction(function () use ($teamId, $userId) {
    $team = Team::query()->lockForUpdate()->findOrFail($teamId);
    // All competing membership/leadership writers must follow the same lock protocol.
    // Acquire the other required locks and recheck eligibility and invitation ownership.
    $memberCount = $team->members()->count();
    if ($memberCount >= $team->max_members) {
        throw new TeamFullException();
    }
    $team->members()->create([
        'project_id' => $team->project_id,
        'user_id' => $userId,
    ]);
    // Resolve invitation/request in this transaction.
}, 3);
```

The retry count is an illustrative bounded policy. Ensure the count reads current committed state under the selected isolation level/locking protocol; earlier consistent reads must not cause a stale snapshot. Test the full protocol against real MySQL. The example alone is not concurrency proof.

For account deletion, IdentityAccess coordinates removal of dependent schedules/history, content views, assignment statuses, memberships/invitations/requests, notification data and other owned records; then removes the user. Banned accounts must first be unbanned. Historical ban/audit snapshots survive. File deletion follows commit. Redis revocation must be retried/reconciled if it fails; authentication must reject banned or deleted users even if a stale session survives.

Exact cross-module lock ordering, exam serialization target, lifecycle gate and failure recovery protocols remain implementation-design tasks. No new schedule-versus-exam conflict requirement is introduced.

## 9. Jobs and Queues

Use Laravel Queues with Redis and managed queue workers. Jobs belong to the responsible module and invoke its services. Suitable uses: Gemini summaries, PowerPoint conversion where consistent with content availability requirements, push delivery, email, and scheduled cleanup. OTP mail delivery must respect expiration and invalidation; queue delays must not undermine verification.

- Dispatch dependent jobs after successful database commit. Distinguish scheduling from actual delivery.
- Pass minimal identifiers and required version/term context; re-fetch current state and check authorization/business prerequisites when relevant.
- Use bounded retries, backoff, timeouts and failed-job logging. Configure worker timeout and retry visibility appropriately; test process restart and failure recovery.
- Design jobs for idempotency; repeated execution must not duplicate notifications, overwrite a newer summary, or recreate ended-term data. Check current semester identity, source file identity/version and account state before applying results.
- Use Laravel Scheduler for periodic work; protect overlapping runs where necessary. Preserve existing retention and expiry rules (OTP cleanup, assignment expiry, notification retention, audit retention).
- Do not move mandatory atomic business changes into a queue merely to reduce response time. Queue names, worker counts, retry limits and infrastructure sizing are to be determined during deployment/implementation planning.

## 10. Shared Infrastructure

| Capability | Technology and boundary |
|---|---|
| Sessions | Laravel Redis session driver; IdentityAccess owns session policy |
| Cache / rate limits / locks | Redis through Laravel APIs; owning module manages keys/invalidation |
| Queues | Laravel Queues + Redis; modules own job logic |
| Realtime | Laravel Reverb; authorized channels, module-owned event decisions |
| Scheduling | Laravel Scheduler; modules own scheduled business operations |
| File storage | Laravel Storage; module owns metadata and file lifecycle |
| Email | Laravel Mail; IdentityAccess owns OTP rules |
| Push | Web Push/VAPID and service worker; Notifications owns recipients, preferences and subscriptions |
| Logging | Laravel Logging; operational telemetry separate from Audit Log |
| Exceptions | Central Laravel exception handling |

Use Laravel primitives directly rather than wrapping every facade. Keep GeminiClient and AI summary generation in Courses, not Shared. Store PDF and AI JSON files outside MySQL and keep metadata in the owning module. Stage uploads and conversion outputs, publish valid metadata, compensate on failure, and remove obsolete files after commit. Verify file authorization on access. Storage disk/provider, mail provider, deployment configuration and scaling thresholds remain open.

Shared infrastructure must contain technical functionality, not academic rules, access decisions or notification audience rules. Redis is not the authoritative store for academic business data. No independent caching or infrastructure business module.

## 11. Exception and Error Handling

Use Laravel's central exception configuration appropriate to the selected framework version. Map expected business exceptions into stable, safe API responses. Controllers should not repeatedly catch and reformat the same errors. Unexpected exceptions are logged with a correlation/request identifier where available; do not return stack traces, SQL or secrets.

| HTTP status | General meaning |
|---|---|
| 400 | Malformed or otherwise invalid request syntax |
| 401 | Authentication required or invalid |
| 403 | Authorization denied |
| 404 | Resource not found (or concealed according to API policy) |
| 409 | Business/state conflict |
| 422 | Input validation failed |
| 429 | Rate limit exceeded |
| 500 | Unexpected internal failure |

Example, not a final API contract:

```json
{
  "message": "الفريق مكتمل",
  "code": "TEAM_FULL"
}
```

Use Policies for authorization and Form Requests for validation; enforce critical business invariants again at mutation time. Avoid exposing credentials, OTPs, tokens, push subscription secrets and unrelated personal data in logs or error messages. The API Design phase will specify exact status codes, error structure, localization and validation details per endpoint.

## 12. Architecture Documentation and verification

This document completes the twelve-topic architecture decision consolidation. It does not assert that code has been written, migrations run, security controls verified, or performance measured.

### Existing references

- SIM_Module_Boundaries.md
- SIM_Module_Communication.md
- SIM_Data_Ownership.md
- Module PRDs and their companion Database Design documents (including Admin Dashboard and Audit Log)
- SIM_Database_Review.md
- SIM_ERD.md / SIM_ERD.mmd / SIM_ERD.svg

### Deferred decisions and reconciliation register

The approved planning decisions supersede older conflicts. Consult BASELINE_RULES and OPEN_DECISIONS for exact lock/worker settings, privacy, schema checks and remaining implementation gates.

Engineering details still to verify: exact lock order and isolation behavior, stale job gating, after-commit delivery recovery and deduplication, file replacement consistency, session invalidation recovery, route/policy/listener registration, exact error envelope, infrastructure settings, and integration-level event mapping. Use existing schema first; any necessary schema or requirement change must be handled explicitly rather than silently introduced.

### Verification gates

- Run migrations and rollbacks on the target MySQL version and validate PK, FK, UNIQUE and CHECK enforcement.
- Unit-test business rules, policies and validation; feature-test API responses and access boundaries.
- Integration-test cross-module calls, event listeners, rollback behavior and audit consistency.
- Concurrently test team capacity, duplicate membership, OTP consumption, assignment expiry, schedule changes, exam conflicts, account deletion and semester reset.
- Test Redis/session failure, queue retries and stale jobs, file conversion/replacement failures and cleanup recovery.
- Test timezone and DST boundaries, retention jobs, push/realtime authorization and sensitive data handling.
- Profile representative queries, validate indexes and measure capacity/latency before claiming scalability or production readiness.

### Next phases

1. API Design — module endpoints, methods, payloads, response contracts, pagination, validation, access and status codes.
2. Security Design — authentication, authorization, session security, rate limiting, data protection and threat review.
3. Implementation Planning — module dependency order, migration plan, work breakdown and acceptance tests.
4. Backend Implementation and Frontend Integration — implement with continuous testing.
5. Release verification, Deployment & DevOps, and Production Operations.

**Outcome:** Pragmatic Laravel Modular Monolith with clear module ownership, a service layer, native Eloquent, explicit authorization and API representation, controlled event communication, transactions and queue execution. No speculative architectural layers. Approved design direction; production readiness remains unverified.

## Approved security amendments (2026-11-28)

- Sign in with `student_id` (1–11 digits, string, leading zeros preserved) and password. Student receives a full session after successful authentication; Admin/Owner must first complete registered-email OTP. Self-registration email verification and manual student creation exemption remain unchanged. Email OTP is two-step verification, not phishing-resistant MFA.
- Idle timeout 7 days; absolute lifetime 30 days for every role; no remember-me. Only eligible authenticated user activity extends idle expiry; background polling, push and WebSocket heartbeats must not extend it. Both limits enforced server-side. Long privileged sessions increase residual takeover risk.
- Global logout, password reset/change, ban and role transition increment `users.auth_version` atomically with the authoritative account mutation, then delete indexed Redis sessions and invalidate pending authentication/proofs; retry failed cleanup. Compare session version to current authoritative user on every protected request and sensitive mutation; fail closed on store errors. Unban never resurrects sessions. Account deletion rejects missing identities. No extra query when current user already fetched. Disconnect revoked WebSockets and reauthorize subscriptions; in-flight responses cannot be retroactively withdrawn.
- Owner must verify registered-email OTP before semester start, semester reset/end, promotion or demotion. Self-account deletion remains current-password verified for Students. Self-email change requires OTP to both old and new addresses before commit; existing role permissions otherwise remain unchanged. No expansion of Admin/Owner profile-edit rights is implied; exact scope must be confirmed against the PRD. Admin and Owner cannot directly edit a student email address. A student verifies the old and new email addresses through OTP. Revoke all sessions after successful commit. Recovery without the old email and unspecified privileged self-profile or administrative fields remain denied pending clarification (D06–D07).
- Engineering contract: reuse unified OTP routes. Add `login_verification` and `sensitive_operation` purposes; the latter binds proof to exact action and target. Email change uses the existing `email_change` purpose with server-side stage `old` then `new`, shared issuance quota; new address is the validated target, never arbitrary recipient. All proof/challenge states bind actor, purpose, target, auth_version and initiating browser context; 5-minute single-use proof, 5-minute login challenge, atomic consume and fail closed. No extra SQL OTP table. Resend does not restart password verification indefinitely. Require a new password login when pending login expires; recheck role, ban and epoch before issuing full session. No privileged session before OTP success.
- Password policy: Password: 8–128 Unicode characters, uppercase, lowercase, digit and non-whitespace punctuation/symbol required; reject all whitespace and common/breached passwords; Argon2id salted hash only; no plaintext or reversible password storage.
- Password recovery uses registered email and existing proof flow, with all-device revocation after success; no automatic login. Email-only recovery and email OTP are not independent phishing-resistant factors; stronger authenticator remains a future recommendation, not approved requirement. No new Owner recovery bypass.


## AI Summary alignment 0.2
Courses owns GeminiClient (REST), AISummaryGenerationService, AISummaryValidator, GeminiQuotaService, GenerateAISummaryJob and upload event/listener. Durable pending row, after-commit enqueue, one Redis AI worker initially, scheduled reconciliation, atomic quota reservation and generation-token fencing. Keep network calls outside transactions. Check source identity/version/term before call and publication; write immutable private JSON, publish ready in DB, clean orphans after grace period. Admin retry/withdraw endpoints use existing Courses authorization and audit. React registry renders 28 typed blocks, no generated executable content; source PDF references authorized. Provider and quality testing after backend implementation; disable AI until terms/eligibility and runtime acceptance pass. See revised AI design and Courses contracts.


## Baseline precedence
See `../00-governance/BASELINE_RULES.md` and `OPEN_DECISIONS.md`. Older conflicting statements are not implementation authority.

## Implementation planning alignment — 2026-12-02

**SemesterManagement** owns `semesters`, active-term reads and lifecycle guarding. It coordinates reset through owning module services. Completed semester IDs, numbers and dates are retained permanently. Audit records the successful administrative lifecycle mutation atomically. Projects audits administrative project CRUD and leader reassignment. AI retry and withdrawal audit through Courses. See the [dependency map](../08-implementation-planning/SIM_Module_Dependency_Map.md) for the phased graph.
