# منصة SIM — مخطط علاقات الكيانات الموحّد (`Unified ERD`)

الحالة: خط الأساس المنطقي لمخطط `ERD`؛ الترحيلات ومطابقة المتطلبات معلقة لحين الاعتماد.

## النطاق
31 جدول أعمال عبر تسع وحدات أعمال، دون جداول إضافية للوحة تحكم المسؤول (`Admin Dashboard`) أو جلسات Redis. يعرض المخطط أعمدة المفاتيح والعلاقات الفيزيائية، وليس كل سمة غير مفتاحية. وتبقى وثائق تصميم قواعد بيانات الوحدات القائمة هي المرجع على مستوى الأعمدة. كما تنعكس التعديلات الأمنية في وثيقة تصميم قاعدة بيانات الهوية والوصول المرافقة.

## الملكية

### الهوية والوصول (`Identity & Access`)
`academic_levels`, `groups`, `users`, `otp_verifications`, `ban_records`

### المقررات الدراسية (`Courses`)
`courses`, `lectures`, `sections`, `educational_files`, `ai_summaries`, `content_views`, `course_schedule_options`, `one_time_schedule_changes`

### إدارة الفصول الدراسية (`SemesterManagement`)
تمتلك جدول `semesters` وتحتفظ بمعرّفات وأرقام وتواريخ الفصول المكتملة بشكل دائم.

### جدول المستخدم (`User Schedule`)
`student_schedules`, `schedule_selections`, `schedule_confirmation_history`, `schedule_modification_history`

### التكليفات (`Assignments`)
`assignments`, `assignment_submission_statuses`

### الامتحانات (`Exams`)
`exams`

### المشاريع والفرق (`Projects & Teams`)
`projects`, `teams`, `team_members`, `team_invitations`, `team_join_requests`

### الإشعارات (`Notifications`)
`notifications`, `notification_recipients`, `notification_preferences`, `push_subscriptions`

### سجل التدقيق (`Audit Log`)
`audit_logs`

تمتلك وحدة `SemesterManagement` دورة حياة الفصل الدراسي، بينما تمتلك وحدة `Courses` الخيارات الأسبوعية والاستثناءات.

