# التواصل بين الوحدات (`Module Communication`) – وثيقة التصميم المعماري

**المشروع:** منصة SIM  
**المرحلة:** التصميم المعماري (`Architecture Design`)  
**الحالة:** مكتملة ومعتمدة

---

## 1. نظرة عامة (`Overview`)

تهدف هذه المرحلة إلى تحديد كيفية التواصل والتكامل بين Modules منصة SIM، مع الحفاظ على استقلالية كل Module ومسؤولياته.

تشمل هذه الوثيقة:

- العلاقات بين الموديولات.
- استخدام Service Calls وDomain Events.
- تحديد مسؤولية كل Module في العمليات المشتركة.
- التكامل مع Shared Infrastructure.
- قواعد حذف البيانات وتصفير الترم.
- قواعد الوصول إلى بيانات الموديولات الأخرى.

## 2. قواعد التواصل المعماري (`Architectural Communication Rules`)

تعتمد المنصة القواعد التالية:

### 2.1 عزل الوحدات (`Module Isolation`)

- كل Module مسؤول عن بياناته وBusiness Logic الخاصة به.
- ممنوع على أي Module قراءة أو تعديل جداول Module آخر مباشرة.
- التواصل بين الموديولات يتم من خلال Services أو Domain Events.
- كل Module ينفذ التعديلات على بياناته بنفسه.

### 2.2 استدعاءات الخدمات (`Service Calls`)

تُستخدم عندما يحتاج Module إلى بيانات أو نتيجة فورية من Module آخر.

أمثلة:
- الحصول على بيانات الطالب من Identity & Access.
- الحصول على بيانات المقرر من Courses.
- التحقق من المقررات الموجودة في جدول الطالب المعتمد.

### 2.3 أحداث النطاق (`Domain Events`)

تُستخدم للإعلان عن حدوث تغيير تحتاج Modules أخرى إلى الاستجابة له.

أمثلة:
- حذف مقرر.
- حذف أو تعديل موعد محاضرة.
- اعتماد تغيير في جدول الطالب.
- إنشاء تكليف أو امتحان.

الموديول الذي يرسل الحدث لا ينفذ Business Logic الخاصة بالموديولات المستقبلة.

## 3. تكاملات `Identity & Access`

### 3.1 Identity & Access ↔ User Schedule

- عند حذف حساب طالب، يطلب Identity & Access من User Schedule حذف الجدول والاختيارات التابعة للطالب.
- User Schedule ينفذ الحذف على بياناته بنفسه.
- لا يتم إنشاء جدول تلقائي عند إنشاء حساب جديد.
- User Schedule يستعلم من Identity & Access عن بيانات الهوية وحالة الحساب عند الحاجة.

**آلية التواصل:** `Service Calls` + حذف منسّق (`Coordinated Deletion`).

### 3.2 Identity & Access ↔ Assignments

- عند حذف حساب طالب، يطلب Identity & Access من Assignments حذف سجلات حالات التسليم الخاصة به.
- Assignments ينفذ الحذف على بياناته.
- عند عرض بيانات الطالب للإدارة، يستعلم Assignments عن الاسم وStudent ID من Identity & Access.

**آلية التواصل:** `Service Calls` + حذف منسّق (`Coordinated Deletion`).

### 3.3 Identity & Access ↔ Exams

- Exams يحتفظ بمعرف المسؤول الذي أنشأ أو عدّل أو حذف الامتحان.
- يستعلم من Identity & Access عن بيانات المسؤول عند الحاجة.
- لا توجد بيانات امتحانات شخصية للطالب تحتاج إلى حذف عند حذف حسابه.
- يحتفظ Audit Log بهوية المسؤول التاريخية.

**آلية التواصل:** `Service Calls`.

### 3.4 Identity & Access ↔ Projects & Teams

