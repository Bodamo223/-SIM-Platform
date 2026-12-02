# SIM Laravel project structure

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

Keep Laravel native database/, config/, routes/, bootstrap/, storage/ and tests/ directories. Create Controllers, Models, Services, Requests, Resources, Policies, Middleware, Events, Listeners, Jobs, Exceptions, Providers and routes.php inside modules only where needed. Register versioned routes centrally through Laravel's native routing. Keep AI provider logic within Courses. Admin Dashboard reads authorized module projections.

Controllers coordinate requests, services implement business rules, Form Requests validate, Policies authorize and API Resources serialize responses. Use owning-module services for domain writes. Add repositories, interfaces, DTOs or external module packages only if justified and approved as applicable.
