# SIM development environment

The [1 December 2026 environment audit](../../SIM_Development_Environment_Audit.md) supplies installation evidence. Windows runs PHP 8.5.13, Composer 2.9.8, Laravel 12.69.1, Node 24.23.0, React 19.2.8 and Vite 8.2.2. PhpRedis 6.3.0 and PHPUnit 11.5.56 were identified in the audit. Ubuntu WSL2 runs Docker Engine 29.10.1 with Compose 5.8.1. The audit verified a Docker smoke test, image pulls for MySQL 8.4.13, Redis 8.12.0 and Mailpit 1.34.1, and a temporary Windows-to-WSL localhost connection. The audit session could not refresh Docker inventories without authenticated socket access.

| Pending work | Evidence required |
|---|---|
| Laravel compatibility and tooling | Record Laravel 12 or Owner-approved Laravel 13 disposition. Verify Composer, Tinker, Sanctum, PHPUnit, Pint and PHPStan/Larastan. For an upgrade test cookie/CSRF, session serialization, Redis and upserts. |
| Persistent development services | Pin reviewed image versions, configure persistent volumes and health checks, verify Windows loopback and document teardown and restore. |
| Isolated testing | Separate database, disposable data, isolated Redis and mail capture. Demonstrate cleanup cannot reach development or production. |
| SPA, mail and realtime | Verify origins and cookies, Mailpit SMTP and Web UI, queues, Reverb and authorized channels. Reverb 8081 is the audited candidate due to the 8080 listener. |
| Clean workstation reproduction | Recreate the workspace from a fresh clone and locked dependencies using documented setup and provisioned secrets. |
| Production isolation | Separate credentials, DNS/TLS, services, backups and deploy authorization. Verify infrastructure under D19. |

Local Laravel 8000, Vite 5173, MySQL 3306, Redis 6379, Mailpit 1025/8025 and Reverb 8081 are intended ports from the audit. Bind required service ports privately and test exposure. Project Compose configuration, databases, permanent containers and integration checks remain pending. See FND-03–FND-09.