- Projects & Teams يحتفظ بمعرفات الطلاب في العضويات والدعوات وطلبات الانضمام.
- يستعلم من Identity & Access عن بيانات الطلاب عند الحاجة، مثل الاسم وStudent ID.
- يتحقق من صلاحية الحساب عند تنفيذ العمليات التي تتطلب حسابًا نشطًا.
- عند حذف حساب طالب، يطلب Identity & Access من Projects & Teams حذف البيانات التابعة له.
- Projects & Teams ينفذ الحذف بنفسه.

**آلية التواصل:** `Service Calls` + حذف منسّق (`Coordinated Deletion`).

### 3.5 Identity & Access ↔ Notifications

عند حذف حساب طالب، يطلب Identity & Access من Notifications حذف:

- إشعارات الطالب الشخصية.
- حالات القراءة الخاصة به.
- اشتراكات Push Notifications الخاصة به.

Notifications مسؤول عن تنفيذ الحذف.

يمكن الاستعلام من Identity & Access عن بيانات الحساب عند الحاجة لعرض معلومات المستلمين.

**آلية التواصل:** `Service Calls` + حذف منسّق (`Coordinated Deletion`).

### 3.6 Identity & Access ↔ Audit Log

Identity & Access يرسل أحداث العمليات الإدارية إلى Audit Log، وتشمل:

- إنشاء حساب طالب.
- تعديل بيانات الطالب بواسطة Admin أو Owner.
- حذف حساب طالب بواسطة Admin أو Owner.
- Ban / Unban.
- ترقية أو تخفيض دور المستخدم.

Audit Log مسؤول عن حفظ السجلات.

**الحفاظ على الهوية التاريخية (`Historical Identity Preservation`):**

- لا يعتمد السجل التاريخي على وجود حساب المسؤول حاليًا.
- يحتفظ باسم المسؤول وStudent ID كما كانا وقت تنفيذ العملية.
- تظل السجلات محفوظة حتى بعد حذف الحساب أو تغيير بياناته.

**آلية التواصل:** `Domain Events`.

## 4. تكاملات `Courses`

### 4.1 Courses ↔ User Schedule

User Schedule يستعلم من Courses عن:

- بيانات المقررات.
- المواعيد المتاحة للمحاضرات والسكاشن.
- بيانات المواعيد اللازمة لعرض الجدول.

Courses يرسل Domain Events عند تعديل أو حذف Schedule Option.

User Schedule مسؤول عن معالجة تأثير التغيير على جداول الطلاب:

- عند حذف موعد، تزال الاختيارات التي تشير إليه.
- تتحول الجداول المتأثرة إلى Incomplete.
- عند تعديل موعد، يعاد التحقق من جداول الطلاب الذين اختاروه.
- تتحول الجداول التي ظهر بها تعارض فقط إلى Incomplete.
- تصل إشعارات التعديل أو الحذف لجميع الطلاب الذين لديهم المقرر في جداولهم المعتمدة.

Courses لا يتولى معالجة تعارضات جداول الطلاب.

### 4.2 Courses ↔ Assignments

- Assignments يحتفظ بمعرف المقرر Course ID.
- يستعلم من Courses عن اسم المقرر وكوده عند الحاجة.
- عند تصفير الترم، يحذف Assignments بيانات التكليفات وحالات التسليم التشغيلية.

### 4.3 Courses ↔ Exams

- Exams يحتفظ بمعرف Course ID.
- يستعلم من Courses عن بيانات المقرر عند الحاجة.
- Exams يحذف الامتحانات التابعة للمقرر.
- عند تصفير الترم، يحذف Exams بيانات الامتحانات التشغيلية.

### 4.4 Courses ↔ Projects & Teams

- Projects & Teams يحتفظ بمعرف Course ID المرتبط بالمشروع.
- يستعلم من Courses عن بيانات المقرر عند الحاجة.
- Projects & Teams يحذف المشروع والفرق والعضويات والدعوات وطلبات الانضمام التابعة له.
- عند تصفير الترم، يحذف بيانات المشروعات والفرق التشغيلية.

### 4.5 Courses ↔ File Storage

