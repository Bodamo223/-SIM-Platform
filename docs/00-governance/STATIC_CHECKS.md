# Static checks

- Application schema + aligned example: PASS
- Generation schema + aligned example: PASS
- No live provider request or runtime test.
- ERD Mermaid extracted from aligned Markdown; not rendered here.

## Planning checks — 2026-12-02

- The Mermaid table list matches the 31-table migration plan. The 44 ERD FK definitions place their parents before their child tables. The composite teams key is explicitly required.
- 131 unique normalized API method/path templates across nine API contract files, each linked to a backlog task and a planned test case. No endpoint was added.
- 88 backlog records across all 17 milestones. All 224 dependency edges resolve, with no cycles. CR-05 is cancelled and has no dependents.
- RTM has 1045 rows linked to valid tasks and planned verification cases. No test has been marked passed based on these static checks.
- Runtime schema, route, AI provider, browser, integration, security, load and recovery tests remain open.
