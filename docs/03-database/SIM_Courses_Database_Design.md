# منصة SIM — تصميم قاعدة بيانات المقررات الدراسية (`Courses`)

الحالة: المراجعة 0.2 — تعديل دورة حياة الذكاء الاصطناعي للمراجعة

## تعريفات الجداول

جميع المعرّفات من نوع `BIGINT UNSIGNED`؛ والمعرّفات الأساسية `AUTO_INCREMENT`. الطوابع الزمنية من نوع `DATETIME` بتوقيت `UTC` وبقيد `NOT NULL` ما لم يُذكر خلاف ذلك. جميع المفاتيح الأجنبية بقيد `ON UPDATE RESTRICT`.

| الجدول | الأعمدة | القيود والفهارس |
|---|---|---|
| courses | id, name VARCHAR(255), course_code VARCHAR(50), credit_hours TINYINT UNSIGNED, course_type ENUM('specialization','faculty','university'), created_at, updated_at | `PK id`; `UNIQUE course_code`; يُسمح بساعات معتمدة تساوي صفرًا |
| lectures | id, course_id, number SMALLINT UNSIGNED, topic VARCHAR(255), created_at, updated_at | `UNIQUE(course_id, number)`; `CHECK number > 0`; المفتاح الأجنبي للمقرر `DELETE RESTRICT` |
| sections | id, course_id, number SMALLINT UNSIGNED, topic VARCHAR(255), created_at, updated_at | `UNIQUE(course_id, number)`; `CHECK number > 0`; المفتاح الأجنبي للمقرر `DELETE RESTRICT` |
| educational_files | id, lecture_id NULL, section_id NULL, file_path VARCHAR(1024), file_size BIGINT UNSIGNED, version BIGINT UNSIGNED DEFAULT 1, created_at, updated_at | `UNIQUE` لكل مفتاح أجنبي أب؛ قيد `XOR` للأب (محاضرة أو سكشن فقط لا كلاهما)؛ `CHECK file_size > 0`; المفتاح الأجنبي للأب `DELETE CASCADE` |
| ai_summaries | id, lecture_id NULL, section_id NULL, file_path VARCHAR(1024) NULL, حقول دورة الحياة أدناه, created_at, updated_at | `UNIQUE` لكل مفتاح أجنبي أب؛ قيد `XOR` للأب؛ المفتاح الأجنبي للأب `DELETE CASCADE` |
| content_views | id, lecture_id NULL, section_id NULL, user_id, created_at | قيد `XOR` للأب؛ حذف المحتوى `DELETE CASCADE`؛ حذف المستخدم `DELETE RESTRICT`؛ `INDEX(lecture_id,user_id,created_at)`, `INDEX(section_id,user_id,created_at)`, `INDEX(user_id)` |

جميع الأعمدة غير المحدد فيها خلاف ذلك تكون `NOT NULL`. العمود `course_type` إلزامي دون قيمة افتراضية؛ وأي صفوف موجودة مسبقًا — إن وُجدت — تتطلب تصنيفًا صريحًا قبل فرض `NOT NULL`. فلتر «الكل» (`All`) في واجهة المستخدم ليس قيمة مُخزّنة في قاعدة البيانات. لكل جدول مفتاح أساسي `PK(id)`. وتشير معرّفات المحاضرات والسكاشن الأب إلى جداولها المقابلة؛ ويشير `user_id` إلى `users.id`.

## العلاقات

المقررات (`courses`) بعلاقة `1:M` مع المحاضرات (`lectures`) والسكاشن (`sections`). لكل محاضرة أو سكشن علاقة `1:0..1` مع ملف تعليمي (`educational_files`) وملخص ذكاء اصطناعي (`ai_summaries`)، وعلاقة `1:M` مع مشاهدات المحتوى (`content_views`). وللمستخدمين (`users`) علاقة `1:M` مع مشاهدات المحتوى (`content_views`).

## المحتوى والتحليلات