- Courses يطلب من File Storage رفع ملفات المحاضرات والسكاشن.
- File Storage مسؤول عن التخزين الفعلي والتنزيل والحذف.
- Courses يحتفظ ببيانات الملف الوصفية، مثل الاسم والنوع والحجم والمعرف.
- File Storage لا يقرر متى يُحذف الملف؛ القرار يعود إلى الموديول المالك للمحتوى.

## 5. تكاملات `User Schedule`

### 5.1 User Schedule ↔ Assignments

- Assignments يستعلم من User Schedule عن المقررات الموجودة في جدول الطالب المعتمد.
- User Schedule يعيد بيانات المقررات وحالة اعتماد الجدول.
- Assignments يعرض التكليفات التي يحق للطالب الوصول إليها.
- عند إزالة مقرر من الجدول المعتمد، يفقد الطالب الوصول إلى تكليفاته.
- تظل حالات التسليم محفوظة.
- إذا أعاد الطالب المقرر إلى جدوله المعتمد، يستعيد الوصول إلى حالاته السابقة.
- عند تصفير الترم، يحذف Assignments بيانات التكليفات وحالات التسليم.

**آلية التواصل:** `Service Calls`.

### 5.2 User Schedule ↔ Exams

- Exams يستعلم من User Schedule عن المقررات الموجودة في جداول الطلاب المعتمدة.
- يستخدم البيانات لتحديد الامتحانات التي تظهر لكل طالب.
- يستعلم عن الطلاب المسجلين في المقررات للتحقق من تعارض امتحانات مقررات مختلفة.
- Exams مسؤول عن منطق التحقق من تعارض الامتحانات.

**آلية التواصل:** `Service Calls`.

### 5.3 User Schedule ↔ Projects & Teams

- Projects & Teams يستعلم من User Schedule للتأكد من وجود المقرر في جدول الطالب المعتمد.
- يجب أن يكون المقرر ضمن الجدول المعتمد حتى يستطيع الطالب الوصول إلى المشروع أو إنشاء فريق أو الانضمام إلى فريق.

**عند إزالة مقرر من الجدول المعتمد:**

- User Schedule يصدر Domain Event.
- Projects & Teams يستقبل الحدث ويزيل الطالب نهائيًا من الفريق المرتبط بالمشروع.
- إذا كان الطالب قائد الفريق، يتم اختيار قائد جديد تلقائيًا.
- تنتقل الدعوات وطلبات الانضمام الحالية إلى القائد الجديد.
- إذا أصبح الفريق بلا أعضاء، يُحذف الفريق مع العضويات والدعوات والطلبات التابعة له.

User Schedule لا يتولى تعديل عضويات الفرق بنفسه.

**آلية التواصل:** `Service Calls` + `Domain Events`.

## 6. الوحدات (`Modules`) ↔ `Notifications`

Notifications هو المسؤول المركزي عن إنشاء الإشعارات وإدارة المستلمين وحالات القراءة وإرسال Push Notifications.

تقوم الموديولات بإرسال Domain Events عند وقوع الأحداث التي تتطلب إشعارات.

### 6.1 مصادر الأحداث (`Event Sources`)

**Courses**
- إنشاء تغيير استثنائي لموعد محاضرة أو سكشن.
- تعديل التغيير الاستثنائي.
- إلغاء التغيير الاستثنائي.
- تعديل أو حذف موعد أساسي وفق قواعد الإشعارات المعتمدة.

**User Schedule**
- حذف موعد اختاره الطالب.
- تعديل موعد أدى إلى تعارض في جدول الطالب.

**Assignments**
- إنشاء Assignment.
- تعديل Assignment.
- حذف Assignment.

**Exams**
- إنشاء Exam.
- تعديل Exam.
- حذف Exam.

**Projects & Teams**
- تعديل بيانات Project.
- إرسال Invitation.
- إرسال Join Request.
- قبول أو رفض Join Request.
- قبول Invitation.
- إزالة عضو.
- تغيير قائد الفريق.
- مغادرة عضو.

