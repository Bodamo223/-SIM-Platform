# SIM Git and GitHub strategy

The approved target is one private SIM-Platform Monorepo with one root .git directory, frontend/, backend/, docs/, infra/, .github/, .gitignore, AGENTS.md and README.md. Preserve historical documentation and backups.

## Owner decision and acceptance

The Owner approved importing the current frontend files without importing the independent frontend commit history. This supersedes the earlier history-preserving migration plan. The existing root commit history remains authoritative. Keep rollback copies outside the repository.

Verify that both application directories resolve to the same Git root, contain ordinary tracked files, and have zero gitlinks. Compare the frontend contents with the approved source snapshot, preserve working changes, review sensitive assets and confirm the push destination is private. After an authorized commit, verify the resulting tree in a fresh clone.

## GitHub Flow

Use one permanent main branch and short-lived task branches such as task/fnd-01-repository-tracking. Use atomic changes and English Conventional Commits. Open a PR per task, review code, require successful checks, squash merge and delete merged branches. Use SemVer release tags. Enable MFA and secret protection. Confirm private-plan support for branch controls. Run CI with GitHub Actions and add deployment automation in M15. GitHub Issues and Projects hold future live status. The backlog and RTM preserve the engineering baseline. Planning did not run Git commands, migrate the repo or change GitHub.
