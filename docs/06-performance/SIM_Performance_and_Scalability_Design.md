# SIM Platform — Performance & Scalability Engineering Design

Version 1.0 | 2026-11-29 | Design baseline; implementation and verification pending

## 1. Purpose and authority

Design a responsive, resource-efficient, scalable Laravel modular monolith for the Software Industry & Multimedia department. Preserve React/Vite, MySQL/InnoDB, Redis, Sanctum cookie authentication, Reverb, private educational storage and Gemini. Performance must not weaken authorization, integrity, audit, session revocation or file safety. This document consolidates the owner's performance discussions and blanket approval to proceed; numerical tuning and deployment choices remain hypotheses until measured. No code, schema, API or infrastructure change is performed by this document.

Read alongside `SIM_Detailed_Software_Architecture.md`, `SIM_Security_Design_v1.3.md`, `SIM_Security_Alignment_Review.md` and the latest module PRDs/database/API designs in `SIM_Security_Final_Review`. The newer workload goals below replace older performance planning assumptions, not security or business contracts. Resolve conflicting details before implementation.

## 2. Performance requirements (SLI/SLO)

SLI is a measured indicator; SLO is a target for that indicator; SLA is a service agreement. No guaranteed SLA on free infrastructure.

| Indicator | Target / status |
|---|---|
| Registered users at launch | 3,000 |
| Future registered users | 5,000 |
| Peak concurrent users | 1,500; active users are not necessarily simultaneous requests |
| Daily API requests | 100,000; planning volume, not a blanket rejection quota |
| Sustained test rate | 50 requests/s for a bounded test window; proposed |
| Peak test rate | 150 requests/s; proposed |
| Stress test | Ramp toward 300 requests/s; characterize failure boundary, not guaranteed capacity |
| Ordinary API latency | P50 <= 200 ms; P95 <= 300 ms; P99 <= 500 ms (P50/P99 planning targets) |
| Server error rate | <0.1% at target load; report rejected/dropped requests separately |
| Availability | 99.9% monthly aspiration; not guaranteed |
| Infrastructure and services | $0 recurring or usage charges; no automatic paid upgrades |
| Domain | sim-platform.com preferred, approximately $12/year allowed; availability and actual renewal price unverified |

Latency is elapsed time per request; throughput is completed requests per unit time. Percentile P95 is the value at or below which approximately 95% of observations fall. Measure ordinary authenticated reads/writes by route class, both origin processing and client-observed elapsed time from representative Egyptian networks. Record network, connection setup and response transfer separately. Exclude file transfer, AI generation and conversion from ordinary JSON latency; report them separately. Security v1.3 previously suggested read P95 300 ms, write P95 500 ms, login P95 1 s, OTP queue delay P95 <30 s, error rate <1% and 99.5% availability. The newer ordinary API goal and stricter error/availability targets govern performance planning; complex writes and password hashing/login must be reported separately and exceptions agreed, not silently weakened or counted as ordinary traffic. No reductions in Argon2id strength to meet latency.

## 3. Database performance engineering

Use Eloquent for routine business persistence, Query Builder for targeted projections/aggregations, parameterized SQL when measurements justify it. N+1 occurs when a list query triggers one additional query per record; eager loading retrieves relations in bounded queries; `withCount` aggregates without hydrating related objects. For 100 courses, individual counts can mean 101 queries; one aggregate query can eliminate those round trips but still needs profiling. Select only needed columns, including keys required for relationships. Use API Resources rather than serializing complete models. Retain approved pagination (student administration: 20, newest first, id tie-breaker); no unauthorized contract changes. Cursor pagination only where contract and ordering permit. Use chunkById/keyset iteration for large maintenance jobs; initial batch 500 is a tuning hypothesis. Do not split mandatory atomic semester reset or account deletion into partially committed business changes. Keep transactions short; never wait for Gemini or email network calls inside them. Use InnoDB, utf8mb4 and existing UTC conventions. Measure query counts, rows examined, latency, connections, lock waits and slow queries; protect logs from secrets and excessive volume. Tune buffer pool and connection limits only after actual capacity is known.

## 4. Index optimization

