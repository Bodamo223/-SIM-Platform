# SIM Platform implementation plan

**Planning baseline 2026-12-02.** Proceed to M00 after accepting this planning baseline. Feature implementation and production activation require the gates in the [Open Decisions Register](../00-governance/OPEN_DECISIONS.md).

The Owner develops the backend and tests manually. Follow the [development workflow](SIM_Development_Workflow.md), [architecture map](SIM_Module_Dependency_Map.md), [migration plan](SIM_Migration_Plan.md) and [test strategy](SIM_Test_Strategy.md). The [ADR Register](../00-governance/ADR_REGISTER.md) records approvals D01–D22. The [backlog](SIM_Implementation_Backlog.csv) and [RTM](../00-governance/RTM.csv) connect requirements, contracts, tasks and acceptance cases. GitHub Issues and Projects will track live work after setup.

## Milestones

| ID | Milestone | Exit outcome | Backlog | Cancelled |
|---|---|---|---|---|
| M00 | Project Foundation | Repository baseline, private workflow, reproducible dev/test, analysis tools | 9 | 0 |
| M01 | Identity & Access | Identity schema, OTP, profiles, sessions and administration | 8 | 0 |
| M02 | Semester Management | Stable lifecycle guard, read, Owner start step-up | 3 | 0 |
| M03 | Courses Core | Course catalog, options, credit and exceptions | 6 | 1 |
| M04 | User Schedule | Confirmed access and safe schedule changes | 5 | 0 |
| M05 | Courses Educational Content | Ready-only file publication, delivery and analytics | 6 | 0 |
| M06 | Assignments | Lazy status projection, atomic actions and statistics | 4 | 0 |
| M07 | Exams | Conflict-safe exams, expiry and private audiences | 3 | 0 |
| M08 | Projects & Teams | Unique team membership, cancellation and scoped administration | 6 | 0 |
| M09 | Notifications | Preferences, recipients, inbox and account-safe push | 5 | 0 |
| M10 | Lifecycle Integration | Owning-module cleanup, account deletion and semester reset | 4 | 0 |
| M11 | Audit Log & Admin Dashboard | Audit retention and read-only dashboard projections | 3 | 0 |
| M12 | AI Summary System | Independent AI generation and explicit activation gates | 7 | 0 |
| M13 | Frontend Integration | Incremental contract evidence and product journeys | 6 | 0 |
| M14 | System Testing & Verification | MySQL, API, concurrency, security, performance, recovery and UAT evidence | 5 | 0 |
| M15 | Deployment & DevOps | Isolation, capacity and cost verification, release/rollback and optional AI gates | 4 | 0 |
| M16 | Production Operations | Retention, alerts, restore and post-release health | 3 | 0 |

## Sequencing and release

Use task dependencies over milestone order. Bring AUD-01, NOT-01/02/04, IA-02 and SEM-02 forward. Build catalog/options before schedule and confirmed-course access before protected content. Create the AI schema and hooks with disabled provider integration before publishing files. Design and implement owner cleanup before account delete and semester reset. Verify frontend contracts throughout development. Keep provider and curriculum checks independent of ordinary PDF delivery and base production deployment.

The base release requires verified migrations and routes, security and performance acceptance, deployment and restore evidence, and Owner sign-off. AI activation has separate gates for provider eligibility, curriculum, quality, quota and cost. Use the release checklists linked in the test strategy.

## Risk register

| Risk | Impact | Mitigation | Owner | Verification |
|---|---|---|---|---|
| Frontend source files or unpublished edits are lost | High | Compare source files and working changes with the rollback snapshot and verify a clean clone | Owner / Foundation | FND-01, FND-02 |
| Credentials or runtime artifacts enter history | High | Inventory tracking and ignore behavior, use secret protection and private access, review archive and backup scope | Owner / Foundation | FND-06 |
| Bad migration or FK order breaks restore | High | One initial migration per business table, dependency checks, isolated reverse rollback and restore rehearsal | Owner / Foundation | FND-07, VER-01, DEP-03 |
| Reset, deletion or reassignment races corrupt data | High | Per-operation lock order, term fence, module cleanup and bounded retries for safe deadlocks | SemesterManagement / module owners | LIFE-01–04, VER-03 |
| OTP, session or browser push state crosses account boundaries | High | Dual proof, epoch revocation, denied privileged bypass, endpoint ownership and dispatch rechecks | IdentityAccess / Notifications | IA-02/04/05, NOT-04/05, VER-03 |
| Pending team acceptance exceeds capacity or revives cancelled requests | High | Atomic revalidation, membership uniqueness and cancellation contract | ProjectsTeams | PRJ-02/06 |
| Identifier truncation changes resource identity | High | Unsigned bounds, decimal string JSON IDs and frontend precision fixtures | Foundation / Frontend | FND-08, FE-01, VER-02 |
| Conversion fails or AI causes PDF unavailability | High | Ready-only file publication, private storage and separately gated asynchronous generation | Courses | CR-09/10, AI-04 |
| Provider terms, quotas or billing block AI | High | Disable live calls until verified. Reserve quota centrally and prohibit paid fallback | Courses / deployment | AI-02, AI-07, DEP-04 |
| AI summary is inaccurate or incompatible | High | Authorized golden corpus, existing rubric and renderer acceptance before activation | Courses / Frontend | AI-03/07, FE-06 |
| Free capacity or backups fail at launch | High | Verify dated quotas and capacity, encrypted offsite backups, measured load and isolated restores | Deployment / Operations | DEP-01, VER-04, OPS-01 |
| Catalog evidence is incomplete | Medium | Get authoritative codes, syllabi and elective names. Keep gaps explicit | Courses | CR-02, AI-03 |

## First task

**FND-01 — Baseline repository roots and tracking.** Record the source inventory and rollback evidence. Under FND-02 verify the current frontend files in the root index and the committed tree after an authorized commit. The Owner approved omitting independent frontend ancestry.