تُخزّن ملفات PDF النهائية وملخصات Gemini بصيغة JSON في مخزن الملفات (`File Storage`)، بينما تخزّن قاعدة البيانات المسارات والبيانات الوصفية (`Metadata`). يُولَّد الملخص عند رفع الملف ويُعاد توليده عند الاستبدال. تُسجَّل تقارير العرض الناجح كأحداث مشاهدة غير قابلة للتعديل (`Immutable View Events`). يتم منع تكرار أحداث مشاهدة الطالب خلال 30 دقيقة لكل طالب ولكل محتوى، مع الحفاظ على احتساب مشاهدات المسؤول (`Admin`) والمالك (`Owner`) المعتمدة. ولا تُحتسب محاولات التحميل الفاشلة أو التنزيلات المباشرة. لا يوجد عمود `updated_at` في جدول المشاهدات. إجمالي المشاهدات هو `COUNT(*)`، والمشاهدون الفريدون `COUNT(DISTINCT user_id)`، والمشاهدات لكل مستخدم مجمّعة حسب `user_id`، وآخر وقت مشاهدة `MAX(created_at)`. كما يمنع حساب المشاهدين الفريدين على مستوى المقرر التكرار عبر المحاضرات والسكاشن معًا.

## الحذف

يُمنع حذف المقررات الدراسية أو تعطيلها. يؤدي الحذف النهائي (`Hard Deletion`) للمحاضرة أو السكشن إلى الحذف المتتابع (`CASCADE`) للبيانات الوصفية والملخصات والمشاهدات. ويؤدي الحذف المستقل للملف إلى إزالة البيانات الوصفية للملخص والبيانات الوصفية للملف في معاملة واحدة (`Transaction`)، على أن تُنظّف الملفات الفعلية بعد اعتماد المعاملة (`After Commit`). يتولى التطبيق تنظيف التخزين الفعلي بعد اعتماد المعاملة. وتستدعي وحدة الهوية والوصول (`Identity & Access`) وحدة `Courses` لإزالة مشاهدات المستخدم ضمن معاملة حذف الحساب المنسّقة قبل حذف المستخدم. وتحتفظ إعادة ضبط الفصل الدراسي (`Term Reset`) بتعريفات المقررات وتزيل محتوى الفصل وتحليلاته.

## التكامل

تمتلك وحدة جدول المستخدم (`User Schedule`) التسجيلات (`Enrollments`)، وتصل وحدة `Courses` إلى الاختيارات عبر واجهات الخدمات (`Service Interfaces`). وتمتلك وحدة سجل التدقيق (`Audit Log`) السجلات الإدارية بينما تُطلق وحدة `Courses` الأحداث. وتمتلك وحدة تخزين الملفات (`File Storage`) العمليات الفعلية على الملفات. أما خيارات الجدول الأسبوعي والتغييرات لمرة واحدة فتمتلكها وحدة `Courses` لكنها موثّقة بشكل منفصل في تصميم وحدة بناء الجدول (`Schedule Builder`).

## ميزة مستقبلية

يستخدم ملخص الذكاء الاصطناعي المشترك المعتمد جدول `ai_summaries`. ولا يُصرّح بإنشاء جدول منفصل لملخصات الطلاب.

## المعايير

MySQL InnoDB، `utf8mb4_unicode_ci`، `snake_case`، Laravel Migrations، طوابع زمنية بتوقيت `UTC`، المعاملات (`Transactions`)، `NOT NULL` افتراضيًا، عدم وجود فهارس مكررة، و`ON UPDATE RESTRICT`.


## أعمدة دورة حياة الذكاء الاصطناعي (`ai_summaries`)

| العمود | النوع / قابلية القيمة الفارغة |
|---|---|
| status | ENUM('pending','processing','ready','deferred','failed') NOT NULL DEFAULT 'pending' |
| source_file_id | BIGINT UNSIGNED NOT NULL (لقطة هوية `Identity Snapshot`، دون `FK`؛ يُتحقّق من الأب والهوية داخل المعاملة) |
| source_version | BIGINT UNSIGNED NOT NULL |
| generation_token | CHAR(36) NOT NULL (معرّف `UUID` جديد لكل حجز معالجة؛ يُبطَل عند السحب أو الاسترداد) |
| model_name | VARCHAR(128) NOT NULL |
| schema_version | VARCHAR(32) NOT NULL |
| prompt_version | VARCHAR(32) NOT NULL |
| attempt_count | TINYINT UNSIGNED NOT NULL DEFAULT 0 |
| next_attempt_at | DATETIME NULL |
| processing_started_at | DATETIME NULL |
| generated_at | DATETIME NULL |
| last_error_code | VARCHAR(64) NULL |
| last_manual_retry_at | DATETIME NULL |