InnoDB B-tree indexes organize keys in pages; the clustered primary key leaf stores row data, secondary indexes store indexed values and primary-key references. Composite indexes order multiple columns; the leftmost prefix normally enables lookup on leading columns. A covering index contains all columns needed by an access path, avoiding extra row retrieval when possible. Selectivity measures discrimination between rows; low-cardinality fields may still be useful in composite indexes. The optimizer estimates costs and chooses access paths; use EXPLAIN and EXPLAIN ANALYZE (executes the statement) with representative data in safe environments. Indexes cost disk, memory and write work. Preserve approved PK, FK, UNIQUE and CHECK constraints; do not duplicate implicit indexes.

| Query pattern | Existing or candidate index to verify against migrations |
|---|---|
| Student list by creation | role, created_at, id candidate; compare approved existing indexes |
| Assignments by course/deadline | course_id, deadline |
| Exams by course/date/time | course_id, date, start_time |
| Lecture/section analytics | lecture_id or section_id, user_id, created_at; profile aggregation order |
| Notification counts | user_id, deleted_at, read_at |
| OTP expiration cleanup | expires_at |

Contains search (`LIKE '%term%'`) usually cannot use ordinary B-tree prefix lookup; preserve approved search semantics and test with 3,000–5,000 accounts before proposing full-text or specialized search. Avoid functions on indexed predicates where range predicates are equivalent. Compare plans before/after changes; do not add an index from this table automatically.

## 5. Redis caching strategy

Cache-aside: read Redis; on hit return permitted cached data; on miss load MySQL and populate. TTL (time to live) expires entries; invalidation removes or versions entries when source data changes. MySQL is authoritative. Redis cache never authorizes access. Approved initial TTLs:

| Data | TTL | Invalidation / freshness |
|---|---|---|
| Course catalog | 24 hours | Course creation/update |
| Academic levels | 24 hours | Level creation/update/deletion |
| Groups | 24 hours | Group creation/update/deletion |
| Course content metadata | 6 hours | Lecture/section/file/summary change |
| Lecture and section schedule options | 6 hours | Option or relevant exception change, semester reset |
| Admin dashboard statistics | 5 minutes | Bounded staleness; refresh/invalidate on relevant changes where economical |
| Content analytics | 5 minutes | Bounded staleness; avoid invalidation on every view if it defeats cache usefulness |
| Assignment statistics | 1 minute | Per-user scope; invalidate on submission changes, course selection, deadline/status changes |
| Notification counters | 30 seconds | Per-user scope; invalidate on delivery/read/delete/retention changes |

Longer TTL reduces rebuilds only when data is reused; increases stale-data exposure on failed invalidation and memory residency. TTL plus event-driven invalidation is the approved strategy. Cache names include module, schema/key version, resource ID, user/scope/filter where relevant, and semester ID/epoch for term data; e.g. `sim:cache:v1:term:42:courses:15:content`. Invalidation after successful commit, not before. Address stale-fill race (reader starts before writer commits, populates old result after invalidation) using coordinated versioned keys or per-key locks and generation checks; retry/reconcile failed invalidations. Exact implementation pending; TTL is fallback, not strong consistency. Bound key count, value size and TTL; small jitter must not exceed accepted freshness limits. Cache stampede is many concurrent rebuilds of one missing key; atomic lock with timeout and bounded wait prevents duplicate rebuilds. Cache avalanche is simultaneous expiration of many keys; stagger expiry. Cache penetration is repeated misses for nonexistent data; validate IDs and rate-limit; only bounded safe negative caching if needed. Cache poisoning is invalid/untrusted data being stored; populate through trusted services.

Check current account role, ban, auth_version, enrollment, team capacity, semester state and submission deadlines from authoritative state before protected operations. Redis logical DBs/prefixes do not isolate memory or eviction; isolate evictable cache from durable session/queue/lock workloads with distinct instances or an explicitly tested bounded non-evicting configuration. Redis outage: bounded cache fallback to MySQL, fail closed for unavailable authentication or security-critical limits, queue recovery, presence unknown; do not stampede database. Monitor hit/miss, evictions, memory, latency, lock waits and rebuild rates.

## 6. API performance engineering

Request lifecycle: browser -> edge -> Nginx -> PHP-FPM -> middleware/auth -> controller -> service -> MySQL/Redis -> resource serialization -> response. Illustrative 300 ms budget: network 60, edge/proxy 20, framework 30, auth/business 50, stores 70, serialization 20, headroom 50 ms. Not measured; percentile components cannot simply be added to derive end-to-end percentile.

