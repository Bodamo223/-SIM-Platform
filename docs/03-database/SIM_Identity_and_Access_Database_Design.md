# منصة SIM – تصميم قاعدة بيانات Identity & Access

الموديول (Module): Identity & Access
معرّف PRD (PRD ID): 84271
حالة التصميم: تمت المراجعة – استنادًا إلى القرارات المعمارية المعتمدة

## 1. نظرة عامة

يتولى Identity & Access إدارة:

* حسابات المستخدمين (`User Accounts`)
* التسجيل والمصادقة (`Registration and Authentication`)
* أدوار الحساب وحالته (`Account Roles and Status`)
* التحقق عبر `OTP` (`OTP Verification`)
* إدارة الملف الشخصي (`Profile Management`)
* المستويات الأكاديمية والمجموعات (`Academic Levels and Groups`)
* سجل حظر وفك حظر الحسابات (`Account Ban and Unban History`)
* حالة الاتصال المباشر (`Online Presence`)
* تنسيق حذف الحساب (`Account Deletion Coordination`)

يمتلك الموديول بياناته وجداوله، ولا تسمح المعمارية للموديولات الأخرى بالتعامل المباشر مع هذه الجداول.

## 2. جداول قاعدة البيانات

الجداول الأساسية:

1. users
2. otp_verifications
3. academic_levels
4. groups
5. ban_records

لا يتضمن التصميم جدول Sessions لأن Laravel يستخدم Redis Session Driver.

ولا يتضمن جدول Audit Log لأن Audit Log موديول مستقل.

⸻

## 3. تعريفات الجداول

### 3.1 users

العمود	نوع البيانات	القيود
id	BIGINT UNSIGNED	PK, AUTO_INCREMENT
name	VARCHAR(255)	NOT NULL
student_id	VARCHAR(11)	NOT NULL, UNIQUE
email	VARCHAR(255)	NOT NULL, UNIQUE
phone_number	VARCHAR(11)	NOT NULL, UNIQUE
password	VARCHAR(255)	NOT NULL
auth_version	BIGINT UNSIGNED	NOT NULL, DEFAULT 1
role	ENUM(‘student’,‘admin’,‘owner’)	NOT NULL, DEFAULT ‘student’
academic_level_id	BIGINT UNSIGNED	FK, NULL
group_id	BIGINT UNSIGNED	FK, NULL
account_status	ENUM(‘active’,‘banned’)	NOT NULL, DEFAULT ‘active’
is_online	BOOLEAN	NOT NULL, DEFAULT FALSE
last_seen_at	DATETIME	NULL
created_at	DATETIME	NOT NULL
updated_at	DATETIME	NOT NULL

القيود والقواعد

* Student ID فريد بين الحسابات، ويتكون من أرقام فقط، وبحد أقصى 11 رقمًا.
* Email إلزامي وفريد.
* Phone Number إلزامي وفريد عالميًا.
* Phone Number يقبل أرقام المحمول المصرية المحلية المكونة من 11 رقمًا فقط، مع التحقق من الصيغة والبادئة.
* Password يخزن باستخدام Password Hashing.
* الحسابات الجديدة تحصل على Student role تلقائيًا.
* Owner واحد فقط، ويُنشأ أثناء Initial Setup.
* Academic Level وGroup قابلان لـ NULL للحسابات التي لا تحتاج بيانات الطالب.
* Account Status مستقل عن Online Status.

الفهارس (Indexes)

* PRIMARY KEY (id)
* UNIQUE (student_id)
* UNIQUE (email)
* UNIQUE (phone_number)
* INDEX (academic_level_id)
* INDEX (group_id)
* INDEX (account_status)
* INDEX (is_online)
* INDEX (created_at)

البحث

حقل البحث الإداري الواحد يبحث باستخدام Contains في:

* name
* student_id
* phone_number

Email غير داخل البحث.

الفلاتر:

* المستوى الأكاديمي (`Academic Level`)
* المجموعة (`Group`)
* حالة الحساب (`Account Status`)
* حالة الاتصال (`Online Status`)

الترتيب: created_at DESC, id DESC.

حجم الصفحة: 20 سجلًا.

تُحفظ حالة البحث والفلاتر والصفحة في URL Parameters.

البحث باستخدام Contains مع Leading Wildcard لا يستفيد عادةً من B-tree Index بالطريقة المعتادة.

### 3.2 otp_verifications

