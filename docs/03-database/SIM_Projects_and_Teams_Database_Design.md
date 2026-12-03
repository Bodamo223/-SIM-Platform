# منصة SIM — تصميم قاعدة بيانات المشاريع والفرق (Projects & Teams)

الحالة: التصميم الهيكلي معتمد؛ تفاصيل التنفيذ معلّقة لحين الاستكمال.

## 1. النطاق والمعايير

يمتلك هذا الموديول المشاريع (`projects`)، والفرق (`teams`)، والعضويات (`team_members`)، والدعوات المعلّقة (`team_invitations`)، وطلبات الانضمام المعلّقة (`team_join_requests`). وُجدت المشاريع لتنظيم الفرق حصريًا، وليس لإدارة التسليمات أو الدرجات أو المواعيد النهائية. تعتمد قاعدة البيانات MySQL بمحرك InnoDB، ومقارنة النصوص `utf8mb4_unicode_ci`، وLaravel Migrations، وطوابع زمنية من نوع `DATETIME` بتوقيت `UTC`، ومفاتيح أساسية من نوع `BIGINT UNSIGNED` ذات تزايد تلقائي (`AUTO_INCREMENT`). وتستخدم جميع المفاتيح الأجنبية (`Foreign Keys`) القيد `ON UPDATE RESTRICT`.

## 2. الجداول

### projects

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| course_id | BIGINT UNSIGNED | NOT NULL, UNIQUE, FK courses.id |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

### teams

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| project_id | BIGINT UNSIGNED | NOT NULL, FK projects.id |
| leader_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| max_members | SMALLINT UNSIGNED | NOT NULL, CHECK >= 1 |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

يُشتق اسم العرض الخاص بالفريق من اسم القائد الحالي. وتشمل السعة القصوى (`max_members`) القائد نفسه، وهي غير قابلة للتغيير (`Immutable`) بعد الإنشاء. ويُسمح بأن تكون السعة مساويةً لـ 1.

### team_members

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| project_id | BIGINT UNSIGNED | NOT NULL, FK projects.id |
| team_id | BIGINT UNSIGNED | NOT NULL, FK teams.id |
| user_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

القيد `UNIQUE (project_id, user_id)`. يُسجَّل القائد أيضًا كسجل عضوية في هذا الجدول. ويتيح تكرار معرّف المشروع (`project_id`) فرض التفرد على مستوى قاعدة البيانات لمنع انتماء الطالب لأكثر من فريق داخل المشروع نفسه.

### team_invitations

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| team_id | BIGINT UNSIGNED | NOT NULL, FK teams.id |
| user_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| created_at | DATETIME | NOT NULL |

القيد `UNIQUE (team_id, user_id)`. تُخزَّن الدعوات المعلّقة فقط؛ ولا توجد أعمدة للحالة (`status`) أو معرّف المرسِل أو `updated_at`.

### team_join_requests

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| team_id | BIGINT UNSIGNED | NOT NULL, FK teams.id |
| user_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| created_at | DATETIME | NOT NULL |

القيد `UNIQUE (team_id, user_id)`. تُخزَّن طلبات الانضمام المعلّقة فقط؛ ولا توجد أعمدة للحالة (`status`) أو معرّف القائد أو `updated_at`.

## 3. العلاقات وسياسات الحذف

| الجدول الابن (Child) | المفتاح الأجنبي | الجدول الأب (Parent) | ON DELETE |
|---|---|---|---|
| projects | course_id | courses.id | RESTRICT |
| teams | project_id | projects.id | CASCADE |
| teams | leader_id | users.id | RESTRICT |
| team_members | project_id | projects.id | RESTRICT |
| team_members | team_id | teams.id | CASCADE |
| team_members | user_id | users.id | RESTRICT |
| team_invitations | team_id | teams.id | CASCADE |
| team_invitations | user_id | users.id | RESTRICT |
| team_join_requests | team_id | teams.id | CASCADE |
| team_join_requests | user_id | users.id | RESTRICT |

يمتلك كل مقرر دراسي صفرًا أو مشروعًا واحدًا. وجميع العلاقات الأخرى المذكورة هي علاقات واحد إلى متعدد (One-to-Many) من الجدول الأب إلى الجدول الابن.