Hybrid processing: login/authorization, schedule confirmation, membership changes, assignment confirmation and mandatory audit writes synchronous. Email delivery, push, AI and eligible file conversion queued; required durable business state committed first. Never report file ready before validation/conversion/publish; keep prior valid file until replacement succeeds where appropriate. If contract lacks processing status or 202/503 semantics, reconcile explicitly before implementing. No new routes or tables approved here.

Compress suitable JSON/HTML/CSS/JS/SVG with gzip or Brotli at sensible levels; avoid repeated compression of PDF/images; assess BREACH risk when secrets and attacker-controlled text share compressed responses. Payload optimization: project required fields and use existing API Resources, no arbitrary field removal. Debounce searches 300 ms initially (wait until input settles); throttle repeated UI events (limit frequency); deduplicate identical in-flight requests within same user/context; abort obsolete browser requests with AbortController (server may continue). Use WebSockets for event-driven updates instead of continuous polling; reconnect with bounded exponential backoff/jitter and reconcile state after reconnect. 1,500 users polling every 30 seconds produce 180,000 requests/hour, exceeding daily planning volume.

| HTTP content | Policy |
|---|---|
| Content-hashed public JS/CSS/images | public, max-age=31536000, immutable |
| SPA HTML and service worker script | no-cache (revalidate) |
| Truly public levels/groups | public max-age=300 only if response independent of user/session and contains no Set-Cookie or private data |
| Authenticated API/profile/admin/OTP | no-store by default; bypass shared caches |
| Private educational files | no-store by default; no public CDN caching |

`no-cache` allows storage with revalidation, `no-store` prohibits HTTP cache storage; `private` restricts shared caches. ETag identifies representation, If-None-Match can return 304 for unchanged permitted public assets; still a request. Never allow a 304 or edge cache hit to bypass authorization. PWA service worker must not persist private data in Cache Storage by default; clear transient user state on logout/account switch. TLS and cookie/CSRF policy retained.

## 7. Concurrency management

Concurrency means overlapping operations; parallelism means simultaneous execution. Race condition occurs when ordering changes correctness. Pessimistic locking obtains locks before mutation; optimistic locking checks a version/condition at write; atomic operations execute as indivisible updates. ACID: atomicity, consistency, isolation, durability. Deadlock: cyclic wait for locks; enforce consistent lock order, short transactions, appropriate indexes and bounded retry of the entire safe transaction. Retries must not duplicate external side effects.

| Operation | Protection |
|---|---|
| Join team/accept invitation/request | Lock common team row before checking capacity; unique project/user constraint; all membership paths follow protocol |
| Schedule confirmation | Serialize per student; validate current options, conflicts, 13–21 credits, active term inside transaction |
| OTP | Atomic failed-attempt count and single-use verification/proof consumption |
| Registration | Unique identifiers and ban policy; handle uniqueness conflicts |
| Assignment submission | Recheck server deadline/status within coordinated transaction |
| Semester end/reset | Exclusive coordination gate shared by writers and jobs; stale semester rejection; preserve atomic reset |
| Role/ban/password changes | Authoritative auth_version increment in transaction; revoke sessions/sockets; retry cleanup |

Exact locks, ordering and reset guard durability require implementation review. Do not rely solely on expiring Redis locks for database invariants. Test concurrent access, retries, stale queued work and deletion races.

## 8. Queue optimization

Redis queues decouple work from requests. Job is a unit of work; worker executes it. Suggested logical queues: `critical` (OTP mail), `notifications`, `files`, `ai`, `maintenance`. Reserve worker capacity for OTP; merely ordering queues does not preempt a long running job. Separate heavy conversion/AI workers with strict CPU/memory/concurrency limits; initially few workers, measured on target machine. Laravel Horizon optional if overhead acceptable. Retry transient failures only; backoff delays retries, jitter spreads them; timeout bounds runtime; worker timeout < retry_after with margin. Idempotency means repeated attempts do not create unintended extra effects. Use stable event/operation identifiers and reconciliation; exactly-once external email/push cannot be assumed. After-commit dispatch avoids rolled-back events but commit/enqueue gap remains; recover missing work and decide whether durable outbox is necessary (no schema change approved). Failed jobs inspect/redrive safely; redact sensitive payloads. Queue lag measures wait before processing; depth counts pending jobs; backpressure limits admission when workers cannot keep up. Recheck file version, term, user status and quotas before side effects. Expired/superseded OTP must not send; ensure useful validity after delivery under approved security rules. Gemini quota exhaustion defers generation; provider errors must not trigger unlimited retries. No paid fallback.