### 6.2 معالجة الإشعارات (`Notification Processing`)

- الموديول المصدر يرسل الحدث.
- Notifications يستقبل الحدث.
- Notifications يحدد المستلمين وفق قواعد الجمهور المعتمدة.
- ينشئ سجلات الإشعارات.
- يدير Read/Unread.
- يرسل Push للمستخدمين الذين فعّلوا هذه الخاصية.

### 6.3 التغييرات الاستثنائية لمرة واحدة في الجدول (`One-Time Schedule Changes`)

عند إنشاء أو تعديل تغيير استثنائي لموعد:

- يظهر الموعد الاستثنائي بدل الموعد الأسبوعي الأساسي في التاريخ المحدد.
- لا يتغير الموعد الأسبوعي الأساسي.
- بعد انتهاء تاريخ الاستثناء، يعود عرض الموعد الأساسي.
- Notifications يرسل الإشعارات المتعلقة بإنشاء التغيير أو تعديله أو إلغائه.

Notifications مسؤول عن الإشعار، بينما Courses مسؤول عن بيانات التغيير وUser Schedule مسؤول عن معالجة تأثيره على جداول الطلاب عند الحاجة.

## 7. الوحدات (`Modules`) ↔ `Audit Log`

Audit Log يستقبل الأحداث الإدارية من الموديولات المسؤولة عنها.

### الوحدات التي ترسل أحداث التدقيق (`Audit Events`)

| الوحدة (`Module`) | العمليات (`Operations`) |
|---|---|
| Identity & Access | إنشاء الحسابات وتعديلها وحذفها إداريًا، Ban/Unban، تغيير الأدوار |
| Courses | إنشاء وحذف Lecture/Section، تعديل البيانات، رفع وحذف الملفات، حذف المقرر |
| Assignments | Create / Update / Delete |
| Exams | Create / Update / Delete |
| Notifications | العمليات الإدارية الخاصة بالإشعارات |

### الوحدات التي لا تمتلك سجلات تدقيق إدارية (`Administrative Audit Records`)

- Projects & Teams: لا يسجل عملياته في Audit Log وفق القرار المعتمد.
- User Schedule: تعديلات جداول الطلاب لا تسجل في Administrative Audit Log.

Audit Log يحتفظ بالسجلات التاريخية حتى بعد حذف البيانات التشغيلية المرتبطة بها.

## 8. تكاملات `Admin Dashboard`

Admin Dashboard هي Presentation / Query Layer وليست Module مالكًا للبيانات.

### قواعد التواصل (`Communication Rules`)

- تستعلم Dashboard من الموديولات من خلال Services أو Query Interfaces.
- لا تقرأ جداول الموديولات مباشرة.
- كل Module مسؤول عن حساب الإحصائيات الخاصة ببياناته.
- Dashboard تجمع النتائج وتعرضها.

### مصادر البيانات (`Data Sources`)

| بيانات لوحة التحكم (`Dashboard Data`) | الوحدة المصدر (`Source Module`) |
|---|---|
| إجمالي الطلاب (`Total Students`) | Identity & Access |
| الطلاب النشطون (`Active Students`) | Identity & Access |
| الطلاب المحظورون (`Banned Students`) | Identity & Access |
| المقررات الدراسية (`Courses`) | Courses |
| تحليلات المحتوى (`Content Analytics`) | Courses |
| التكليفات (`Assignments`) | Assignments |
| الامتحانات (`Exams`) | Exams |
| المشروعات (`Projects`) | Projects & Teams |
| إحصائيات الإشعارات (`Notifications Statistics`) | Notifications |
| النشاط الأخير (`Recent Activity`) | Audit Log |
| الجداول غير المكتملة (`Incomplete Schedules`) | User Schedule |

## 9. تكاملات البنية التحتية المشتركة (`Shared Infrastructure Integrations`)

### 9.1 إدارة قوائم الانتظار (`Queue Management`)