العمود	نوع البيانات	القيود
id	BIGINT UNSIGNED	PK, AUTO_INCREMENT
user_id	BIGINT UNSIGNED	FK, NULL
email	VARCHAR(255)	NOT NULL
code_hash	VARCHAR(255)	NOT NULL
purpose	ENUM(‘email_verification’,‘password_recovery’,‘email_change’,‘phone_number_change’,‘login_verification’,‘sensitive_operation’)	NOT NULL
failed_attempts	TINYINT UNSIGNED	NOT NULL, DEFAULT 0
expires_at	DATETIME	NOT NULL
verified_at	DATETIME	NULL
created_at	DATETIME	NOT NULL
updated_at	DATETIME	NOT NULL

القواعد

* OTP يتكون من 6 أرقام.
* مدة الصلاحية 5 دقائق.
* إعادة الإرسال بعد 60 ثانية.
* الحد الأقصى 5 محاولات خاطئة لكل OTP.
* الحد الأقصى 5 عمليات إرسال لكل حساب ولكل Purpose خلال ساعة.
* إرسال OTP جديد لنفس العملية يبطل OTP السابق.
* لا يسمح بإعادة استخدام OTP بعد نجاح التحقق.
* يتم حذف سجلات OTP بعد 24 ساعة.
* user_id يسمح بـ NULL لدعم التسجيل الأولي قبل إنشاء الحساب.
* code_hash يحتفظ بالـ Hash وليس OTP الأصلي.

الفهارس (Indexes)

* PRIMARY KEY (id)
* INDEX (email, purpose)
* INDEX (expires_at)
* INDEX (user_id)

المفتاح الأجنبي (Foreign Key)

user_id يشير إلى users.id

* ON DELETE CASCADE
* ON UPDATE RESTRICT

### 3.3 academic_levels

العمود	نوع البيانات	القيود
id	BIGINT UNSIGNED	PK, AUTO_INCREMENT
name	VARCHAR(255)	NOT NULL, UNIQUE
created_at	DATETIME	NOT NULL
updated_at	DATETIME	NOT NULL

الفهارس (Indexes)

* PRIMARY KEY (id)
* UNIQUE (name)

القواعد

* Admin وOwner يستطيعان إنشاء وتعديل وإدارة Academic Levels.
* تعديل الاسم مسموح حتى مع وجود حسابات مرتبطة.
* الحذف ممنوع طالما توجد حسابات مرتبطة.

### 3.4 groups

العمود	نوع البيانات	القيود
id	BIGINT UNSIGNED	PK, AUTO_INCREMENT
name	VARCHAR(255)	NOT NULL, UNIQUE
created_at	DATETIME	NOT NULL
updated_at	DATETIME	NOT NULL

الفهارس (Indexes)

* PRIMARY KEY (id)
* UNIQUE (name)

القواعد

* Admin وOwner يستطيعان إنشاء وتعديل وإدارة Groups.
* تعديل الاسم مسموح حتى مع وجود حسابات مرتبطة.
* الحذف ممنوع طالما توجد حسابات مرتبطة.
* Group مستقل عن Academic Level ولا يحتوي على academic_level_id.

### 3.5 ban_records

كل سجل يمثل دورة Ban وUnban واحدة.

العمود	نوع البيانات	القيود
id	BIGINT UNSIGNED	PK, AUTO_INCREMENT
user_id	BIGINT UNSIGNED	FK, NULL
student_name	VARCHAR(255)	NOT NULL
student_id	VARCHAR(11)	NOT NULL
banned_by	BIGINT UNSIGNED	FK, NULL
banned_by_name	VARCHAR(255)	NOT NULL
banned_by_student_id	VARCHAR(11)	NOT NULL
banned_at	DATETIME	NOT NULL
unbanned_by	BIGINT UNSIGNED	FK, NULL
unbanned_by_name	VARCHAR(255)	NULL
unbanned_by_student_id	VARCHAR(11)	NULL
unbanned_at	DATETIME	NULL
created_at	DATETIME	NOT NULL
updated_at	DATETIME	NOT NULL

اللقطات التاريخية (Historical Snapshots)

يحتفظ الجدول بنسخ تاريخية من:

* اسم الطالب (`Student Name`)
* الرقم الجامعي (`Student ID`)
* اسم المسؤول الذي نفّذ الحظر (`Banning Admin Name`)
* الرقم الجامعي للمسؤول الذي نفّذ الحظر (`Banning Admin Student ID`)
* اسم المسؤول الذي فكّ الحظر (`Unbanning Admin Name`)
* الرقم الجامعي للمسؤول الذي فكّ الحظر (`Unbanning Admin Student ID`)

لا يتم الاحتفاظ بنسخ من Email أو Phone Number داخل Ban History.

القواعد

* كل Ban/Unban cycle له سجل مستقل.
* لا يتم حذف السجلات التاريخية عند تنفيذ Ban أو Unban جديد.
* لا يتم حذف سجل الحظر عند حذف حساب الطالب.
* حذف حساب Admin لا يحذف السجل التاريخي أو بيانات المسؤول المحفوظة في Snapshots.
* Ban Reason غير موجود في التصميم المعتمد.
* البحث في Ban History يكون باستخدام Student Name وStudent ID.
* لا يسمح بحذف حساب محظور قبل فك الحظر.

الفهارس (Indexes)

* PRIMARY KEY (id)
* INDEX (user_id)
* INDEX (student_id)
* INDEX (student_name)
* INDEX (banned_by)
* INDEX (unbanned_by)

المفاتيح الأجنبية (Foreign Keys)

user_id يشير إلى users.id

* ON DELETE SET NULL
* ON UPDATE RESTRICT

banned_by يشير إلى users.id

* ON DELETE SET NULL
* ON UPDATE RESTRICT

unbanned_by يشير إلى users.id

* ON DELETE SET NULL
* ON UPDATE RESTRICT

⸻

## 4. العلاقات (Relationships)

الجدول الأب (Parent)	الجدول الابن (Child)	العلاقة
academic_levels	users	One-to-Many
groups	users	One-to-Many
users	otp_verifications	One-to-Many
users	ban_records	One-to-Many
users	ban_records.banned_by	One-to-Many
users	ban_records.unbanned_by	One-to-Many

## 5. السلامة المرجعية (Referential Integrity)

العلاقة	ON DELETE	ON UPDATE
users → academic_levels	RESTRICT	RESTRICT
users → groups	RESTRICT	RESTRICT
otp_verifications → users	CASCADE	RESTRICT
ban_records → users	SET NULL	RESTRICT
ban_records → banned_by	SET NULL	RESTRICT
ban_records → unbanned_by	SET NULL	RESTRICT

⸻

## 6. المصادقة وإدارة الجلسات (Authentication and Session Management)

* الاعتماد على `Laravel Redis Session Driver` لإدارة الجلسات.
* لا يوجد MySQL Sessions Table.
* Session Management Service داخل Identity & Access.
* جميع عمليات إبطال الجلسات تمر عبر هذه الخدمة.
* Logout يبطل كل جلسات المستخدم على جميع الأجهزة.
* Ban يبطل جميع الجلسات فورًا.
* تغيير Password لا يبطل الجلسات الأخرى تلقائيًا.
* Cookie وSession Expiration Policies تُحدد في إعدادات المعمارية.

## 7. حذف الحساب (Account Deletion)

استراتيجية الحذف (Deletion Strategy)

يتم تنفيذ عمليات تنظيف بيانات الحساب في Database Transaction واحدة.

1. Identity & Access يبدأ عملية الحذف.
2. يستدعي خدمات الموديولات المالكة للبيانات لتنظيف بيانات الحساب.
3. كل Module يحذف بياناته من جداول الموديول الخاص به.
4. عند نجاح جميع عمليات التنظيف، يحذف Identity & Access سجل الحساب.
5. عند فشل أي عملية، يتم Rollback لكل تغييرات قاعدة البيانات.

حذف الملفات الفعلية من File Storage يتم بعد نجاح Commit، لأن عمليات Storage لا تدخل ضمن Database Transaction.

قواعد الحذف (Deletion Rules)

* Hard Delete وليس Soft Delete.
* لا يسمح بحذف الحساب المحظور قبل فك الحظر.
* الطالب يحذف حسابه بعد التحقق من كلمة المرور الحالية.
* Admin وOwner يستطيعان حذف حسابات الطلاب.
* لا يتطلب الحذف الإداري تأكيد Student ID إضافيًا.
* لا يتم تسجيل Student-Initiated Deletion في Administrative Audit Log.
* الحذف الإداري يُسجل في Audit Log.

ملكية البيانات أثناء الحذف (Data Ownership During Deletion)