## 9. File delivery performance

Keep PDF and summary JSON private outside MySQL; database stores metadata/path. Existing size/format rules remain unchanged. Stage and validate uploads, scan and isolate converter with resource/time limits, publish only valid output, cleanup after commit and reconcile orphan files. File streaming avoids loading full content into PHP memory. HTTP Range requests permit partial reads; valid ranges return 206, invalid ranges 416 as applicable. Authorize each request in Laravel, then return X-Accel-Redirect to an Nginx internal location that maps validated opaque file paths; no direct public location or path traversal. Nginx handles transfer and range behavior; test multi-range limits, MIME and disposition, slow clients, revocation and cache bypass. Already sent bytes cannot be recalled. Track first-byte latency, transfer throughput, concurrent streams, bytes and storage. No public file caching or permission bypass for performance. Private local persistent volume initially; shared private storage needed if scaling to multiple nodes.

## 10. Frontend performance

React/Vite production build; Nginx serves static assets under same origin as API. Code splitting divides bundle into chunks; lazy loading loads route/components when needed (PDF viewer, admin routes); tree shaking removes unused exports when build permits; memoization reuses results or avoids unnecessary renders when measured; virtualization renders visible portion of large lists. Profile React and browser network; avoid speculative memoization. Use bounded client-side request dedup, cancellation, search debounce, reconnect/resync and static-only PWA cache. Optimize images, fonts and bundle size; preserve Arabic RTL and accessibility. Core Web Vitals targets at P75: LCP <=2.5 s (main content), INP <=200 ms (interaction responsiveness), CLS <=0.1 (layout shift). Measure representative mobile/desktop and network conditions, not only local fast hardware.

## 11. Resource management

CPU executes work; RAM holds working data; disk persists files/data; IOPS counts storage operations per second; file descriptors represent open sockets/files. Bottleneck is resource that constrains throughput; saturation indicates queued work. Start PHP-FPM + OPcache (compiled PHP bytecode caching). Tune FPM children from measured per-worker memory, CPU and DB limits; no fixed count until benchmark. Octane keeps Laravel loaded between requests; evaluate only if bootstrap is a demonstrated bottleneck and test cross-request state leakage. Limit conversion, AI, auth and DB concurrency; avoid oversubscribing CPU. Bound logs, temp files, Redis cache, connection pools and worker lifetimes. Monitor disk headroom and OOM events.

Illustrative 12 GB budget, contingent on VM allocation (not measured): MySQL 3 GB, PHP-FPM 2 GB, Redis 1 GB, queue workers 1.5 GB, Reverb 0.75 GB, OS/Nginx 1.25 GB, monitoring 0.5 GB, headroom 2 GB. Total 12 GB. Separate Redis roles within budget. If unavailable, recompute; no commitment to particular machine specs. CPU is shared by all services; prioritize essential traffic, isolate or schedule expensive tasks. Set container resource limits only after tests; avoid starving critical workloads.

## 12. Scalability strategy

Vertical scaling increases resources on one machine; horizontal scaling adds instances; load balancer distributes requests. Stateless web instances use shared authoritative MySQL and Redis sessions, not local request state; also need shared private files, synchronized keys, distributed coordination, Reverb scale strategy and singleton scheduler. Modular monolith remains one deployable backend with module ownership; do not adopt microservices, sharding, read replicas or partitioning prematurely. Replicas distribute reads but may lag; partitioning divides a table's physical storage; sharding splits data across databases. Connection pooling reuses connections where supported; bound total connections across services. Scale only in response to measured bottleneck and available free resources. One VM is a single point of failure; backup and restore mitigate loss but not downtime.

## 13. Capacity planning and zero-cost deployment