- الموديول يرسل Job عند الحاجة إلى تنفيذ عملية غير متزامنة.
- Queue Management يتولى تخزين المهام وتشغيلها وإعادة المحاولة عند الفشل.
- Worker ينفذ المهمة باستخدام Business Logic الخاصة بالموديول المصدر.
- Queue Management لا يحتوي على Business Logic خاصة بالموديولات.

مثال: Courses يرسل Job لتوليد AI Summary، والـ Worker ينفذ منطق التوليد التابع لـ Courses.

### 9.2 المهام المجدولة (`Scheduled Tasks`)

- كل Module يحدد العمليات الدورية التي يحتاج إليها.
- Scheduled Tasks يحدد مواعيد تشغيلها.
- عند حلول موعد التنفيذ، يتم إرسال Job إلى Queue.
- Worker ينفذ العملية باستخدام منطق الموديول المسؤول عنها.

أمثلة:
- Notifications: حذف الإشعارات بعد 30 يومًا.
- Assignments: تحديث حالات التكليفات إلى Missed بعد انتهاء المواعيد النهائية.
- Identity & Access: عمليات تحديث Online Status عند الحاجة.

Scheduled Tasks لا ينفذ Business Logic بنفسه.

### 9.3 `Redis` / التخزين المؤقت (`Caching`)

- كل Module يحدد البيانات التي يحتاج إلى تخزينها مؤقتًا.
- يستخدم Laravel Cache API للتعامل مع Redis.
- كل Module مسؤول عن تحديث أو إبطال Cache الخاص ببياناته.
- Redis يوفر التخزين المشترك ولا يحتوي على Business Logic.
- يمكن استخدام Redis أيضًا كـ Queue Backend وSession Storage وRate Limiting وOnline Presence.

### 9.4 الاتصال الفوري (`Real-Time Communication`)

تعتمد المنصة على Laravel Reverb.

- كل Module يحدد الأحداث التي يحتاج إلى بثها.
- Reverb مسؤول عن توصيل الأحداث لحظيًا إلى الواجهات المتصلة.
- الموديول يظل مسؤولًا عن Business Logic والبيانات والصلاحيات.

أمثلة:
- Identity & Access: Online Presence.
- Notifications: الإشعارات الجديدة.
- Courses: تغييرات المواعيد الاستثنائية.

## 10. قواعد الحذف عبر الوحدات (`Cross-Module Deletion Rules`)

### 10.1 حذف الحساب (`Account Deletion`)

Identity & Access هو المسؤول عن تنسيق حذف الحساب.

كل Module يحذف البيانات التي يملكها بنفسه.

تشمل البيانات التابعة:

- User Schedule: الجداول والاختيارات.
- Assignments: حالات التسليم.
- Projects & Teams: العضويات والدعوات وطلبات الانضمام.
- Notifications: الإشعارات الشخصية وحالات القراءة واشتراكات Push.

لا يتم حذف بيانات الموديولات الأخرى مباشرة من Identity & Access.

### 10.2 حذف المقرر الدراسي (`Course Deletion`)

لا يمكن حذف تعريفات المقررات الدراسية أو تعطيلها بواسطة أي دور. ولا يُنفَّذ أي سير عمل أو حدث لحذف مقرر دراسي. وتُعد إزالة اختيار المقرر الدراسي وتصفير الفصل الدراسي عمليتين منفصلتين.

### 10.3 تصفير الفصل الدراسي (`Term Reset`)

Owner يبدأ عملية التصفير يدويًا من Admin Dashboard.

الموديولات المشاركة:

| الوحدة (`Module`) | مسؤولية التصفير (`Reset Responsibility`) |
|---|---|
| Courses | حذف المحتوى التعليمي والمواعيد التشغيلية والملفات التابعة، وتصفير إحصائيات المشاهدة |
| User Schedule | حذف جداول الطلاب واختيارات المقررات |
| Assignments | حذف التكليفات وحالات التسليم |
| Exams | حذف الامتحانات |
| Projects & Teams | حذف المشروعات والفرق والعضويات والدعوات والطلبات |
| Notifications | حذف الإشعارات والبيانات التابعة |

