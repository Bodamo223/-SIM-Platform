# SIM module dependency map

The nine business modules appear below. Admin Dashboard queries authorized data through their read services and owns no business table. AI Summary is a Courses capability.

| Owner | Depends on or provides |
|---|---|
| IdentityAccess | Provides actor/session/OTP and academic lookups. Account creation uses notification preferences. Logout uses push cleanup. Deletion calls owning-module services. |
| SemesterManagement | Uses Owner identity/proof and audit. Exposes active semester and term fence. Coordinates cleanup through module services. |
| Courses | Supplies catalog/options, files, analytics and AI. Uses persisted selection projections for protected reads and schedule invalidation service for administrative changes. |
| UserSchedule | Uses Courses catalog/options and semester fence. Supplies confirmed access and invalidation. Calls project membership cleanup on course removals and coordinates assignment-history contract. |
| Assignments | Uses course access, active term, Audit Log and notification recipient services. Owns status and its statistics. |
| Exams | Uses active term, persisted selections, Audit Log and notifications. Owns conflict and expiry policy. |
| ProjectsTeams | Uses persisted selections, term fence, Audit Log and notifications. Owns memberships, pending requests and lifecycle cleanup. |
| Notifications | Provides recipient persistence and event delivery primitives before producer features. Integrates with IdentityAccess through explicit ownership and account checks. |
| AuditLog | Uses actor snapshots from authorized mutations. Provides atomic writer before administrative features. |
| AdminDashboard | Consumes authorized module query projections. No mutation access. |

## Cross-module sequencing

- IA-01 → AUD-01 → NOT-01 → NOT-02/04. The preferences foundation precedes IA-03. Shared push ownership service precedes login/logout endpoints in IA-04.
- IA-02 provides OTP before student registration or privileged login. SEM-02 provides the term fence before enabling term-scoped writes.
- CR-03 delivers options before SS-01/02. SS-02 supplies selected-course access independently of SS-03 endpoint enablement. SS-04 supplies invalidation before CR-06/07. This separates read and mutation dependencies between Courses and UserSchedule.
- CR-08 → AI-01 → CR-09. File publication can use disabled AI lifecycle hooks before generation and provider work. AI-02 is the authorization prerequisite for live AI-07 tests.
- LIFE-01 defines cross-module protocols before destructive operations. PRJ-06 and ASG-04 precede the schedule confirmation path. LIFE-02 integrates cleanup before LIFE-03 and LIFE-04.
- FE-01 runs early. Each integration task checks its API contracts with precision fixtures. VER-02 checks the base release with AI disabled. DEP-04 separately depends on the authorized quality gate.

## Task graph check

The CSV lists prerequisites for every active successor. Static topological sorting visited 88 of 88 rows across 224 dependency edges, including the disconnected cancelled CR-05 record. No active task depends on CR-05. Independent tasks can be ordered within the constraints and the WIP limit. Edges may cross milestone boundaries.

One valid task order:

FND-01 → FND-02 → FND-03 → AI-03 → FND-04 → AI-02 → FND-05 → FND-06 → FND-08 → FND-07 → FND-09 → FE-01 → IA-01 → DEP-01 → IA-02 → AUD-01 → NOT-01 → IA-03 → NOT-02 → NOT-04 → IA-04 → SEM-01 → IA-05 → IA-06 → IA-07 → IA-08 → SEM-02 → CR-01 → NOT-03 → NOT-05 → AUD-02 → SEM-03 → CR-02 → CR-03 → LIFE-01 → SS-01 → SS-02 → CR-08 → CR-04 → SS-04 → AI-01 → CR-06 → CR-09 → CR-13 → CR-07 → CR-10 → ASG-01 → AI-04 → CR-11 → ASG-02 → ASG-04 → AI-05 → EXM-03 → CR-12 → ASG-03 → EXM-01 → PRJ-01 → AI-06 → EXM-02 → PRJ-04 → PRJ-06 → FE-06 → SS-03 → PRJ-02 → PRJ-03 → LIFE-02 → AI-07 → SS-05 → PRJ-05 → LIFE-03 → LIFE-04 → DASH-01 → FE-02 → FE-03 → FE-04 → VER-01 → FE-05 → VER-02 → VER-03 → VER-04 → VER-05 → DEP-02 → DEP-03 → DEP-04 → OPS-01 → OPS-02 → OPS-03.