الموديول (Module)	البيانات المطلوب حذفها
User Schedule	اختيارات الجدول الدراسي والسجلات المرتبطة بها
Assignments	سجلات حالة تسليم التكليفات الخاصة بالطالب
Projects & Teams	العضويات، والدعوات، وطلبات الانضمام
Notifications	الإشعارات الشخصية، وحالات القراءة، واشتراكات الإشعارات الفورية (`Push Subscriptions`)
Courses	سجل عرض المحتوى التعليمي
Identity & Access	الحساب وبيانات الهوية المملوكة للموديول

Projects & Teams مسؤول عن تعيين قائد جديد عند حذف قائد فريق لديه أعضاء آخرون، ونقل الدعوات والطلبات إليه. إذا لم يتبق أعضاء، يحذف الفريق والبيانات المرتبطة به.

## 8. الحظر وفك الحظر (Ban and Unban)

* Admin وOwner يستطيعان Ban وUnban الطلاب.
* الحظر يستمر حتى إزالته يدويًا.
* لا يوجد انتهاء تلقائي للحظر.
* Ban يغير account_status إلى banned.
* Unban يعيد account_status إلى active.
* Ban يلغي جميع الجلسات فورًا.
* كل دورة Ban/Unban تحفظ في ban_records.
* لا يسمح بحذف الحساب المحظور قبل Unban.
* Ban History تحتفظ بالـ Snapshots حتى بعد حذف الحساب لاحقًا.

## 9. حالة الاتصال المباشر (Online Presence)

* is_online يمثل حالة الاتصال الحالية.
* last_seen_at يمثل آخر وقت نشاط أو اتصال مسجل.
* Online وOffline وAway حالات مشتقة حسب قواعد الـ PRD.
* Away تبدأ بعد مرور 7 أيام أو أكثر من آخر زيارة.
* Online Status مرئي فقط لـ Admin وOwner.
* تحديد الاتصال والانقطاع وتحديث Last Seen يتم عبر آلية Presence المعتمدة في المعمارية.

## 10. التكامل مع سجل التدقيق الإداري (Administrative Audit Log Integration)

لا ينشئ Identity & Access جدول Audit Log.

يرسل الموديول الأحداث المطلوبة إلى Audit Log، ومنها:

* إنشاء حساب طالب (`Student Account Creation`)
* تحديث الملف الشخصي للطالب (`Student Profile Updates`)
* حذف حساب طالب (`Student Account Deletion`)
* الحظر (`Ban`)
* فك الحظر (`Unban`)
* ترقية الدور (`Role Promotion`)
* تخفيض الدور (`Role Demotion`)

Audit Log يحتفظ بهوية المسؤول واسم المسؤول وStudent ID كما كانت وقت العملية.

## 11. معايير قاعدة البيانات (Database Standards)

يلتزم الموديول بمعايير قاعدة البيانات الموحدة لمنصة SIM:

* MySQL.
* InnoDB.
* BIGINT UNSIGNED لجميع Primary Keys.
* snake_case لأسماء الجداول والأعمدة.
* utf8mb4 وutf8mb4_unicode_ci.
* DATETIME لتخزين الوقت بصيغة UTC.
* NOT NULL افتراضيًا، وNULL عند وجود غياب اختياري حقيقي.
* ENUM للقيم الثابتة المحددة.
* Laravel Migrations لكل تغييرات Schema.
* Database Transactions للعمليات المترابطة.
* ON UPDATE RESTRICT لجميع Foreign Keys.
* عدم تكرار Indexes.
* Laravel Validation بجانب Database Constraints.
* Redis لإدارة Sessions.

## 12. تحديثات المواءمة مع وثيقة المتطلبات (PRD Alignment Updates)

توجد اختلافات بين بعض نصوص أحدث نسخة PRD والقرارات المعمارية اللاحقة التي يجب عكسها في نسخة PRD النهائية:

1. منع حذف الحساب المحظور قبل فك الحظر.
2. حذف Ban Reason من المتطلبات والتصميم.
3. إضافة البحث في Ban History باستخدام Student Name وStudent ID.
4. توحيد قواعد الحذف الإداري مع قرار منع حذف الحساب المحظور.

حالة التصميم النهائية: أُعيد بناؤه استنادًا إلى قرارات قاعدة البيانات المعتمدة سابقًا. يجب عكس تحديثات المواءمة مع `PRD` المذكورة أعلاه في النسخة النهائية من `PRD`.