100,000 requests/day averages about 1.16 requests/s, but bursts matter; 50 RPS for one hour alone consumes 180,000 requests, hence sustained test rate is not a 24-hour traffic assumption. Little's Law L = lambda * W in stable conditions: 150 RPS and mean 0.2 s gives 30 average in-flight requests. 1,500 concurrent connected users may have more WebSocket connections due to devices/tabs; test realistic mixed load and reconnect storm. Workload mix, active hours, file sizes, mail bursts and actual model quota remain unknown. Example PDF traffic: 1,500 daily readers * 3 PDFs * 5 MB * 30 days = 675 GB/month, excluding other traffic and retries; measure actual usage.

Candidate infrastructure (not provisioned): Oracle Cloud Always Free ARM VM; Ubuntu, Docker Engine/Compose, Nginx, PHP-FPM/OPcache, MySQL Community, Redis, Laravel workers/Reverb/scheduler and persistent private volumes. React static build and Laravel share `sim-platform.com` origin; Cloudflare Free DNS/proxy/TLS, GitHub Actions CI/CD, Brevo free transactional email, Gemini free API, Let's Encrypt where needed, encrypted off-site backup via free storage with hard limits. Prefer self-hosted open-source monitoring (minimal footprint first). ARM image/converter compatibility, VM capacity, quotas, card verification, region latency, idle reclamation, domain availability and renewal price must be verified before commitment. Previously discussed 2 OCPU/12 GB/200 GB/10 TB are planning assumptions, not verified in this turn; no guarantee of free allocation or continued provider plans. Render sleep/ephemeral storage unsuitable as full production replacement; do not switch MySQL to PostgreSQL just for hosting.

Strict no automatic charges; domain purchase/renewal only exception. No paid trial dependency, no PAYG upgrade, no overage-enabled services without hard spending prevention. Exclude R2 initially due to overage risk. Budget alerts alone are not hard caps. Confirm actual plan controls for each service before activation. Quota management: suggested 70% early alert, 85% reduce nonessential work, 95% reserve remaining quota, 100% defer/reject affected operations. Provider hard caps last line of defense. Track quotas centrally with safe concurrency and reconciliation; never bypass provider limits. Brevo planning assumption 300 emails/day: 3,000 registrations require at least 10 days at full allocation, more with resends and privileged OTP/recovery. Reserve auth capacity; stagger onboarding. Gemini quota exhaustion leaves PDF accessible and summary pending; no paid fallback. GitHub Actions exhaustion -> manual deployment or wait. Storage full -> stop new uploads, approved retention only. Load shedding rejects excess requests with appropriate 429/503 and retry guidance; rate-limit unfair traffic and protect critical operations. Confirm API contracts before adding statuses. Encrypt backups, test restore, keep copy outside primary VM/account where feasible; do not commit database dumps to GitHub. Provider quota and zero-cost viability remain release gates.

## 14. Load and stress testing

Use k6 OSS from separate load generator with synthetic data and authorized staging environment. Smoke = small correctness check; load = expected traffic; stress = increasing rate to find limit; spike = sudden burst; soak = long duration to detect leaks; regression = compare repeatable baseline after changes. Proposed test protocol (not previously fixed): smoke 5 minutes; 50 RPS 20 minutes; 150 RPS 5 minutes; ramp toward 300 RPS with stop thresholds; soak 2 hours at realistic lower rate; separate 1,500+ socket test with reconnect bursts. Adjust to observed workload and free limits; do not run on shared production without controls. Include warm and cold cache runs. Seed representative 3,000 and 5,000 user datasets, realistic courses, views, schedules, teams, notifications and assignments. Mock email/Gemini to prevent quota exhaustion in load tests; separately test real integration within quotas. Record offered/completed RPS, dropped iterations, latency by route, 4xx/429/503/5xx, CPU/RAM, DB queries/locks, Redis hits/evictions, queue lag, file throughput and socket resource consumption.

| Scenario | Acceptance evidence |
|---|---|
| Login burst | Hashing and limits retained; auth latency measured separately |
| Catalog and course content | Cache behavior, no N+1, no cross-user access |
| Schedule confirmation | Correct credit/conflict constraints under concurrency |
| Team joins | No duplicate membership or excess capacity |
| Assignment/exam traffic | Correct deadlines/visibility and bounded latency |
| Mass notifications | Queue drain, no duplicate recipients, quota-aware push |
| PDF delivery | Authorized ranges, bounded memory, throughput |
| WebSockets | Connection capacity, reconnect and revocation |
| Reset during load | No stale jobs or partial database reset |
| Redis/provider failure | Fail closed, bounded fallback and recovery |

