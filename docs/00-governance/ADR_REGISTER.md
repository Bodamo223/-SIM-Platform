# Architecture decision register
Accepted decisions are consolidated below; refer to detailed source for context. Candidate options and unresolved choices remain in OPEN_DECISIONS.

| ADR | Decision | Rationale / tradeoff | Source |
|---|---|---|---|
| 001 | Modular monolith Laravel + MySQL | Transactional consistency and manageable deployment; enforce boundaries in application | Detailed architecture |
| 002 | Native module folders, services/events | Avoid unnecessary abstraction; require ownership discipline | Detailed architecture |
| 003 | Redis sessions, Sanctum cookies, auth_version | Server-side revocation; Redis dependency | Security v1.3 |
| 004 | Student ID login + privileged email OTP | Matches campus identity; email OTP not phishing-resistant | Security v1.3 |
| 005 | Hard deletion + historical snapshots | Release identifiers and preserve audit context; coordinated cleanup | Identity DB / Audit DB |
| 006 | One confirmed schedule, 13–21 credits | Simple state; student manually reflects college registration | Schedule PRD |
| 007 | No course deletion; course type enum | Stable catalog and constrained categories | Courses PRD |
| 008 | Current term only; reset coordinator | No content archive; destructive operations need fencing | Database review |
| 009 | Transactional audit, async side effects | Reliable audit; retry external failures | Audit PRD / architecture |
| 010 | Redis cache-aside + after-commit invalidation | Read performance; stale cache risks | Performance design |
| 011 | Private files, authorized delivery | Prevent public access; server storage cost | Security / performance |
| 012 | Gemini Flash single configured model, native PDF | One generation per source version; free quota dependency | AI alignment 0.2 |
| 013 | Typed JSON + React registry | Flexible educational content; 28 renderers need validation | AI schema |
| 014 | Durable AI state + claim fencing | Crash/stale-job protection; extra metadata | Courses DB |
| 015 | Free-only infrastructure target | No overages; capacity and availability not guaranteed | Performance design |
