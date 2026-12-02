# SIM database migration plan

Use one Laravel initial creation migration per business table. Keep Laravel infrastructure migrations in a separate inventory. Take individual column definitions, indexes, constraints and delete rules from the module designs and the [ERD FK register](../03-database/SIM_ERD.md#foreign-key-register). The approved sequence passes 44 static parent-before-child foreign-key checks.

| Order | Table                          | Owner              | Required parent tables                              | Backlog |
| ----- | ------------------------------ | ------------------ | --------------------------------------------------- | ------- |
| 01    | academic_levels                | IdentityAccess     | Independent                                         | IA-01   |
| 02    | groups                         | IdentityAccess     | Independent                                         | IA-01   |
| 03    | users                          | IdentityAccess     | academic_levels, groups                             | IA-01   |
| 04    | otp_verifications              | IdentityAccess     | users                                               | IA-01   |
| 05    | ban_records                    | IdentityAccess     | users                                               | IA-01   |
| 06    | audit_logs                     | AuditLog           | users                                               | AUD-01  |
| 07    | notifications                  | Notifications      | users                                               | NOT-01  |
| 08    | notification_recipients        | Notifications      | notifications, users                                | NOT-01  |
| 09    | notification_preferences       | Notifications      | users                                               | NOT-01  |
| 10    | push_subscriptions             | Notifications      | users                                               | NOT-04  |
| 11    | semesters                      | SemesterManagement | Independent                                         | SEM-01  |
| 12    | courses                        | Courses            | Independent                                         | CR-01   |
| 13    | course_schedule_options        | Courses            | courses                                             | CR-03   |
| 14    | one_time_schedule_changes      | Courses            | course_schedule_options                             | CR-03   |
| 15    | student_schedules              | UserSchedule       | users                                               | SS-01   |
| 16    | schedule_selections            | UserSchedule       | student_schedules, courses, course_schedule_options | SS-01   |
| 17    | schedule_confirmation_history  | UserSchedule       | student_schedules                                   | SS-01   |
| 18    | schedule_modification_history  | UserSchedule       | student_schedules                                   | SS-01   |
| 19    | lectures                       | Courses            | courses                                             | CR-08   |
| 20    | sections                       | Courses            | courses                                             | CR-08   |
| 21    | educational_files              | Courses            | lectures, sections                                  | CR-08   |
| 22    | ai_summaries                   | Courses            | lectures, sections                                  | AI-01   |
| 23    | content_views                  | Courses            | lectures, sections, users                           | CR-13   |
| 24    | assignments                    | Assignments        | courses                                             | ASG-01  |
| 25    | assignment_submission_statuses | Assignments        | assignments, users                                  | ASG-01  |
| 26    | exams                          | Exams              | courses                                             | EXM-03  |
| 27    | projects                       | ProjectsTeams      | courses                                             | PRJ-01  |
| 28    | teams                          | ProjectsTeams      | projects, users                                     | PRJ-01  |
| 29    | team_members                   | ProjectsTeams      | projects, teams, users                              | PRJ-01  |
| 30    | team_invitations               | ProjectsTeams      | teams, users                                        | PRJ-01  |
| 31    | team_join_requests             | ProjectsTeams      | teams, users                                        | PRJ-01  |

Use MySQL InnoDB, utf8mb4 and the approved collation. Use BIGINT UNSIGNED PKs and matching FKs, ON UPDATE RESTRICT, table-specific ON DELETE actions and UTC DATETIME. Create UNIQUE teams(id, project_id) before the composite team_members reference. Preserve XOR parent constraints and named indexes. ai_summaries.source_file_id is an identity snapshot. Semester lifecycle fencing adds no operational FKs.

Roll back in reverse order on isolated MySQL. Verify actual type, engine and collation metadata, CHECK/unique violations, FK actions, index definitions, UTC round trips, rollback/reapply and concurrent operations. Verify application cleanup where RESTRICT or file side effects require explicit work. Record evidence under VER-01.

Review Laravel defaults for sessions, cache, queues, failed jobs, batches and password resets independently. Justify any necessary infrastructure tables. Plan approved lookup seeds, authentic course codes and secure single-Owner initialization. Use factories and synthetic data only for development/testing. Keep production credentials out of seeds and Git.
