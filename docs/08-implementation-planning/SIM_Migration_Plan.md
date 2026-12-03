# خطة تهجير قاعدة البيانات (Database Migration Plan) في منصة SIM

استخدم ملف تهجير (`Migration`) إنشاء أولي واحدًا في Laravel لكل جدول أعمال. احتفظ بملفات تهجير البنية التحتية الخاصة بـ Laravel في قائمة جرد منفصلة. استقِ تعريفات الأعمدة الفردية، والفهارس (`Indexes`)، والقيود (`Constraints`)، وقواعد الحذف من تصاميم الوحدات ومن [سجل المفاتيح الأجنبية في مخطط ERD](../03-database/SIM_ERD.md#foreign-key-register). يجتاز التسلسل المعتمد 44 فحصًا ساكنًا لترتيب المفاتيح الأجنبية (الجدول الأب قبل الجدول الابن).

| الترتيب | الجدول | الوحدة المالكة | الجداول الأب المطلوبة | مهمة Backlog |
| ----- | ------------------------------ | ------------------ | --------------------------------------------------- | ------- |
| 01    | academic_levels                | IdentityAccess     | مستقل                                               | IA-01   |
| 02    | groups                         | IdentityAccess     | مستقل                                               | IA-01   |
| 03    | users                          | IdentityAccess     | academic_levels, groups                             | IA-01   |
| 04    | otp_verifications              | IdentityAccess     | users                                               | IA-01   |
| 05    | ban_records                    | IdentityAccess     | users                                               | IA-01   |
| 06    | audit_logs                     | AuditLog           | users                                               | AUD-01  |
| 07    | notifications                  | Notifications      | users                                               | NOT-01  |
| 08    | notification_recipients        | Notifications      | notifications, users                                | NOT-01  |
| 09    | notification_preferences       | Notifications      | users                                               | NOT-01  |
| 10    | push_subscriptions             | Notifications      | users                                               | NOT-04  |
| 11    | semesters                      | SemesterManagement | مستقل                                               | SEM-01  |
| 12    | courses                        | Courses            | مستقل                                               | CR-01   |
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

استخدم `MySQL InnoDB`، وترميز `utf8mb4`، والترتيب النصي (`Collation`) المعتمد. استخدم مفاتيح أساسية (`PKs`) من نوع `BIGINT UNSIGNED` ومفاتيح أجنبية (`FKs`) مطابقة لها، مع `ON UPDATE RESTRICT`، وإجراءات `ON DELETE` المخصصة لكل جدول، وحقول وقت من نوع `DATETIME` بتوقيت `UTC`. أنشئ القيد الفريد `UNIQUE teams(id, project_id)` قبل المرجع المركّب في جدول `team_members`. حافظ على قيود الأب الحصرية (`XOR`) والفهارس المسماة (Named Indexes). يُعد الحقل `ai_summaries.source_file_id` لقطة هوية (`Identity Snapshot`). ولا يضيف حاجز دورة حياة الفصل الدراسي (`Semester Lifecycle Fencing`) أي مفاتيح أجنبية تشغيلية.

نفّذ التراجع (Rollback) بترتيب عكسي على نسخة MySQL معزولة. تحقّق من البيانات الوصفية الفعلية لأنواع الحقول والمحرك والترتيب النصي، وانتهاكات قيود `CHECK` والتفرّد (`UNIQUE`)، وإجراءات المفاتيح الأجنبية (`FK`)، وتعريفات الفهارس، ودورة التحويل الكاملة لتوقيت `UTC` (ذهابًا وإيابًا)، والتراجع وإعادة التطبيق، والعمليات المتزامنة (Concurrent Operations). تحقّق من التنظيف على مستوى التطبيق حيثما تستوجب قواعد `RESTRICT` أو الآثار الجانبية للملفات معالجةً صريحةً. سجّل الأدلة تحت المهمة `VER-01`.

راجع الجداول الافتراضية في Laravel للجلسات (Sessions)، وذاكرة التخزين المؤقت (Cache)، والطوابير (Queues)، والمهام الفاشلة (Failed Jobs)، والدفعات (Batches)، وإعادة تعيين كلمات المرور بشكل مستقل. قدّم مبررًا لأي جداول بنية تحتية ضرورية. خطّط لمهيّئات البيانات المرجعية المعتمدة (`Lookup Seeds`)، ورموز المقررات الحقيقية، والتهيئة الآمنة لمالك واحد (`Single-Owner Initialization`). استخدم المصانع (`Factories`) والبيانات الاصطناعية (Synthetic Data) لبيئات التطوير والاختبار فقط. وأبقِ بيانات اعتماد الإنتاج خارج ملفات `Seeds` ومستودع `Git`.
