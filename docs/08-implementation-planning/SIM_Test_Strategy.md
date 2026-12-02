# SIM verification strategy

All cases are planned. Use the backlog and RTM as the test inventory. TC-TASK-<task ID> means exercise the acceptance criteria for that task and retain evidence. TC-REQ-<RTM ID> and TC-API-<number> mean run the verification scenario in its requirement row. API rows include the exact method/path and documented access, request, response and failure context. Match existing Security Design V01–V28 cases and approved AI rubric to results during execution. Reuse shared cases where they cover the same behavior.

| Level | Method and evidence |
|---|---|
| Unit | PHPUnit for rule boundaries, statuses, Cairo conversions, severity and retry classification. Use a deterministic clock. |
| Laravel feature | PHPUnit for guest/role/ownership policies, OTP/revocation, validation and CRUD, audit and transaction behavior. |
| Integration | Real isolated MySQL and Redis. Verify migrations, queue/session/cache isolation, events, mail via Mailpit, file storage, after-commit dispatch and Reverb when configured. |
| API contract | Postman and automated PHPUnit cases across all 131 templates, framework routes separately. Reconcile actual route inventory, scoped IDs, errors and decimal string responses including nested references and unsigned boundaries. |
| Security | OWASP ASVS 5.0.0 L2 evidence register and Security Design §20. Include role/ownership, CSRF/CORS, lock and session correctness, uploads, external destinations and secrets. |
| Concurrency | Multiple DB connections/processes with controlled interleaving. Verify OTP reuse, duplicate accounts, reset vs writes/jobs, schedule edits, late submissions, team acceptance, exam overlap, analytics deduplication and safe deadlock retries. |
| End-to-end | Proposed Playwright for supported browsers, major student/admin workflows, RTL, keyboard access, PDFs, mobile and browser account switches. Retain screenshots or traces where useful. |
| Performance | k6 realistic load classes, ramp/spike/soak/abuse, query plans and queue delays. Separate file/AI measurements. Compare exact thresholds in approved design. |
| Recovery | Fail dependencies and interrupt jobs. Verify safe resume and deduplication, repeated migration/rollback, restore from encrypted offsite backup and measured RPO/RTO. |
| User acceptance | Owner and representative students validate terminology, course data, administrative flows and access. Record severity and signed release disposition. |

## Acceptance sources

- [Security Design](../05-security/SIM_Security_Design_v1.3.md#20-security-verification-and-release-acceptance). Keep all approved criteria, including remediation of critical/high defects and evidence-backed exceptions.
- [Performance Design](../06-performance/SIM_Performance_and_Scalability_Design.md). Use the approved workload/availability/5xx and route-class targets. For ordinary JSON, P95 is 300 ms and P50/P99 planning targets are 200/500 ms. Use project thresholds for OTP, recovery, surge and file workloads.
- [AI Engineering Design](../07-ai/SIM_AI_Summary_Engineering_Design.md#13-quality-evaluation-and-acceptance). Verify current-source fencing, eligibility, quotas, approved PDF limits, generation and application JSON schemas, rubric and frontend renderer. Fake provider requests until explicitly authorized under D17. Record D18 and D20 evidence before activation.
- [Migration Plan](SIM_Migration_Plan.md) and [Ready and Done](SIM_Definition_of_Ready_and_Done.md). Run Pint, PHPStan/Larastan if compatible, project frontend checks and CI. PHPUnit, Postman, MySQL, Redis, GitHub Actions, k6 and proposed Playwright support the test plan.

Record task and case IDs, baseline commit, tooling/environment, fixtures, expected and observed outcome, logs or traces, verifier and date. Use synthetic data, test-only credentials, isolated databases and Redis. Record justified exclusions. Keep failed or unexecuted gates open. No runtime check has been recorded as passed by this planning work.
