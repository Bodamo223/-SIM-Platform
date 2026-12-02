# SIM coding standards

Write code and documentation in English. Use PascalCase classes, camelCase methods and variables, UPPER_SNAKE_CASE constants, snake_case database and JSON fields, and kebab-case API URL segments. Follow PSR-12 and Laravel Pint, use appropriate strict typing and dependency injection, and verify PHPStan/Larastan compatibility during Foundation.

Use SOLID, DRY, KISS and YAGNI to keep responsibilities clear. Keep controllers thin, validate explicitly, enforce role and resource authorization, scope nested objects, and route writes through their owning services. Use transactions and approved lock order. Retry safely retryable deadlocks at most three attempts. Perform external side effects after commit with safe retry and reconciliation. Document operation-specific policies before coding and optimize from measurements.

Serialize internal response IDs as decimal strings and keep BIGINT UNSIGNED storage. Preserve numeric quantities and opaque tokens. React follows current JSX and CSS Modules conventions, secures browser state, tests accessibility and verifies every API family incrementally. See the [Baseline Rules](../00-governance/BASELINE_RULES.md), [Security Design](../05-security/SIM_Security_Design_v1.3.md) and [AI Assistance Policy](SIM_AI_Assistance_Policy.md).
