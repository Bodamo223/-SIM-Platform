# منصة SIM – تصميم قاعدة بيانات الإشعارات (Notifications)

الحالة: المخطط المنطقي (`Logical Schema`) معتمد؛ تفاصيل التنفيذ معلّقة لحين الاستكمال.

## المعايير

قاعدة البيانات من نوع MySQL بمحرك InnoDB، مع الترميز `utf8mb4` ومقارنة النصوص `utf8mb4_unicode_ci`. تُسمى الجداول بصيغة الجمع `snake_case` والأعمدة بصيغة `snake_case`. جميع المفاتيح الأساسية من النوع `BIGINT UNSIGNED AUTO_INCREMENT`. تطابق المفاتيح الأجنبية (`Foreign Keys`) أنواع الأعمدة المرجعية. تُخزَّن قيم `DATETIME` بتوقيت `UTC` وتُعرض بتوقيت `Africa/Cairo`. تُستخدم Laravel Migrations. وتعتمد جميع المفاتيح الأجنبية القيد `ON UPDATE RESTRICT`.

## 1. notifications

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| message | TEXT | NOT NULL |
| category | ENUM | NOT NULL |
| type | ENUM | NOT NULL |
| created_by | BIGINT UNSIGNED | NULL, FK users.id |
| created_at | DATETIME | NOT NULL |

قيم `category`: `courses`، `schedule`، `assignments`، `exams`، `projects`، `announcements`، `account`، `system`.
قيم `type`: `manual`، `automatic`.
تتطلب الإشعارات اليدوية (`manual`) مرسِلًا مفوّضًا بدور المسؤول (`Admin`) أو المالك (`Owner`) وقت الإنشاء، ويتم التحقق من ذلك في Laravel. أما الإشعارات التلقائية (`automatic`) فتكون قيمة `created_by` فيها `NULL`. كما يؤدي حذف حساب المرسِل إلى تحوّل `created_by` إلى `NULL`. الإشعارات غير قابلة للتعديل (`Immutable`)؛ ولا توجد أعمدة `updated_at` أو `title` أو `data`. يعتمد التنقل داخل التطبيق على `category` بدلًا من تخزين روابط مباشرة للعناصر.

الفهارس (`Indexes`): `PRIMARY KEY (id)`، `INDEX (created_by)`، `INDEX (created_at)`، `INDEX (category, created_at)`.

## 2. notification_recipients

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| notification_id | BIGINT UNSIGNED | NOT NULL, FK notifications.id |
| user_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| read_at | DATETIME | NULL DEFAULT NULL |
| deleted_at | DATETIME | NULL DEFAULT NULL |

صف واحد لكل إشعار ومستلم. تعني قيمة `read_at` الفارغة (`NULL`) أن الإشعار غير مقروء. وتؤدي قيمة `deleted_at` غير الفارغة إلى إخفاء الإشعار عن ذلك الطالب مع الحفاظ على إحصاءات المسؤولين (`Admin`). لا يوجد عمود `created_at` أو `updated_at`؛ حيث يُستمد وقت إنشاء الإشعار من جدول `notifications`. وتُحدَّد قائمة المستلمين وقت إنشاء الإشعار.

الفهارس (`Indexes`): `PRIMARY KEY (id)`، `UNIQUE (notification_id, user_id)`، `INDEX (user_id, deleted_at, read_at)`.

## 3. notification_preferences

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| user_id | BIGINT UNSIGNED | NOT NULL, UNIQUE, FK users.id |
| push_enabled | BOOLEAN | NOT NULL DEFAULT true |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

سجل واحد لكل طالب، يُنشأ ضمن معاملة إنشاء الحساب (`Database Transaction`). يسري هذا التفضيل عبر جميع الأجهزة ولا يتجاوز أذونات المتصفح ولا يؤثر على تسليم الإشعارات داخل التطبيق.

الفهارس (`Indexes`): `PRIMARY KEY (id)`، `UNIQUE (user_id)`.

## 4. push_subscriptions

| العمود | النوع | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| user_id | BIGINT UNSIGNED | NOT NULL, FK users.id |
| endpoint | TEXT | NOT NULL |
| endpoint_hash | CHAR(64) | NOT NULL, UNIQUE |
| p256dh | VARCHAR(255) | NOT NULL |
| auth | VARCHAR(255) | NOT NULL |
| expiration_time | DATETIME | NULL DEFAULT NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

يُخزَّن عنوان `endpoint` الأصلي لأغراض التسليم، مع تخزين بصمته السداسية العشرية بنظام `SHA-256` في `endpoint_hash` لفرض التفرد والبحث السريع. يجب أن يحسب Laravel البصمة من قيمة `endpoint` الدقيقة. وتأتي قيمتا `p256dh` و`auth` من المتصفح لدعم تشفير Web Push. أما `expiration_time` فاختياري لأن المتصفحات قد لا تزوّد المنصة به. ويمكن للطالب امتلاك عدة اشتراكات (`Push Subscriptions`).

الفهارس (`Indexes`): `PRIMARY KEY (id)`، `UNIQUE (endpoint_hash)`، `INDEX (user_id)`.

## 5. العلاقات والمفاتيح الأجنبية

| المفتاح الأجنبي | المفتاح المرجعي | ON DELETE | ON UPDATE |
|---|---|---|---|
| notifications.created_by | users.id | SET NULL | RESTRICT |
| notification_recipients.notification_id | notifications.id | CASCADE | RESTRICT |
| notification_recipients.user_id | users.id | RESTRICT | RESTRICT |
| notification_preferences.user_id | users.id | RESTRICT | RESTRICT |
| push_subscriptions.user_id | users.id | RESTRICT | RESTRICT |

