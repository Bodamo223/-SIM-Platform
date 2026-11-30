# Open decisions and readiness gates
No invented approval. Resolve design decisions with Owner during first implementation-planning checkpoint; do not implement affected features until resolved. Tests belong during/after implementation as indicated.

| ID | Decision / gap | Recommendation (not approved) | Gate |
|---|---|---|---|
| D01 | Semester lifecycle owner | UserSchedule owns semester lifecycle coordination; Courses owns options | Before migrations/reset |
| D02 | Ended semester rows | Retain minimal semester dates/IDs, no content archive | Before reset |
| D03 | Informational prerequisites, missing course codes for named university subjects | Approve display representation and real catalog identifiers; no synthetic IDs | Before catalog implementation |
| D04 | Projects audit PRD conflicts with Audit Log PRD | Audit admin project CRUD and leader reassignment only | Before project mutations |
| D05 | AI retry/withdraw audit mapping | Existing update enum + ai_summary entity and safe status snapshots | Before AI mutations |
| D06 | Administrative email edits bypass old/new verification; privileged self-profile rights | Explicitly decide allowed fields and takeover-resistant verification; deny unspecified permissions | Before Identity implementation |
| D07 | Email change session revocation and Owner semester-start step-up | Revoke all sessions on email change; step-up on start as well as end | Before Identity/semester implementation |
| D08 | Assignment extension still past; status row initialization | Remain missed if deadline still elapsed; decide eager vs lazy with concurrency tests | Before assignments |
| D09 | Exam expiry and course-change recipients | End time exclusive; notify union of affected old/new course audiences without leaking content | Before exams |
| D10 | Pending join requests after acceptance, cancellation/expiry | Keep pending but block acceptance while in team; confirm cancellation/expiry separately | Before projects |
| D11 | Duplicate active schedule exception and conflict details | One active exception per option/date; confirm exact invalidation and notification behavior | Before schedule exceptions |
| D12 | Notification categories, weekly/date grouping, shared-browser push ownership | Explicit recipient and subscription lifecycle matrix | Before notifications |
| D13 | Views deduplication and successful display | Best-effort client event, idempotency design; cannot prove a human viewed PDF | Before analytics |
| D14 | JS integer safety and API resource details | Serialize IDs as strings if approved; verify actual frontend contract | Before API integration |
| D15 | PDF conversion async vs published upload contract | Preserve ready-only publication; design staging separately if required | Before file handling |
| D16 | Exact snapshot allowlists, operational log retention, lock ordering, reconciliation intervals, worker/timeouts | Document in implementation planning and test | Before affected code |
| D17 | Provider terms, under-18 eligibility, permission to send PDFs, exact model ID and disabled billing | Verify official terms and account; keep AI disabled until resolved | Before provider calls/activation |
| D18 | Elective names, syllabi, real lectures and 28-block coverage | Obtain missing course list and revise candidate schema if needed | Before AI production acceptance |
| D19 | Deployment free capacity, offsite encrypted backup, mail quota, domain availability | Verify real infrastructure; no paid auto-upgrade | Before deployment |
| D20 | Production PDF limits, schema complexity, Gemini compatibility and factual quality | Test with authorized samples after backend; no production guarantee | After backend / testing |
| D21 | Database timestamp conventions, migration ordering and actual FK/check enforcement | Verify MySQL/Laravel behavior in migrations | Backend implementation |
| D22 | AI failure/policy distinction and attempt lifetime across delete/reupload | Enforce shared quota; confirm abuse controls and safe student status mapping | Before AI generation |

Runtime gates: migration up/down and schema inspection; route:list inventory; authorization/CSRF/OTP/ban/revocation; transactions and concurrent term reset; queue crash recovery; provider integration (after backend); frontend RTL/renderers/accessibility; human AI rubric and load/security/restore testing before release. No tests executed against running application here.
