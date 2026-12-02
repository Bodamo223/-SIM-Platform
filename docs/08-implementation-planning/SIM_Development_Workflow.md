# SIM development workflow

Use iterative and incremental development with Kanban and **one active implementation task**. Move Backlog → Ready → In Progress → Code Review → Testing → Done. Use Blocked when dependencies, decisions or evidence prevent progress.

1. Review requirements and dependencies.
2. Confirm database and API contracts.
3. Learn the engineering concepts needed.
4. Define acceptance criteria and verification cases.
5. Create the task branch.
6. The Owner writes implementation manually.
7. AI reviews and explains findings.
8. The Owner fixes issues.
9. The Owner writes tests manually.
10. Run verification and quality checks.
11. Review security and concurrency.
12. Open the Pull Request.
13. Merge after review and successful checks.
14. Update traceability, evidence and task status.

Use GitHub Issues and Projects for live status once authorized. Retain task IDs, the initial baseline and evidence links in the repository. Record each blocker with its impacted tasks and owner. See the [Ready and Done definitions](SIM_Definition_of_Ready_and_Done.md) and [Git strategy](SIM_Git_Strategy.md).
