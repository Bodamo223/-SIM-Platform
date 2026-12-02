# SIM — Security alignment review

> Historical review. For current decisions and blockers, use [Baseline Rules](../00-governance/BASELINE_RULES.md), [ADR Register](../00-governance/ADR_REGISTER.md) and [Open Decisions](../00-governance/OPEN_DECISIONS.md).

Status: updated design documents; static verification only.

- 129 route table entries, 129 unique normalized method/path templates; 0 duplicates.
- Added one users column and two OTP purpose values, no new tables or routes.
- Approved decisions applied to Security v1.3, Identity PRD/API/database, schedule PRD/API, architecture, Mermaid ERD and API integration review. Other API files copied unchanged for context.
- Engineering choices not explicitly specified: purpose `sensitive_operation`, action/target proof, sequential email stages with shared quota, 5-minute challenges/proofs, background activity exclusion. Validate during implementation.
- Outstanding: direct administrative student email edits (legacy exemption), exact Admin/Owner self-profile permissions, email-change session revocation, privileged semester start step-up, legacy document conflicts, ASVS evidence/exception register, deployment and performance sizing. Email OTP and long privileged sessions leave residual risk.
- No code, migrations, integration tests or runtime verification; SVG not regenerated; source files preserved.