## مخطط علاقات الكيانات المنطقي (`Logical ERD`)
```mermaid
erDiagram
    academic_levels {
        bigint id PK
    }
    groups {
        bigint id PK
    }
    users {
        bigint id PK
        bigint auth_version
        bigint academic_level_id FK
        bigint group_id FK
    }
    otp_verifications {
        bigint id PK
        enum purpose
        bigint user_id FK
    }
    ban_records {
        bigint id PK
        bigint user_id FK
        bigint banned_by FK
        bigint unbanned_by FK
    }
    courses {
        bigint id PK
        enum course_type
    }
    lectures {
        bigint id PK
        bigint course_id FK
    }
    sections {
        bigint id PK
        bigint course_id FK
    }
    educational_files {
        bigint version
        bigint id PK
        bigint lecture_id FK
        bigint section_id FK
    }
    ai_summaries {
        string status
        string file_path
        bigint source_file_id
        bigint source_version
        string generation_token
        string model_name
        string schema_version
        string prompt_version
        int attempt_count
        datetime next_attempt_at
        datetime processing_started_at
        datetime generated_at
        string last_error_code
        datetime last_manual_retry_at
        bigint id PK
        bigint lecture_id FK
        bigint section_id FK
    }
    content_views {
        bigint id PK
        bigint lecture_id FK
        bigint section_id FK
        bigint user_id FK
    }
    course_schedule_options {
        bigint id PK
        bigint course_id FK
    }
    one_time_schedule_changes {
        bigint id PK
        bigint schedule_option_id FK
    }
    semesters {
        bigint id PK
        tinyint number
        datetime started_at
        datetime ended_at
    }
    student_schedules {
        bigint id PK
        bigint user_id FK
    }
    schedule_selections {
        bigint id PK
        bigint schedule_id FK
        bigint course_id FK
        bigint lecture_option_id FK
        bigint section_option_id FK
    }
    schedule_confirmation_history {
        bigint id PK
        bigint schedule_id FK
    }
    schedule_modification_history {
        bigint id PK
        bigint schedule_id FK
    }
    assignments {
        bigint id PK
        bigint course_id FK
    }
    assignment_submission_statuses {
        bigint id PK
        bigint assignment_id FK
        bigint user_id FK
    }
    exams {
        bigint id PK
        bigint course_id FK
    }
    projects {
        bigint id PK
        bigint course_id FK
    }
    teams {
        bigint id PK
        bigint project_id FK
        bigint leader_id FK
    }
    team_members {
        bigint id PK
        bigint project_id FK
        bigint team_id FK
        bigint user_id FK
    }
    team_invitations {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
    }
    team_join_requests {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
    }
    notifications {
        bigint id PK
        bigint created_by FK
    }
    notification_recipients {
        bigint id PK
        bigint notification_id FK
        bigint user_id FK
    }
    notification_preferences {
        bigint id PK
        bigint user_id FK
    }
    push_subscriptions {
        bigint id PK
        bigint user_id FK
    }
    audit_logs {
        bigint id PK
        bigint actor_id FK
    }
    academic_levels o|--o{ users : "academic_level_id"
    groups o|--o{ users : "group_id"
    users o|--o{ otp_verifications : "user_id"
    users o|--o{ ban_records : "user_id"
    users o|--o{ ban_records : "banned_by"
    users o|--o{ ban_records : "unbanned_by"
    courses ||--o{ lectures : "course_id"
    courses ||--o{ sections : "course_id"
    courses ||--o{ course_schedule_options : "course_id"
    courses ||--o{ assignments : "course_id"
    courses ||--o{ exams : "course_id"
    lectures o|--o| educational_files : "lecture_id"
    sections o|--o| educational_files : "section_id"
    lectures o|--o| ai_summaries : "lecture_id"
    sections o|--o| ai_summaries : "section_id"
    lectures o|--o{ content_views : "lecture_id"
    sections o|--o{ content_views : "section_id"
    users ||--o{ content_views : "user_id"
    course_schedule_options ||--o{ one_time_schedule_changes : "schedule_option_id"
    users ||--o| student_schedules : "user_id"
    student_schedules ||--o{ schedule_selections : "schedule_id"
    courses ||--o{ schedule_selections : "course_id"
    course_schedule_options o|--o{ schedule_selections : "lecture_option_id"
    course_schedule_options o|--o{ schedule_selections : "section_option_id"
    student_schedules ||--o{ schedule_confirmation_history : "schedule_id"
    student_schedules ||--o{ schedule_modification_history : "schedule_id"
    assignments ||--o{ assignment_submission_statuses : "assignment_id"
    users ||--o{ assignment_submission_statuses : "user_id"
    courses ||--o| projects : "course_id"
    projects ||--o{ teams : "project_id"
    users ||--o{ teams : "leader_id"
    projects ||--o{ team_members : "project_id"
    teams ||--o{ team_members : "team_id, project_id"
    users ||--o{ team_members : "user_id"
    teams ||--o{ team_invitations : "team_id"
    users ||--o{ team_invitations : "user_id"
    teams ||--o{ team_join_requests : "team_id"
    users ||--o{ team_join_requests : "user_id"
    users o|--o{ notifications : "created_by"
    notifications ||--o{ notification_recipients : "notification_id"
    users ||--o{ notification_recipients : "user_id"
    users ||--o| notification_preferences : "user_id"
    users ||--o{ push_subscriptions : "user_id"
    users o|--o{ audit_logs : "actor_id"
```

<a id="foreign-key-register"></a>
## سجل المفاتيح الأجنبية (`Foreign Key Register`)
تستخدم جميع المفاتيح الأجنبية القيد `ON UPDATE RESTRICT`. تشير اختيارية الأب (`Parent Optional`) إلى صف الجدول الابن، وتكون تعددية الابن (`Child Cardinality`) من صفر إلى متعدد (`0..N`) باستثناء المفاتيح الأجنبية الفريدة (`UNIQUE FKs`).