## التعديلات الأمنية المعتمدة (2026-11-28)

- يتم تسجيل الدخول باستخدام `student_id` (من 1 إلى 11 رقمًا، كنص مع الحفاظ على الأصفار البادئة) وكلمة المرور. يحصل الطالب (`Student`) على جلسة كاملة بعد نجاح المصادقة، بينما يجب على المسؤول (`Admin`) والمالك (`Owner`) إكمال التحقق عبر `OTP` المُرسل إلى البريد الإلكتروني المسجّل أولًا. وتبقى قواعد التحقق من البريد الإلكتروني عند التسجيل الذاتي وإعفاء إنشاء حسابات الطلاب يدويًا دون تغيير. ويُعد `OTP` عبر البريد الإلكتروني تحققًا بخطوتين (`Two-Step Verification`) وليس مصادقة متعددة العوامل مقاومة للتصيّد (`Phishing-Resistant MFA`).
- مهلة الخمول (`Idle Timeout`) هي 7 أيام، والمدة القصوى المطلقة للجلسة (`Absolute Lifetime`) هي 30 يومًا لجميع الأدوار، دون خيار "تذكرني" (`Remember-Me`). ولا يمدّد مهلة الخمول إلا نشاط المستخدم المصادَق عليه المؤهّل؛ ويُمنع أن تمدّدها عمليات الاستطلاع في الخلفية (`Background Polling`) أو الإشعارات الفورية (`Push`) أو نبضات الحفاظ على الاتصال (`WebSocket Heartbeats`). ويُفرض كلا الحدين على جانب الخادم (`Server-Side`). وتزيد الجلسات طويلة الأمد للحسابات ذات الصلاحيات العالية من خطر الاستيلاء المتبقي على الحساب.
- تؤدي عمليات تسجيل الخروج الشامل (`Global Logout`)، وإعادة تعيين أو تغيير كلمة المرور، والحظر (`Ban`)، وتغيير الدور (`Role Transition`) إلى زيادة قيمة `users.auth_version` بصورة ذرية (Atomically) مع التعديل المرجعي للحساب، ثم حذف جلسات `Redis` المفهرسة وإبطال محاولات المصادقة والإثباتات المعلّقة، مع إعادة محاولة التنظيف عند الفشل. يجب مقارنة رقم إصدار الجلسة (`Session Version`) بالإصدار المرجعي الحالي للمستخدم عند كل طلب محمي وكل عملية تعديل حساسة، مع تطبيق مبدأ الإغلاق الآمن عند الفشل (`Fail-Closed`) عند حدوث أخطاء في مخزن الجلسات. لا يؤدي فك الحظر (`Unban`) أبدًا إلى إحياء الجلسات السابقة. وترفض عملية حذف الحساب الهويات غير الموجودة. ولا توجد حاجة لاستعلام إضافي إذا كان المستخدم الحالي قد جُلب بالفعل. يجب قطع اتصالات `WebSockets` الملغاة وإعادة التحقق من تفويض الاشتراكات؛ ولا يمكن سحب الاستجابات التي تكون قيد الإرسال بأثر رجعي.
- يجب على المالك (`Owner`) التحقق عبر `OTP` المُرسل إلى بريده الإلكتروني المسجّل قبل إنهاء أو إعادة ضبط الفصل الدراسي، أو الترقية (`Promotion`)، أو التخفيض (`Demotion`). ويبقى حذف الطالب لحسابه بنفسه معتمدًا على التحقق بكلمة المرور الحالية. ويتطلب تغيير البريد الإلكتروني الذاتي التحقق عبر `OTP` لكل من العنوانين القديم والجديد قبل تنفيذ `Commit`؛ وتبقى صلاحيات الأدوار القائمة دون تغيير فيما عدا ذلك. ولا يُستفاد من ذلك أي توسيع لصلاحيات المسؤول (`Admin`) أو المالك (`Owner`) في تعديل الملف الشخصي، ويجب تأكيد النطاق الدقيق مقابل وثيقة المتطلبات (`PRD`). ويظل التعديل الإداري لبريد الطالب الإلكتروني دون `OTP` سير عمل قديمًا مستقلًا وخطر استيلاء على الحساب يتطلب مراجعة صريحة، ويجب عدم تعطيله بصمت.
- العقد الهندسي: إعادة استخدام مسارات `OTP` الموحدة، مع إضافة الغرضين `login_verification` و`sensitive_operation`؛ بحيث يربط الأخير الإثبات بالإجراء والهدف المحددين بدقة. ويستخدم تغيير البريد الإلكتروني الغرض القائم `email_change` مع مرحلة على جانب الخادم تبدأ بـ `old` ثم `new` وبحصة إصدار مشتركة، بحيث يكون العنوان الجديد هو الهدف المتحقق منه وليس مستلمًا عشوائيًا. يجب أن تربط جميع حالات الإثبات والتحدي (`Proof/Challenge States`) الفاعل، والغرض، والهدف، و`auth_version`، وسياق المتصفح البادئ للعملية؛ مع إثبات صالح لمدة 5 دقائق للاستخدام مرة واحدة، وتحدي تسجيل دخول صالح لمدة 5 دقائق، واستهلاك ذري (`Atomic Consume`) ومبدأ الإغلاق الآمن عند الفشل (`Fail-Closed`). ولا يُنشأ أي جدول `SQL` إضافي لـ `OTP`. ولا تعيد عملية إعادة الإرسال (`Resend`) تشغيل مهلة التحقق من كلمة المرور إلى ما لا نهاية؛ إذ يجب طلب تسجيل دخول جديد بكلمة المرور عند انتهاء مهلة تسجيل الدخول المعلّق، مع إعادة التحقق من الدور وحالة الحظر وحقبة الجلسة (`Session Epoch`) قبل إصدار الجلسة الكاملة. ويُمنع إصدار أي جلسة ذات صلاحيات عالية قبل نجاح التحقق بـ `OTP`.
- سياسة كلمة المرور: يجب أن تتكون كلمة المرور من 8 إلى 128 محرفًا من محارف `Unicode`، مع اشتراط وجود حرف كبير، وحرف صغير، ورقم، وعلامة ترقيم أو رمز غير مسافة بيضاء؛ ويجب رفض جميع المسافات البيضاء وكلمات المرور الشائعة أو المسرّبة؛ ويُقتصر التخزين على التجزئة المملّحة بخوارزمية `Argon2id` فقط، ويُمنع تخزين كلمة المرور كنص صريح أو بصيغة قابلة للعكس.
- تستخدم استعادة كلمة المرور البريد الإلكتروني المسجّل وتدفق الإثبات القائم، مع إبطال الجلسات على جميع الأجهزة بعد النجاح، ودون تسجيل دخول تلقائي. ولا تُعد الاستعادة عبر البريد الإلكتروني وحده و`OTP` عبر البريد الإلكتروني عاملَين مستقلَين مقاومَين للتصيّد؛ ويبقى اعتماد تطبيق مصادقة أقوى توصية مستقبلية وليس متطلبًا معتمدًا. ولا يُضاف أي مسار تجاوز جديد لاستعادة حساب المالك (`Owner`).

