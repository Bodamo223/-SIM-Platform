# Architecture decision register
Accepted decisions are consolidated below; refer to detailed source for context. Candidate options and unresolved choices remain in OPEN_DECISIONS.

| ADR | Decision | Rationale / tradeoff | Source |
|---|---|---|---|
| 001 | Modular monolith Laravel + MySQL | Transactional consistency and manageable deployment; enforce boundaries in application | Detailed architecture |
| 002 | Native module folders, services/events | Avoid unnecessary abstraction; require ownership discipline | Detailed architecture |
| 003 | Redis sessions, Sanctum cookies, auth_version | Server-side revocation; Redis dependency | Security v1.3 |
| 004 | Student ID login + privileged email OTP | Matches campus identity; email OTP not phishing-resistant | Security v1.3 |
| 005 | Hard deletion + historical snapshots | Release identifiers and preserve audit context; coordinated cleanup | Identity DB / Audit DB |
| 006 | One confirmed schedule, 13–21 credits | Simple state; student manually reflects college registration | Schedule PRD |
| 007 | No course deletion; course type enum | Stable catalog and constrained categories | Courses PRD |
| 008 | SemesterManagement coordinates current-term reset | Permanent semester identity with academic content cleanup and mutation fencing | D01/D02 |
| 009 | Transactional audit, async side effects | Reliable audit; retry external failures | Audit PRD / architecture |
| 010 | Redis cache-aside + after-commit invalidation | Read performance; stale cache risks | Performance design |
| 011 | Private files, authorized delivery | Prevent public access; server storage cost | Security / performance |
| 012 | Gemini Flash single configured model, native PDF | One generation per source version; free quota dependency | AI alignment 0.2 |
| 013 | Typed JSON + React registry | Flexible educational content; 28 renderers need validation | AI schema |
| 014 | Durable AI state + claim fencing | Crash/stale-job protection; extra metadata | Courses DB |
| 015 | Free-only infrastructure target | No overages; capacity and availability not guaranteed | Performance design |

## Owner approvals — 2026-12-02

All rows below record accepted direction. Implementation and verification evidence is pending unless explicitly noted in the progress register.

| Decision | Accepted direction | Task references |
|---|---|---|
| D01 | SemesterManagement owns semesters, current-term reads, start/end, reset coordination and mutation fencing. Each module owns its cleanup. Nine business modules plus read-only Admin Dashboard. No new table or route. | SEM-01 SEM-02 LIFE-01 LIFE-04 |
| D02 | Retain completed IDs, numbers and start/end dates permanently. Purge academic content within the established reset boundary. Fence jobs with the original semester identity. | SEM-01 SEM-02 LIFE-04 |
| D03 | Remove all course prerequisite storage, display, enforcement and relationships. Students choose courses they registered through the college. Preserve credit and overlap rules. Obtain authentic missing codes independently. | CR-01 CR-02 SS-02 CR-05 |
| D04 | Audit successful administrative project creation, modification, deletion and leader reassignment. Exclude student team operations and automatic leadership succession. | AUD-01 PRJ-03 PRJ-04 |
| D05 | Audit manual AI retry and withdrawal as update on ai_summary using safe status snapshots and actor information. Automatic attempts use operational logs. Exclude summary content, raw responses and secrets. | AUD-01 AI-04 AI-05 |
| D06 | Deny direct student email edits by Admin/Owner. Student self-change requires control of both addresses through OTP. Recovery without old email, privileged self-edit and unspecified admin fields remain restricted pending clarification. | IA-05 IA-06 |
| D07 | Revoke all sessions after successful email change. Require Owner OTP step-up for semester start and end/reset. Preserve remaining auth and session rules. | IA-02 IA-05 SEM-03 LIFE-04 |
| D08 | New/changed deadlines must be strictly future by server time. Missing status means not_submitted before deadline and missed at/after it. Persist explicit actions as required. Eligible missed status returns to not_submitted on future extension. Keep consistent, concurrency-safe statistics. | ASG-01 ASG-02 ASG-03 ASG-04 |
| D09 | Exam expires at end time. Student listing excludes it and admin management retains it. Notify old-only and new course audiences on reassignment, once for the overlap. Protect details from unauthorized recipients. | EXM-01 EXM-02 |
| D10 | Successful membership cancels other pending invitations and join requests in the same project. Students can request again after leaving. No time-based expiry. Preserve consistency under concurrent acceptance/deletion. Resolve the cancellation representation if the existing contract cannot express it. | PRJ-02 PRJ-06 |
| D11 | One active exception per original option/date. Revoke before replacing. Temporary conflicts notify without altering selections/status. Permanent invalidation of selected options makes schedules incomplete. | CR-03 CR-06 CR-07 SS-04 SS-05 |
| D12 | Use eight approved categories and Cairo Today/Yesterday/Older grouping. Enforce subscription ownership through shared-browser account switches, logout, ban and expiration. Retain notifications for 30 days. | NOT-01 NOT-02 NOT-03 NOT-04 NOT-05 |
| D13 | Record student/content views only on successful client-reported PDF display and deduplicate within 30 minutes with concurrency-safe idempotency. A display report cannot establish reading. | CR-11 CR-12 FE-04 |
| D14 | Serialize DB identifiers as decimal strings in responses. Keep BIGINT UNSIGNED storage. Reconcile request IDs, route parameters, examples and frontend behavior. | FND-08 FE-01 VER-02 |
| D15 | Publish only after validation, conversion, compression and storage succeed. AI processing is independent and asynchronous. Evaluate conversion timing without adding a staging table or upload endpoint. | CR-09 CR-10 AI-01 |
| D16 | Approve explicit audit allowlists, atomic transactions, consistent lock ordering, up to three safe deadlock attempts, job-specific policy, reconciliation and stale-job protection. Fourteen-day operational log retention is proposed. Finalize exact settings before affected work. | FND-07 LIFE-01 AUD-01 AI-04 OPS-02 |
| D17 | Keep live Gemini calls disabled until dated model, policy/age eligibility, document permission, quota and billing controls verify. No paid fallback. | AI-02 AI-07 DEP-04 |
| D18 | Obtain missing electives, syllabi and real materials. Check all 28 content candidates and seek approval for changes justified by evidence. | CR-02 AI-03 |
| D19 | Verify hosting/capacity, free availability, encrypted offsite backups, email quotas, domain availability and costs before deployment. No paid auto-upgrade. | DEP-01 DEP-02 DEP-03 |
| D20 | After AI backend work verify real PDFs, generation schema and JSON, factual and educational quality, and renderer compatibility against existing acceptance criteria. Gate activation on evidence. | AI-07 FE-06 DEP-04 |
| D21 | Verify actual MySQL types, FK/CHECK/unique constraints, indexes, UTC DATETIME, migration order, rollback and transaction/concurrency integrity. | FND-07 VER-01 |
| D22 | Keep five AI states. Automatic generation has at most three attempts including initial for retryable failures. Never automatically retry policy rejection. Limit manual retry to one per file per day, prevent delete/reupload abuse, enforce shared quota and use safe student statuses. Finalize attempt accounting without new tables/states. | AI-01 AI-04 AI-05 AI-06 |

## Foundation decision — frontend Git history

The Owner approved discarding independent frontend ancestry for the Monorepo. FND-01 and FND-02 preserve the current source files and working changes. ENG-01 verifies a single root, ordinary tracked frontend files and a reproducible checkout.