علاقة `notifications` بـ `notification_recipients`: واحد إلى متعدد (One-to-Many). علاقة `users` بكل من المستلمين والاشتراكات: واحد إلى متعدد. علاقة `users` بالتفضيلات: واحد إلى صفر-أو-واحد على مستوى قاعدة البيانات، ويُفرض وجود سجل واحد لكل طالب عبر سير عمل إنشاء الحساب. علاقة `users` بالإشعارات اليدوية المنشأة: واحد إلى متعدد، مع مرجع اختياري للمرسِل.

## 6. السلامة والاستعلامات

تمنع قيود التفرد (`UNIQUE`) تكرار المستلمين، وسجلات التفضيلات، وبصمات `endpoint_hash`. ولم تُعتمد أي قيود `CHECK` إضافية. تستبعد استعلامات الطالب السجلات التي تكون فيها `deleted_at IS NOT NULL` وتقيّد `user_id` بالطالب المصادَق عليه (`Authenticated Student`). بينما تشمل إحصاءات المستلمين لدى المسؤولين السجلات التي حذفها الطلاب. وتُشتق حالة القراءة من `read_at`. كما تُشتق العدادات الخمسة من سجلات المستلمين المربوطة بجدول `notifications` دون تخزين عدادات منفصلة. ويُستخدم `created_at` الخاص بجدول `notifications` للتصفية حسب التاريخ والترتيب.

## 7. دورة الحياة والتنظيف

يقوم `Laravel Scheduler` بحذف الإشعارات بعد مرور 30 يومًا على إنشائها، ويؤدي الحذف المتسلسل للمفتاح الأجنبي (`ON DELETE CASCADE`) إلى حذف سجلات المستلمين تلقائيًا. وعند إعادة ضبط الفصل الدراسي (الترم)، تُحذف الإشعارات التابعة للفئات `courses` و`schedule` و`assignments` و`exams` و`projects`، بينما تحتفظ الفئات الأخرى بمدة انتهاء الصلاحية المعتادة. وتبقى التفضيلات (`notification_preferences`) والاشتراكات (`push_subscriptions`) محفوظة بعد إعادة ضبط الفصل الدراسي.

عند حذف الحساب، يجب إزالة سجلات المستلمين والتفضيلات والاشتراكات صراحةً ضمن معاملة قاعدة البيانات المشتركة عبر الموديولات قبل حذف سجل المستخدم. وعند تعطيل الإشعارات الفورية (`Push Notifications`) لا تُحذف الاشتراكات، بل يُستأنف الإرسال للاشتراكات الصالحة عند إعادة التفعيل. يجب حذف الاشتراكات المؤكَّد عدم صلاحيتها أو انتهاء مدتها. كما يجب إيقاف الإشعارات الفورية للحسابات المحظورة (`Banned`). ويؤدي تسجيل الخروج من جميع الأجهزة إلى حذف جميع الاشتراكات التابعة للحساب.

## 8. حدود التنفيذ

يمتلك موديول الإشعارات (`Notifications`) الجداول الأربعة بالكامل. تنشر الموديولات الأخرى الأحداث ذات الصلة، بينما يتولى موديول الإشعارات اختيار المستلمين والحفظ والتسليم. يوفر `Laravel Reverb` التحديثات الفورية داخل التطبيق، بينما تتولى `Laravel Queues` إرسال الإشعارات الفورية (`Push Notifications`) في الخلفية. وتدعم تقنيات `PWA` و`Service Worker` و`Web Push API` و`VAPID` (بروتوكول تعريف خادم التطبيق لإرسال إشعارات المتصفح) التسليم عبر المتصفح.

تبقى الحدود الدقيقة لمعاملات إنشاء الإشعارات، وإعادة المحاولة ومنع التكرار في قوائم الانتظار (`Queue Retry/Deduplication`)، وملكية الاشتراك على المتصفحات المشتركة، ومعالجة حالات التسابق (`Race Conditions`) قرارات تنفيذية لاحقة. ولم تُعتمد أي أعمدة أو فهارس إضافية لهذه الجوانب. يجب حماية قيم `endpoint` و`auth` من أي انكشاف غير مصرّح به. ولم يتم تنفيذ هذا المخطط أو اختبار Laravel Migrations الخاصة به بعد.

## المواءمة مع تخطيط التنفيذ — 2026-12-02

الفئات المعتمدة هي: `courses` و`schedule` و`assignments` و`exams` و`projects` و`announcements` و`account` و`system`. يجب اشتقاق تصنيفات "اليوم" (Today) و"أمس" (Yesterday) و"أقدم" (Older) باستخدام التواريخ التقويمية لتوقيت `Africa/Cairo`. تُحفظ الإشعارات لمدة 30 يومًا. الاشتراك (`Subscription`) مملوك للحساب؛ لذا يجب كبت التسليم للحساب القديم أثناء التبديل بين الحسابات على متصفح مشترك، وإزالة الاشتراكات عند تسجيل الخروج وفق السياسة المعتمدة، ومنع الإرسال للمستلمين المحظورين، وإسقاط الاشتراكات المنتهية أو غير الصالحة، وإعادة التحقق من الحساب و`endpoint` وقت الإرسال (`Dispatch`). كما يجب الإبقاء على نقل ملكية الاشتراك غير المتحقق منه بين مالكين مختلفين على مبدأ الإغلاق الآمن عند الفشل (`Fail-Closed`) وفق `D12`.