لا يتم تصفير:

- Identity & Access.
- Audit Log.

**قواعد تصفير الفصل الدراسي (`Term Reset Rules`):**

- التصفير يدوي بواسطة Owner.
- يجب أن تشارك الموديولات في حذف البيانات التي تملكها.
- لا يبدأ الترم الجديد قبل اكتمال التصفير بنجاح.
- أي إحصائيات مرتبطة ببيانات تشغيلية سيتم حذفها تُحذف معها.
- لا نحتفظ بأرشيف للمحتوى التشغيلي القديم.
- تفاصيل Transactions وFailure Recovery وRollback تحدد في Integration & Transactions.

## 11. القرارات المعمارية النهائية (`Final Architectural Decisions`)

1. Modular Monolith هو الأسلوب المعماري المعتمد.
2. كل Module يمتلك بياناته وBusiness Logic الخاصة به.
3. لا يوجد وصول مباشر لجداول Module آخر.
4. Service Calls تستخدم للطلبات التي تحتاج بيانات أو نتائج فورية.
5. Domain Events تستخدم للإعلان عن أحداث تتطلب استجابة من Modules أخرى.
6. كل Module ينفذ التغييرات على بياناته بنفسه.
7. Notifications وAudit Log مسؤولان عن البيانات التي يملكانها.
8. Admin Dashboard تجمع البيانات من خلال Interfaces ولا تمتلكها.
9. Shared Infrastructure توفر الخدمات التقنية دون امتلاك Business Logic الخاصة بالموديولات.
10. حذف الحساب وتصفير الترم عمليات متعددة الموديولات تحتاج تنسيقًا مركزيًا.
11. تفاصيل Transactions وRetries وOutbox وFailure Recovery مؤجلة إلى Integration & Transactions.

## 12. التصميم التقني المعلّق (`Pending Technical Design`)

لم يتم تحديد تفاصيل التنفيذ التالية في هذه المرحلة:

- أسماء Services وMethods النهائية.
- أسماء Domain Events وPayload Schemas.
- Event Dispatching وListeners.
- Queue Jobs وWorkers وRetry Policies.
- Database Transactions وOutbox Pattern.
- Idempotency وRace Conditions.
- آليات Recovery عند فشل عمليات الحذف أو التصفير.
- آليات Authorization على مستوى APIs.
- تفاصيل Real-Time Channels وBroadcasting.

سيتم تحديد هذه التفاصيل في مراحل التصميم التالية.

---

**حالة الوثيقة: مكتملة ومعتمدة**  
**المرحلة التالية: معمارية قاعدة البيانات (`Database Architecture`)**


## أسبقية الخط الأساسي (`Baseline precedence`)
راجع `../00-governance/BASELINE_RULES.md` و`OPEN_DECISIONS.md`. لا تُعد العبارات الأقدم المتعارضة معها مرجعية للتنفيذ.

## مواءمة تخطيط التنفيذ — 2026-12-02

تمتلك **`SemesterManagement`** جدول `semesters`، وقراءات الفصل الدراسي النشط، وحماية دورة حياة الفصل الدراسي (`Lifecycle guarding`). كما تُنسّق عملية التصفير من خلال خدمات الوحدات المالكة. يتم الاحتفاظ بمعرّفات الفصول الدراسية المكتملة وأرقامها وتواريخها بشكل دائم. يُسجّل `Audit Log` تغييرات دورة الحياة الإدارية الناجحة بشكل ذري (`Atomically`). تُدقّق `Projects` عمليات `CRUD` الإدارية للمشروعات وإعادة تعيين القائد في `Audit Log`. كما تُدقّق عمليات إعادة محاولة الذكاء الاصطناعي وسحب الملخصات من خلال `Courses`. راجع [خريطة الاعتماديات](../08-implementation-planning/SIM_Module_Dependency_Map.md) للاطلاع على المخطط المرحلي.