Example ordinary-route k6 thresholds: `p(50)<=200`, `p(95)<=300`, `p(99)<=500`; server 5xx rate <0.001 via dedicated metric. Generic http_req_failed may include expected 4xx, so classify outcomes explicitly. Do not hide rejected/dropped load behind low 5xx. Validate business invariants and security during stress. Failure of target requires profiling, tuning and retest or explicit revision of SLO; do not claim achieved performance based on design alone.

## 15. Monitoring and observability

Metrics are numerical time series; logs record events; traces follow requests across components. RED: rate, errors, duration; USE: utilization, saturation, errors. Collect request latency histograms by route template, throughput/status, PHP worker saturation, CPU/RAM/disk/IO, MySQL query latency/lock waits/connections, Redis memory/hits/evictions, queue depth/age/failures, WebSocket connections/reconnects, provider quota and backup age. Avoid high-cardinality user IDs in metric labels; never log passwords, OTP, session tokens or private content. Correlation IDs connect safe logs to requests. Begin with Laravel logs, OS metrics, slow query log, queue metrics and external uptime check; Prometheus/Grafana OSS, Horizon and Uptime Kuma optional based on overhead. Uptime monitor on same VM cannot independently detect VM outage. Alert Owner on sustained SLO breaches, disk pressure, OOM, queue delays, quota thresholds, backup failure and service downtime; tune alert windows after baseline. Define runbooks for overload, Redis failure, provider exhaustion, restore and rollback. Use bounded retention and sampling; monitoring cannot consume resources needed for app. Establish baseline then repeat after deployments.

## 16. Alignment, open work and release gates

Reviewed architecture and security v1.3/its alignment review for the authoritative security and operational constraints. This document does not change existing module ownership, schema or 129-route baseline. Earlier security SLO hypotheses are reconciled in section 2; route-specific exceptions and async response states still require contract review. Cache invalidation race handling, durable reset guard, commit-to-enqueue recovery, exact worker counts/timeouts, Redis isolation, actual host quotas, file processing lifecycle, backup retention/RPO/RTO and monitoring deployment remain implementation choices. No additional schema or paid service is authorized here. Proposed test durations, resource allocations and queue names are engineering defaults, not measured results. Before release: provision free resources with no billing exposure; confirm domain; verify ARM compatibility; implement and test security/integrity; run workload and failure tests; establish measured SLOs; prove restore and quota controls; document residual risks. No benchmark, deployment, code or migrations executed for this document.

## 17. Next phase

AI Summary Engineering Design: PDF ingestion, Gemini integration and model selection, prompt and structured JSON schema, validation, renderer compatibility, grounding and prompt-injection defense, quality evaluation, quota management, retries, stale file protection and lifecycle. Then Implementation Planning, backend implementation, frontend integration, admin dashboard, continuous testing, deployment and production operations.

## 18. Implementation references

Official documentation to consult for selected versions and current provider terms before implementation (not freshly verified in this documentation turn):

- MySQL: https://dev.mysql.com/doc/refman/8.4/en/optimization.html
- Laravel: https://laravel.com/docs (Eloquent, cache, queues, Horizon, Reverb, Sanctum, Octane)
- Redis: https://redis.io/docs/latest/
- Nginx: https://nginx.org/en/docs/
- HTTP caching: https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching
- Core Web Vitals: https://web.dev/articles/vitals
- k6: https://grafana.com/docs/k6/latest/
- Oracle Free: https://www.oracle.com/cloud/free/faq/
- Cloudflare: https://developers.cloudflare.com/
- Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Brevo: https://www.brevo.com/pricing/
- GitHub billing: https://docs.github.com/en/billing

## Implementation planning alignment — 2026-12-02

D16 requires job-specific timeout and retry policies, reconciliation and at most three attempts for safely retryable deadlock transactions. Finalize settings before affected work. D19 requires dated infrastructure and cost evidence. No runtime workloads, restore evidence or service quotas were measured in planning.