لا يُفهرس العمود `auth_version` بشكل منفصل. يجب استخدام الزيادة الذرية (`Atomic Increments`) ضمن معاملة الحساب. وتُخزَّن بيانات مرحلة/إجراء `OTP` والبيانات الوصفية للإثبات كحالة قصيرة الأمد في `Redis` دون إضافة جدول جديد.

## المواءمة مع تخطيط التنفيذ — 2026-12-02

لا يجوز للمسؤول (`Admin`) أو المالك (`Owner`) تعديل عنوان البريد الإلكتروني للطالب مباشرةً. يتحقق الطالب من عنوانَي البريد الإلكتروني القديم والجديد عبر `OTP`، مع إبطال جميع الجلسات بعد نجاح `Commit`. وتظل الاستعادة دون البريد الإلكتروني القديم، وكذلك حقول الملف الشخصي الذاتي ذات الصلاحيات العالية أو الحقول الإدارية غير المحددة، مرفوضة لحين التوضيح (`D06`–`D07`). وينطبق التحقق التصعيدي للمالك (`Step-Up Verification` — أي إعادة التحقق الإضافية قبل العمليات الحساسة) على بدء الفصل الدراسي وإنهائه/إعادة ضبطه باستخدام مسارات `OTP` القائمة في موديول الهوية (`Identity`). يجب إعادة التحقق من الإجراء والحساب وحقبة الجلسة (`Session Epoch`) قبل تنفيذ التعديل. انظر [القرارات المفتوحة](../00-governance/OPEN_DECISIONS.md) بخصوص ربط عملية بدء الفصل الدراسي.