المفتاح الأجنبي المركّب الإضافي المعتمد: `team_members (team_id, project_id)` يشير إلى `teams (id, project_id)` مع القيدين `ON DELETE CASCADE` و`ON UPDATE RESTRICT`. ويُعد المفتاح الفريد الداعم في الجدول الأب والفهرس في الجدول الابن الواردان أدناه من ضرورات التنفيذ لهذا القيد المعتمد. ويصبح المفتاح الأجنبي المستقل `team_id` زائدًا عن الحاجة إذا حلّ محله المفتاح الأجنبي المركّب؛ ويجب تأكيد صياغة ذلك في Laravel Migration قبل التنفيذ.

## 4. الفهارس (Indexes)

| الجدول | الفهارس المعتمدة |
|---|---|
| projects | PK(id), UNIQUE(course_id) |
| teams | PK(id), INDEX(project_id), INDEX(leader_id) |
| team_members | PK(id), UNIQUE(project_id,user_id), INDEX(team_id), INDEX(user_id) |
| team_invitations | PK(id), UNIQUE(team_id,user_id), INDEX(user_id) |
| team_join_requests | PK(id), UNIQUE(team_id,user_id), INDEX(user_id) |

فهارس دعم المفتاح الأجنبي المركّب: `UNIQUE teams(id,project_id)`، و`INDEX team_members(team_id,project_id)`. ويمكن للأخير أن يحل محل فهرس `team_id` المستقل لأن له نفس العمود البادئ (Leading Column). هذه المفاتيح الداعمة مشتقة من العلاقة المركّبة المعتمدة وليست متطلبات منتج إضافية.

## 5. مخطط العلاقات (ERD)

```mermaid
erDiagram
    COURSES ||--o| PROJECTS : has
    PROJECTS ||--o{ TEAMS : contains
    PROJECTS ||--o{ TEAM_MEMBERS : scopes
    TEAMS ||--|{ TEAM_MEMBERS : contains
    USERS ||--o{ TEAMS : leads
    USERS ||--o{ TEAM_MEMBERS : joins
    TEAMS ||--o{ TEAM_INVITATIONS : sends
    USERS ||--o{ TEAM_INVITATIONS : receives
    TEAMS ||--o{ TEAM_JOIN_REQUESTS : receives
    USERS ||--o{ TEAM_JOIN_REQUESTS : submits
```

## 6. السلامة والمعاملات (Transactions)

