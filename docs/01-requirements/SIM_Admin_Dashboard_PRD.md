# SIM Platform – Admin Dashboard PRD

PRD ID: 62841
Status: Requirements Analysis Completed

## Overview
Central presentation/query layer for Admin and Owner. Both see the same dashboard data; only Owner manages Admin roles. Dashboard owns no business data and cannot override module permissions.

## Statistics
Total Students, Active Students, Banned Students, Total Courses, Total Assignments, Total Exams, Total Projects, Total Teams. Click through to details. Student registration statistics over time may be added. Exclude pending Student ID reviews and notification counts.

## Global Search
Students (name, Student ID), Courses (name, code), Assignments, Exams, Projects. Open results directly.

## Quick Actions
Direct links/forms for all permitted administrative operations, including student, course, assignment, exam, project/team and notification management.

## Attention Required
Examples: course missing lectures/sections, content missing files, project without teams, incomplete student schedules. Show problem type, related entity, reason and resolution link. Derive from current data; disappear automatically when resolved.

## Upcoming Events
Upcoming exams and assignment deadlines, sourced from owning modules; open details.

## Recent Activity
Show administrative create/update/delete operations for courses/content, assignments, exams, projects/teams and notifications where supported by approved audit requirements. Exclude student bans from this view. Display admin name, action, entity, timestamp and details, including old/new values. Filter by action, admin and date range. All admins and Owner see all activity. Projects & Teams audit coverage remains a gate (D04).

## Out of Scope
Excel/PDF export, activity export, notification count, pending-review count, ban activity in Recent Activity, custom admin permissions, separate activity logs per admin.

## Engineering Considerations and Open Decisions
Query service, aggregate queries versus caching, global search boundaries and pagination, audit normalization, efficient attention queries, default activity/event periods, deleted entities, timezone, independent loading of dashboard sections and cache invalidation.

## Acceptance Criteria
Accurate statistics, working drill-down, search and quick actions; automatically updated attention items; accurate upcoming events; shared activity and working filters; old/new values; no permission escalation.


## AI summary management alignment 0.2
Within Courses management, display current summary status, safe error, attempts and deferred time. Admin/Owner can retry failed or withdraw ready summaries under Courses rules. No independent AI dashboard table or student generation action.

## Implementation planning alignment — 2026-12-02

The Admin Dashboard remains read-only. Recent Activity reflects approved project and manual AI audits under D04/D05. Use module query contracts without granting operational access.
