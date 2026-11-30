# SIM — Final API Engineering Review (revision 2)

Status: approved amendments applied; static route inventory verified; full requirements reconciliation and runtime verification pending. Originals preserved.

## Changes applied
- Course type: required ENUM specialization/faculty/university, no default. Updated Courses PRD, database design, API resources/create/update, Schedule Builder PRD/API and key-level Mermaid ERD. The SVG from the earlier baseline is not included; relationships remain unchanged. Existing rows require explicit classification.
- Student course list: search, category filter, per-course counts and unfiltered aggregate statistics. Kept catalog and management list, and collection and individual content reads. Response shape is a delegated engineering choice; validate with React.
- Projects: remove only GET /projects/{project} and GET /admin/projects/{project}; keep PATCH/DELETE mutations. GET projects includes course and own team; list all teams including full teams. Full teams remain ineligible for join requests/acceptances. Individual team-detail visibility unchanged pending privacy review.
- Password changes: unified email OTP, current password still required for self-deletion; revised Identity PRD §8.1.
- Central routes/api.php loading, no duplicate provider route registration.
- Frontend mock properties do not establish requirements. No GitHub edits.

## Static inventory
| Module file | Method/path templates |
|---|---:|
| SIM_Admin_Dashboard_API_Design.md | 5 |
| SIM_Assignments_API_Design.md | 10 |
| SIM_Audit_Log_API_Design.md | 2 |
| SIM_Courses_API_Design.md | 30 |
| SIM_Exams_API_Design.md | 7 |
| SIM_Identity_and_Access_API_Design.md | 30 |
| SIM_Notifications_API_Design.md | 14 |
| SIM_Projects_and_Teams_API_Design.md | 25 |
| SIM_User_Schedule_API_Design.md | 8 |
| Total | 131 |

No duplicate normalized method/path templates. This checks the Markdown route tables, not Laravel routing or runtime behavior. Restrict numeric IDs and contentType; register literals before dynamic paths. The count excludes framework endpoints and expansion of shared lecture/section templates.

## Remaining gates
- Projects reassignment policy and audit scope conflict; dashboard project deadlines are not supported by Projects PRD. Global search links must use project list/team routes rather than removed detail GETs.
- Course prerequisites representation, detailed category subtypes/graduation requirements not authorized by the three-value decision; reconcile legacy UI labels before integration. File replacement is currently delete then upload; direct atomic replacement not approved. View deduplication and proof of successful display need technical design; client reports cannot prove viewing.
- Semester ownership and reset scope, concurrency locks, stale jobs, exam expiry and change recipients, assignment deadline extension rules, notification category/week/recipient rules and shared browser subscriptions.
- OTP challenge and proof security, session revocation on recovery, role/profile permissions, presence boundaries, CSRF/CORS, rate limits, file access, JS integer handling.
- Verify exact frontend response schemas, migration execution, actual route:list, authorization matrix, integration/concurrency tests and all remaining PRD conflicts before release. No claim of zero bugs or complete line-by-line reconciliation.

Only approved business changes were applied; existing unrelated PRDs remain unchanged.

## Security alignment revision
Identity login uses student_id; privileged login and Owner step-up reuse OTP endpoints. Email change is two-stage; session epoch and timeouts enforced on protected routes. Semester end and role changes accept verification_token. No new method/path templates; runtime and cross-store tests pending. See SIM_Security_Design_v1.3.md and security alignment review.


## AI alignment 0.2
Two new Courses POST action templates (summary/retry, summary/withdraw), existing summary GET retained. Count is static design inventory, not runtime verification. Review authorization, stale state, error contracts and actual route:list after backend implementation.
