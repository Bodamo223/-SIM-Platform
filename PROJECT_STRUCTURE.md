# Target workspace structure

The private Monorepo tracks frontend and backend files directly. The Owner approved importing the React files without their independent Git history.

```text
SIM-Platform/
├── .git/                     # single target Git root
├── frontend/                 # tracked React sources and assets
├── backend/                  # Laravel application
├── infra/                    # deployment assets (planned)
├── .github/                  # future CI and repository workflow
├── .gitignore
├── AGENTS.md
├── _archive/                 # preserve existing historical documentation
├── README.md
├── CODEX_ORGANIZE.md
├── PROJECT_STRUCTURE.md
└── docs/
    ├── 00-governance/
    │   ├── ADR_REGISTER.md
    │   ├── BASELINE_RULES.md
    │   ├── OPEN_DECISIONS.md
    │   ├── READINESS_REVIEW.md
    │   ├── RTM.csv
    │   ├── SOURCE_MANIFEST.csv
    │   └── STATIC_CHECKS.md
    ├── 01-requirements/
    │   ├── SIM_Admin_Dashboard_PRD.md
    │   ├── SIM_Assignments_PRD.md
    │   ├── SIM_Audit_Log_PRD.md
    │   ├── SIM_Courses_PRD.md
    │   ├── SIM_Exams_PRD.md
    │   ├── SIM_Identity_and_Access_PRD.md
    │   ├── SIM_Notifications_PRD.md
    │   ├── SIM_Projects_and_Teams_PRD.md
    │   └── SIM_Schedule_Builder_PRD.md
    ├── 02-architecture/
    │   ├── SIM_Data_Ownership.md
    │   ├── SIM_Detailed_Software_Architecture.md
    │   ├── SIM_Module_Boundaries.md
    │   └── SIM_Module_Communication.md
    ├── 03-database/
    │   ├── SIM_Assignments_Database_Design.md
    │   ├── SIM_Audit_Log_Database_Design.md
    │   ├── SIM_Courses_Database_Design.md
    │   ├── SIM_Database_Review.md
    │   ├── SIM_ERD.md
    │   ├── SIM_ERD.mmd
    │   ├── SIM_Exams_Database_Design.md
    │   ├── SIM_Identity_and_Access_Database_Design.md
    │   ├── SIM_Notifications_Database_Design.md
    │   ├── SIM_Projects_and_Teams_Database_Design.md
    │   └── SIM_Schedule_Builder_Database_Design.md
    ├── 04-api/
    │   ├── SIM_API_Integration_Review.md
    │   ├── SIM_Admin_Dashboard_API_Design.md
    │   ├── SIM_Assignments_API_Design.md
    │   ├── SIM_Audit_Log_API_Design.md
    │   ├── SIM_Courses_API_Design.md
    │   ├── SIM_Exams_API_Design.md
    │   ├── SIM_Identity_and_Access_API_Design.md
    │   ├── SIM_Notifications_API_Design.md
    │   ├── SIM_Projects_and_Teams_API_Design.md
    │   └── SIM_User_Schedule_API_Design.md
    ├── 05-security/
    │   ├── SIM_Security_Alignment_Review.md
    │   └── SIM_Security_Design_v1.3.md
    ├── 06-performance/
    │   └── SIM_Performance_and_Scalability_Design.md
    ├── 07-ai/
    │   ├── SIM_AI_Summary_Application_Schema.draft.json
    │   ├── SIM_AI_Summary_Engineering_Design.md
    │   ├── SIM_AI_Summary_Example.json
    │   ├── SIM_AI_Summary_Generation_Schema.draft.json
    │   ├── SIM_AI_Summary_System_Prompt.draft.md
    │   └── SIM_Curriculum_Coverage_Review.md
    ├── 08-implementation-planning/
    └── 09-reference/
        └── SIM 132 Study Plan.pdf
```

## Future Laravel structure (logical, not created)
```text
backend/app/
├── Modules/
│   ├── IdentityAccess/
│   ├── SemesterManagement/
│   ├── Courses/
│   ├── UserSchedule/
│   ├── Assignments/
│   ├── Exams/
│   ├── ProjectsTeams/
│   ├── Notifications/
│   └── AuditLog/
├── AdminDashboard/
├── Shared/
└── Providers/
```
See [Laravel Project Structure](docs/08-implementation-planning/SIM_Laravel_Project_Structure.md) and the [Git Strategy](docs/08-implementation-planning/SIM_Git_Strategy.md). AdminDashboard is read-only. Preserve Laravel native directories and existing React layout.