- يجب إنشاء الفريق وعضوية منشئه بصورة ذرية (Atomically)، مع التحقق من وجود وصول مؤكَّد للمقرر الدراسي وعدم وجود عضوية قائمة للطالب في المشروع نفسه.
- لا يجوز إلا للقائد الحالي قبول/رفض طلبات الانضمام، أو دعوة الطلاب، أو إزالة الأعضاء الآخرين، أو حذف الفريق. بينما يقبل الطالب المدعو دعوته أو يرفضها بنفسه.
- يجب أن يتحقق قبول دعوة معلّقة أو طلب انضمام معلّق بصورة ذرية من التفويض (`Authorization`)، والوصول للمقرر الدراسي، وتفرد العضوية في المشروع، وتوفر السعة المتاحة، ثم إدراج العضوية وحذف السجل المعلّق الذي تم قبوله.
- يجب قفل صف الفريق (`Row Lock`) أثناء العمليات الحساسة للسعة؛ كما يحمي قيد التفرد `(project_id, user_id)` من محاولات الانضمام المتزامنة إلى فرق متعددة. ولا يزال الترتيب الدقيق للأقفال واستراتيجية إعادة المحاولة قرارات تنفيذية لاحقة.
- يؤدي رفض الدعوة أو طلب الانضمام إلى حذف سجله. ويؤدي الانضمام إلى فريق إلى إلغاء جميع الدعوات وطلبات الانضمام المعلّقة الأخرى الخاصة بالطالب في المشروع نفسه.
- يجب أن يكون القائد دائمًا عضوًا في الفريق نفسه؛ ويُفرض ذلك داخل معاملات Laravel دون اقتراح مفتاح أجنبي دائري (Circular Foreign Key).
- عند مغادرة القائد، يُختار أقدم عضو متبقٍ حسب `created_at` ثم `id`. وإذا لم يتبقَّ أي عضو، يُحذف الفريق. وتبقى الدعوات وطلبات الانضمام مرتبطة بالفريق المتبقي لتصبح قابلة للإدارة من قِبل قائده الجديد.
- يجوز للمسؤول (`Admin`) والمالك (`Owner`) تغيير القائد إلى عضو حالي في الفريق، لكن لا يجوز لهما إدارة العضويات أو قبول/رفض الطلبات نيابةً عن القائد.
- يجب إزالة العضوية عندما لم يعد الجدول الدراسي المؤكَّد للطالب يتضمن مقرر المشروع، مع تطبيق استبدال القائد أو حذف الفريق الفارغ حسب الحاجة.
- حذف الحساب: يجب إزالة دعوات المستخدم وطلباته وعضوياته واستبدال القيادة أو حذف الفرق الفارغة قبل حذف المستخدم، وذلك ضمن معاملة حذف الحساب الموحدة على مستوى المنصة.
- حذف المشروع: يجب تنظيف سجلات العضوية صراحةً قبل حذف المشروع لأن القيد على `project_id` في `team_members` هو `RESTRICT`؛ بينما يؤدي حذف الفريق إلى حذف السجلات المعلّقة والعضويات المتبقية تسلسليًا (`CASCADE`). يجب تنفيذ ذلك في معاملة واحدة (`Database Transaction`).
- تؤدي إعادة ضبط الفصل الدراسي (الترم) إلى إزالة سجلات الفصل من الجداول الخمسة بترتيب آمن يراعي الاعتماديات، مع بقاء حسابات المستخدمين.

## 7. التكامل بين الموديولات

يوفر موديول المقررات الدراسية (`Courses`) هوية المقرر، ويوفر منشئ الجدول (`Schedule Builder`) الاختيارات المؤكَّدة، ويوفر موديول الهوية والوصول (`Identity & Access`) المستخدمين والأدوار. ويتولى موديول الإشعارات (`Notifications`) تحديثات المشاريع وأحداث الفرق المعتمدة. ولم يُعتمد أي متطلب لتسجيل أحداث المشاريع والفرق في سجل التدقيق (`Audit Log`).

## 8. قرارات التنفيذ المتبقية

لا يوجد انتهاء صلاحية تلقائي مبني على الزمن. يجب تأكيد دلالات الإلغاء الذري (Atomic Cancellation Semantics) وآلية القفل الدقيقة قبل تفعيل عمليات القبول؛ إذ لا تحدد وثيقة المتطلبات (`PRD`) هذه السياسات. ولا يُشترط تخزين سجل تاريخي للدعوات أو الطلبات في ظل التصميم المعتمد المقتصر على السجلات المعلّقة فقط (`Pending-Only Design`).

## المواءمة مع تخطيط التنفيذ — 2026-12-02

يؤدي نجاح العضوية إلى إلغاء جميع الدعوات وطلبات الانضمام المعلّقة الأخرى لذلك الطالب في المشروع نفسه. يجوز للطلاب التقديم مرة أخرى بعد المغادرة وإعادة التحقق من الأهلية. لا يوجد انتهاء صلاحية زمني. يجب أن يؤكد العمل القادم كيفية تمثيل الإلغاء وعمليات القبول المتزامنة المتقادمة (Stale Concurrent Accepts) ضمن عقد السجلات المعلّقة فقط قبل تفعيله. لم يُعتمد أي حقل حالة (`status`) جديد أو جدول جديد أو نقطة نهاية (`API Endpoint`) جديدة. يجب التدقيق (`Audit Log`) فقط في عمليات الإنشاء والتعديل والحذف الإدارية الناجحة للمشاريع، وفي إعادة تعيين القائد إداريًا؛ بينما تبقى إجراءات الطلاب وانتقال القيادة التلقائي خارج سجل التدقيق الإداري (`D04`/`D10`).
