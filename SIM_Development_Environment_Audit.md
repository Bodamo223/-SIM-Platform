# SIM Platform development environment audit

**Audit date** 1 December 2026 (Africa/Cairo)

## Readiness verdict

**Ready for local development on Laravel 12. Integration setup is pending.** Windows PHP and Node.js resolve to the approved versions, Composer passes the existing lockfile requirements, and Ubuntu WSL2 runs Docker Engine through systemd. The authenticated Docker log confirms the smoke test and all three image pulls. The MySQL, Redis and Mailpit services, Reverb, and application integration checks are future work.

Laravel 13 is a viable upgrade target for the installed PHP runtime. The current manifest and lockfile still target Laravel 12 and require an approved dependency update and regression testing before switching. This audit is limited to the development environment.

## Windows toolchain

| Technology | Verified version |
|---|---|
| PHP CLI | 8.5.13 |
| PhpRedis | 6.3.0 |
| Composer | 2.9.8 |
| Node.js / npm | 24.23.0 / 11.21.3 |
| Laravel / PHPUnit | 12.69.1 / 11.5.56 |
| React / Vite | 19.2.8 / 8.2.2 |

PHP directly reported `curl`, `fileinfo`, `mbstring`, `openssl`, `PDO`, `pdo_mysql`, `mysqli`, `redis` and `zip`. The MySQL PDO driver was enabled. The lockfile's 16 declared PHP extensions were all present in the loaded module list. Composer also passed `validate --no-check-publish` and `check-platform-reqs --lock` with exit code 0. Plugins and application scripts were disabled for both checks.

## Dependency compatibility

### Laravel 12 and Laravel 13

- `backend/composer.json` requires PHP `^8.2`, Laravel `^12.0`, Sanctum `^4.0` and Tinker `^2.10.1`. The dev manifest requires PHPUnit `^11.5.50`. No Composer platform PHP override was found. The lockfile and installed Laravel version agree.
- Laravel 13 requires PHP 8.3 or later. PHP 8.5.13 meets that requirement. For a future upgrade, raise the declared PHP minimum to match the framework and update Laravel to `^13.0`, Tinker to `^3.0` and PHPUnit to `^12.0` as directed by the guide. Locked Tinker 2.11.1 caps its Illuminate dependencies at 12.x. Locked Sanctum 4.5.0 already permits Illuminate 13. Pest and Boost are absent from this project. [Laravel 13 deployment requirements](https://laravel.com/docs/13.x/deployment) · [Laravel 13 upgrade guide](https://laravel.com/docs/13.x/upgrade) · [Tinker 3.x manifest](https://github.com/laravel/tinker/blob/3.x/composer.json)
- When the upgrade is approved, resolve the full dependency set and regression-test request forgery protection, Sanctum cookie authentication, session serialization, Redis and cache prefixes, and MySQL upserts where used. Laravel 13 adds origin verification, and copying the new skeleton's session serialization setting can invalidate existing sessions. No upgrade, dependency resolution, or application regression tests were performed. [Laravel 13 upgrade guide](https://laravel.com/docs/13.x/upgrade)

### React and Vite

Node.js 24.23.0 satisfies the locked Vite 8.2.2 and React plugin 6.1.1 engine range of `^20.19.0 || >=22.12.0`. The plugin declares Vite 8 support, and React DOM 19.2.8 accepts React 19.2.8. The installed Vite CLI returned `vite/8.2.2 win32-x64 node-v24.23.0` with exit code 0. A frontend build, lint run and browser test were outside the audit. [Vite 8 runtime requirements](https://vite.dev/blog/announcing-vite8#node-js-support)

## Ubuntu WSL2 and Docker

The audit verified Docker Engine 29.10.1 and Compose 5.8.1 on Ubuntu WSL2 with systemd. The Docker smoke test succeeded. Installation evidence covered the following images.

| Image | Runtime version | Recorded repository digest |
| --- | --- | --- |
| `mysql:8.4` | 8.4.13 | `sha256:8c233bad33d520a7aae1c1e619c3a9775f4a1ba2d463d692fada04ec7f40be00` |
| `redis:8` | 8.12.0 | `sha256:56a1737794e36c3ebe8a4544a8ab421af3ab1a6488fb2238aec228c404933fed` |
| `axllent/mailpit:v1.34.1` | 1.34.1 | `sha256:1c0beb8db617aa61841cfcbb166529a6c246f606059038e3b0bf08d609fbfb3d` |

Mailpit SMTP and HTTP integration still require testing. Windows-to-WSL localhost forwarding was verified using a temporary service. Validate actual container connectivity during Foundation.

MySQL Workbench, Redis Insight and Postman were installed. Resource usage under the full development workload remains unmeasured.

## Engineering Baseline comparison

- The approved local split preserves the baseline's Laravel modular monolith, React/Vite frontend, MySQL/InnoDB, Redis and Reverb. Windows runs the application runtimes. WSL2 supplies the Linux container host. Mailpit is local SMTP capture. [Baseline rules](docs/00-governance/BASELINE_RULES.md) · [Architecture](docs/02-architecture/SIM_Detailed_Software_Architecture.md)
- The future infrastructure needs to support the baseline's Sanctum stateful SPA authentication, Redis-backed sessions, caching and queues, and authorized Reverb channels. The local port layout and SMTP capture are development choices. Production same-origin HTTPS/WSS, mail delivery, capacity, backup/restore and integration gates remain separate. [Security design](docs/05-security/SIM_Security_Design_v1.3.md) · [Performance design](docs/06-performance/SIM_Performance_and_Scalability_Design.md) · [Open decisions](docs/00-governance/OPEN_DECISIONS.md)
- The baseline readiness review gives a conditional pass to Implementation Planning. Matching the local toolchain does not close the baseline's architectural decisions or verify production behavior. [Readiness review](docs/00-governance/READINESS_REVIEW.md)

## Remaining infrastructure configuration

1. At the infrastructure setup stage, define MySQL, Redis and Mailpit service configuration and any required volumes, health checks and local secrets. Publish only the required host ports on loopback. Validate each service from Windows after startup.
2. Configure Windows Laravel to use the local MySQL container, PhpRedis for the intended Redis-backed components, and Mailpit SMTP. Choose the local development credentials when provisioning. Verify the Sanctum SPA cookie, origin and CSRF behavior with the selected Windows URLs.
3. Add and configure Reverb during the approved backend work. `laravel/reverb` is absent from the current Composer lockfile. Use `8081` for the local server and align the future broadcasting and frontend WebSocket settings with it.

5. If Laravel 13 is approved, update the declared dependencies and run the regression checks above before treating the upgrade as ready.