| الجدول الابن | المفتاح الأجنبي (`FK`) | الجدول الأب | المفتاح المُشار إليه | ON DELETE | الأب اختياري | تعددية الابن |
|---|---|---|---|---|---|---|
| `users` | `academic_level_id` | `academic_levels` | `id` | RESTRICT | نعم | 0..N |
| `users` | `group_id` | `groups` | `id` | RESTRICT | نعم | 0..N |
| `otp_verifications` | `user_id` | `users` | `id` | CASCADE | نعم | 0..N |
| `ban_records` | `user_id` | `users` | `id` | SET NULL | نعم | 0..N |
| `ban_records` | `banned_by` | `users` | `id` | SET NULL | نعم | 0..N |
| `ban_records` | `unbanned_by` | `users` | `id` | SET NULL | نعم | 0..N |
| `lectures` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `sections` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `course_schedule_options` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `assignments` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `exams` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `educational_files` | `lecture_id` | `lectures` | `id` | CASCADE | نعم | 0..1 |
| `educational_files` | `section_id` | `sections` | `id` | CASCADE | نعم | 0..1 |
| `ai_summaries` | `lecture_id` | `lectures` | `id` | CASCADE | نعم | 0..1 |
| `ai_summaries` | `section_id` | `sections` | `id` | CASCADE | نعم | 0..1 |
| `content_views` | `lecture_id` | `lectures` | `id` | CASCADE | نعم | 0..N |
| `content_views` | `section_id` | `sections` | `id` | CASCADE | نعم | 0..N |
| `content_views` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `one_time_schedule_changes` | `schedule_option_id` | `course_schedule_options` | `id` | CASCADE | لا | 0..N |
| `student_schedules` | `user_id` | `users` | `id` | RESTRICT | لا | 0..1 |
| `schedule_selections` | `schedule_id` | `student_schedules` | `id` | CASCADE | لا | 0..N |
| `schedule_selections` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..N |
| `schedule_selections` | `lecture_option_id` | `course_schedule_options` | `id` | SET NULL | نعم | 0..N |
| `schedule_selections` | `section_option_id` | `course_schedule_options` | `id` | SET NULL | نعم | 0..N |
| `schedule_confirmation_history` | `schedule_id` | `student_schedules` | `id` | CASCADE | لا | 0..N |
| `schedule_modification_history` | `schedule_id` | `student_schedules` | `id` | CASCADE | لا | 0..N |
| `assignment_submission_statuses` | `assignment_id` | `assignments` | `id` | CASCADE | لا | 0..N |
| `assignment_submission_statuses` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `projects` | `course_id` | `courses` | `id` | RESTRICT | لا | 0..1 |
| `teams` | `project_id` | `projects` | `id` | CASCADE | لا | 0..N |
| `teams` | `leader_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `team_members` | `project_id` | `projects` | `id` | RESTRICT | لا | 0..N |
| `team_members` | `team_id, project_id` | `teams` | `id, project_id` | CASCADE | لا | 0..N |
| `team_members` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `team_invitations` | `team_id` | `teams` | `id` | CASCADE | لا | 0..N |
| `team_invitations` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `team_join_requests` | `team_id` | `teams` | `id` | CASCADE | لا | 0..N |
| `team_join_requests` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `notifications` | `created_by` | `users` | `id` | SET NULL | نعم | 0..N |
| `notification_recipients` | `notification_id` | `notifications` | `id` | CASCADE | لا | 0..N |
| `notification_recipients` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `notification_preferences` | `user_id` | `users` | `id` | RESTRICT | لا | 0..1 |
| `push_subscriptions` | `user_id` | `users` | `id` | RESTRICT | لا | 0..N |
| `audit_logs` | `actor_id` | `users` | `id` | SET NULL | نعم | 0..N |

## ترتيب الترحيلات (`Migration Order`)

يجب استخدام التسلسل الخطي المعتمد في [خطة الترحيلات (`Migration Plan`)](../08-implementation-planning/SIM_Migration_Plan.md). يتم التراجع (`Rollback`) بالترتيب العكسي، مع إنشاء مفتاح الأب المركّب للفرق قبل إنشاء المفتاح الأجنبي التابع له.

## القيود غير المعبَّر عنها بالتعددية (`Cardinality`)
- جميع المفاتيح الأساسية (`PKs`) من نوع `BIGINT UNSIGNED AUTO_INCREMENT` مع أنواع مفاتيح أجنبية غير سالبة مطابقة لها.
- يدعم القيد `UNIQUE teams(id, project_id)` المفتاح الأجنبي المركّب في `team_members`، ويحل الفهرس `INDEX team_members(team_id, project_id)` محل الفهرس المستقل على `team_id`. يُمنع تكرار المفتاح الأجنبي أحادي العمود للفريق. يجب الحفاظ على القيد `UNIQUE(project_id,user_id)`.
- تحتوي جداول `educational_files` و`ai_summaries` و`content_views` على قيود فحص `XOR` للأب (محاضرة أو سكشن)، وللجدولين الأولين مفتاح تفرد (`UNIQUE`) لكل أب.
- يحتوي `schedule_selections` على `UNIQUE(schedule_id,course_id)`؛ ويجب التحقق من نوع الخيار وهوية المقرر داخل معاملات التطبيق.
- يحتوي جدولا `lectures` و`sections` على `UNIQUE(course_id,number)` مع أرقام موجبة.
- يحتوي `assignment_submission_statuses` على `UNIQUE(assignment_id,user_id)` وقيد `CHECK` لاتساق `status`/`submitted_at`.
- يحتوي جدولا `team_invitations` و`team_join_requests` على `UNIQUE(team_id,user_id)`.
- يحتوي `notification_recipients` على `UNIQUE(notification_id,user_id)`، ويحتوي `push_subscriptions` على `UNIQUE(endpoint_hash)`.
- يحتوي `users` على قيود تفرد على `student_id` و`email` و`phone_number`؛ وتحتوي `academic_levels` و`groups` على تفرد في `name`؛ ويحتوي `courses` على تفرد في `course_code`.
- الاحتفاظ ببقية قيود `CHECK` والفهارس المذكورة في تصاميم الوحدات.
- معرّفات الكيانات في سجل التدقيق (`Audit Log`) هي مراجع تاريخية متعددة الأشكال وليست مفاتيح أجنبية. كما لا يمتلك جدول `semesters` مفتاحًا أجنبيًا تشغيليًا مباشرًا.

## حدود التنفيذ والقرارات
- يُعدّ ترتيب الترحيلات وتجميع المخطط قرارين هندسيين، دون أي تعديل على وثائق `PRD`.
- يتطلب ضمان وجود مالك (`Owner`) واحد فقط وفصل دراسي نشط واحد فقط فرضًا آمنًا ضد التزامن، دون استحداث قيود فيزيائية جديدة ضمنيًا.
- تبقى تفاصيل ترتيب الأقفال الدقيق، والأقفال الخاصة بكل عملية، وغيرها من التفاصيل المدرجة في سجل القرارات المفتوحة (`Open Decisions Register`) قرارات مفتوحة.
- يعكس هذا المخطط وثائق التصميم المُراجعة وتصحيح المفتاح الأجنبي المركّب الوارد في `SIM_Database_Review.md`، ولا يُعدّ شهادة على تنفيذ الترحيلات أو حسمًا للتعارضات بين وثائق `PRD`.
- يجب التحقق من توافق قيود `CHECK`/`FK` في MySQL، ومسارات الحذف المتتابع (`Cascade Paths`)، والتراجع (`Rollback`)، وسلامة البيانات وقت التشغيل عبر اختبارات التكامل (`Integration Tests`).

## المصادر
وثائق تصميم قواعد البيانات الثماني للوحدات ووثيقة `SIM_Database_Review.md`. وتبقى التعريفات الكاملة للسمات وقيود الأعمال محفوظة في تلك الوثائق.

المراجعة الأمنية: عمود `users.auth_version` وتوسيع أغراض `OTP`؛ دون جداول أو مفاتيح أجنبية إضافية.


## مراجعة دورة حياة الذكاء الاصطناعي 0.2
لا توجد جداول أو مفاتيح أجنبية جديدة؛ العمود `source_file_id` هو لقطة هوية مُتحقّق منها، وليس مفتاحًا أجنبيًا. وتبقى علاقات `XOR` والتفرد القائمة كما هي. راجع تصميم قاعدة بيانات المقررات الدراسية (`Courses`) لقابلية القيمة الفارغة والقيود والفهارس.

## مواءمة تخطيط التنفيذ — 2026-12-02

تحافظ القرارات `D01`–`D03` و`D21` على جميع الجداول الـ 31 والعلاقات القائمة. ومالك الفصل الدراسي هو وحدة `SemesterManagement`. وتوثّق [خطة الترحيلات](../08-implementation-planning/SIM_Migration_Plan.md) التسلسل الخطي المعتمد للإنشاء وتتحقق من جميع الجداول الأب الثابتة. ويبقى تنفيذ الترحيلات والتراجع عنها على MySQL بوابة تحقق إلزامية.