القيود والفهارس: `CHECK version > 0` و`source_version > 0`؛ و`CHECK attempt_count <= 3`؛ و`CHECK` بحيث تكون الحالة `'ready'` إذا وفقط إذا كان كلٌّ من `file_path` و`generated_at` غير فارغ (`IS NOT NULL`) مع مسح كليهما عند الإبطال؛ و`CHECK` بحيث تستلزم الحالة `'deferred'` أن يكون `next_attempt_at` غير فارغ؛ وتتطلب الحالة `'processing'` وجود قيمة في `processing_started_at`. الفهارس: `INDEX(status,next_attempt_at)` و`INDEX(status,processing_started_at)`. يُحتفظ بقيد `XOR` للأب ومفاتيح التفرد للأب القائمة. لا تُعدّ هوية المصدر مفتاحًا أجنبيًا إضافيًا؛ بل يُتحقّق من معرّف المصدر وإصداره والأب والفصل الدراسي ورمز التوليد (`generation_token`) ضمن بروتوكول القفل نفسه لعمليات الحجز والنشر. يبدأ الرفع الجديد بالإصدار 1 وبمعرّف `AUTO_INCREMENT` جديد. لا توجد جداول أو علاقات جديدة. تُغيّر إعادة المحاولة اليدوية رمز التوليد، وتُصفّر `attempt_count`، وتُحدّث `last_manual_retry_at` بشكل ذرّي (`Atomically`)، مع مقارنة اليوم المحلي بتوقيت المحيط الهادئ (`Pacific Local Day`) تحت قفل الصف (`Row Lock`). تُحجز المحاولة قبل الإرسال الخارجي، ويُمنع استردادها عند الفشل الغامض. وتُدار حجوزات الحصة (`Quota Reservations`) كحالة Redis ذرّية مع استرداد آمن بالرفض (`Fail-Closed Recovery`؛ أي إيقاف العملية بدلًا من التجاوز عند تعذّر التحقق). يُحفظ صف `'pending'` مع البيانات الوصفية لملف PDF، مع مطابقة وتسوية المهام المفقودة (`Reconcile Lost Jobs`). وبالنسبة للملخصات الموجودة مسبقًا، يُمنع اختلاق بيانات المصدر (`Provenance`): يجب ترحيلها إما بسحب وإعادة إنشاء الملخصات المؤهلة، أو بالتحقق من البيانات الوصفية الموثوقة وتعبئتها بأثر رجعي صراحةً قبل فرض القيود. لم يتم تنفيذ أي ترحيلات (`Migrations`) بعد.

## مواءمة تخطيط التنفيذ — 2026-12-02

يزيل القرار `D03` المتطلبات السابقة للمقررات (`Course Prerequisites`) بالكامل. يسمح القرار `D11` باستثناء نشط واحد فقط لكل خيار أصلي/تاريخ ويتطلب الإلغاء (`Revocation`) قبل الاستبدال. تُرسل التعارضات المؤقتة إشعارًا دون تغيير اختيارات الطالب أو اكتمال جدوله. يسجّل القرار `D13` العرض الناجح لملف PDF المُبلَّغ عنه من الواجهة الأمامية (`Frontend`) ويمنع تكرار أحداث الطالب/المحتوى خلال 30 دقيقة. لا ينشر القرار `D15` الملف إلا بعد نجاح التحقق والتحويل والضغط والتخزين، ولا يوقف تعليق أو فشل الذكاء الاصطناعي تسليم ملف PDF. يجب تطبيق القرارين `D05` و`D22` على إجراءات الملخص اليدوية، والتحقق من القرارات `D17`/`D18`/`D20` قبل التفعيل.
