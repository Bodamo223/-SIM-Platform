# منصة SIM – تصميم قاعدة بيانات منشئ الجدول الدراسي (Schedule Builder)

**الحالة:** تصميم تمت مراجعته – القرارات المعتمدة مجمّعة  
**المعمارية:** Modular Monolith (معمارية أحادية مقسّمة إلى موديولات)  
**الواجهة الخلفية (Backend):** Laravel  
**قاعدة البيانات:** MySQL / InnoDB

## 1. النطاق والملكية

يمتلك موديول `UserSchedule` جداول الطلاب الدراسية، واختياراتهم، وسجلاتهم التاريخية. ويمتلك موديول `Courses` الخيارات الأسبوعية للمقررات والتعديلات الاستثنائية لمرة واحدة (`One-Time Changes`). بينما يمتلك موديول `SemesterManagement` الفصول الدراسية (الأترام) وينسّق دورة حياتها.

تتواصل الموديولات عبر واجهات الخدمات (`Service Interfaces`) وأحداث النطاق (`Domain Events`) بدلًا من الوصول المباشر إلى الجداول الداخلية لموديول آخر. وتقع الجداول السبعة جميعها في قاعدة البيانات نفسها.

## 2. معايير قاعدة البيانات

- جميع المفاتيح الأساسية (`Primary Keys`) من النوع `BIGINT UNSIGNED AUTO_INCREMENT`.
- تستخدم المفاتيح الأجنبية (`Foreign Keys`) النوع `BIGINT UNSIGNED` والقيد `ON UPDATE RESTRICT`.
- تُسمّى الجداول بصيغة الجمع `snake_case` والأعمدة بصيغة `snake_case`.
- مجموعة المحارف (Character Set): `utf8mb4`؛ ومقارنة النصوص (Collation): `utf8mb4_unicode_ci`.
- تُخزَّن قيم `DATETIME` بتوقيت `UTC` وتُعرض بتوقيت `Africa/Cairo`. وتمثل قيم `TIME` الأسبوعية أوقات الجدول الأكاديمي المحلية، بينما تمثل تواريخ الحدوث (`Occurrence Dates`) التواريخ التقويمية المحلية.
- تُستخدم Laravel Migrations والتحقق (Validation) والمعاملات (`Database Transactions`). ويجب استخدام `NOT NULL` ما لم يكن غياب القيمة ذا معنى حقيقي.
- يجب التأكد من وجود الفهارس الداعمة للمفاتيح الأجنبية دون تكرار فهارس تغطي بالفعل نفس الأعمدة البادئة (Leading Columns).

## 3. تعريفات الجداول

### 3.1 `semesters`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| number | TINYINT UNSIGNED | NOT NULL |
| started_at | DATETIME | NOT NULL |
| ended_at | DATETIME | NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

**القيود والفهارس**

- `PRIMARY KEY (id)`
- `CHECK (number IN (1, 2))`
- `CHECK (ended_at IS NULL OR ended_at > started_at)`

**القواعد**

- فصلان دراسيان فقط؛ ولا يوجد فصل صيفي.
- يبدأ المالك (`Owner`) الفصول الدراسية وينهيها يدويًا؛ فالتواريخ غير محددة مسبقًا.
- تشير الحالة `ended_at IS NULL` إلى الفصل الدراسي النشط.
- يجب أن يفرض Laravel وجود فصل دراسي نشط واحد على الأكثر باستخدام معالجة معاملات آمنة ضد التزامن؛ ولا تزال آلية القفل (`Locking`) الدقيقة غير محسومة بعد.
- لا تحتوي الجداول التشغيلية على `semester_id` لأنه لا يتم الاحتفاظ إلا بالبيانات التشغيلية للفصل الدراسي الحالي.

### 3.2 `course_schedule_options`

**المالك:** `Courses`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| course_id | BIGINT UNSIGNED | FK, NOT NULL |
| type | ENUM('lecture','section') | NOT NULL |
| day | ENUM('saturday','sunday','monday','tuesday','wednesday','thursday') | NOT NULL |
| start_time | TIME | NOT NULL |
| end_time | TIME | NOT NULL |
| location | VARCHAR(255) | NOT NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

**القيود والفهارس**

- `PRIMARY KEY (id)`
- `FK (course_id) REFERENCES courses(id) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `CHECK (start_time < end_time)`
- فهرس داعم على `course_id`.

**القواعد**

- يمكن أن يكون للمقرر الدراسي عدة خيارات للمحاضرات (`lecture`) والسكاشن (`section`).
- يُستبعد يوم الجمعة من الخيارات الأسبوعية المنتظمة.
- لا يوجد حد أقصى للسعة للخيارات.
- هذه الخيارات مستقلة عن المحاضرات والسكاشن التعليمية؛ إذ تُشارك الملفات التعليمية عبر جميع خيارات المقرر الدراسي.

### 3.3 `student_schedules`

**المالك:** `User Schedule`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| user_id | BIGINT UNSIGNED | FK, NOT NULL, UNIQUE |
| status | ENUM('complete','incomplete') | NOT NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

**القيود والفهارس**

- `PRIMARY KEY (id)`
- `UNIQUE (user_id)`
- `INDEX (status)`
- `FK (user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE RESTRICT`

**القواعد**

- يمتلك كل طالب صفرًا أو جدولًا دراسيًا محفوظًا واحدًا.
- لا يُحفظ أي جدول مسوّدة (`Draft`) في قاعدة البيانات قبل نجاح التأكيد.
- يُحسب إجمالي الساعات المعتمدة (`Credit Hours`) من المقررات المختارة، ولا يُخزَّن في هذا الجدول.
- قد يؤدي الإبطال الإداري (Administrative Invalidation) إلى تغيير حالة جدول مؤكَّد سابقًا إلى `incomplete`.

### 3.4 `schedule_selections`

**المالك:** `User Schedule`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| schedule_id | BIGINT UNSIGNED | FK, NOT NULL |
| course_id | BIGINT UNSIGNED | FK, NOT NULL |
| lecture_option_id | BIGINT UNSIGNED | FK, NULL |
| section_option_id | BIGINT UNSIGNED | FK, NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

**القيود والفهارس**

- `PRIMARY KEY (id)`
- `UNIQUE (schedule_id, course_id)`
- `FK (schedule_id) REFERENCES student_schedules(id) ON DELETE CASCADE`
- `FK (course_id) REFERENCES courses(id) ON DELETE RESTRICT`
- `FK (lecture_option_id) REFERENCES course_schedule_options(id) ON DELETE SET NULL`
- `FK (section_option_id) REFERENCES course_schedule_options(id) ON DELETE SET NULL`
- تستخدم جميع المفاتيح الأجنبية القيد `ON UPDATE RESTRICT`.
- فهارس داعمة على `course_id` و`lecture_option_id` و`section_option_id`؛ بينما يغطي قيد التفرد المركّب `UNIQUE` العمود `schedule_id`.

**القواعد**

- صف اختيار واحد لكل مقرر دراسي في كل جدول دراسي.
- يتحقق Laravel من أن كلا الخيارين المختارين ينتميان إلى المقرر الدراسي المختار ولهما النوع الصحيح (`lecture` و`section`).
- يجب وجود كلا الخيارين لنجاح التأكيد.
- تتيح المراجع القابلة لـ `NULL` لخيارات المحاضرة والسكشن تنفيذ الإبطال الإداري دون إزالة المقرر الدراسي المختار.

### 3.5 `one_time_schedule_changes`

**المالك:** `Courses`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| schedule_option_id | BIGINT UNSIGNED | FK, NOT NULL |
| type | ENUM('cancelled','rescheduled','location_changed') | NOT NULL |
| original_date | DATE | NOT NULL |
| original_location | VARCHAR(255) | NOT NULL |
| new_date | DATE | NULL |
| new_start_time | TIME | NULL |
| new_end_time | TIME | NULL |
| new_location | VARCHAR(255) | NULL |
| revoked_at | DATETIME | NULL, DEFAULT NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

**القيود والفهارس**

- `PRIMARY KEY (id)`
- `INDEX (schedule_option_id, original_date)`
- `FK (schedule_option_id) REFERENCES course_schedule_options(id) ON DELETE CASCADE ON UPDATE RESTRICT`
- قيد `CHECK` خاص بكل نوع، كما هو موضح أدناه.

```sql
CHECK (
    (type = 'cancelled' AND new_date IS NULL
     AND new_start_time IS NULL AND new_end_time IS NULL
     AND new_location IS NULL)
 OR (type = 'rescheduled' AND new_date IS NOT NULL
     AND new_start_time IS NOT NULL AND new_end_time IS NOT NULL
     AND new_location IS NULL)
 OR (type = 'location_changed' AND new_date IS NULL
     AND new_start_time IS NULL AND new_end_time IS NULL
     AND new_location IS NOT NULL)
)
CHECK (new_start_time IS NULL OR new_end_time IS NULL
       OR new_start_time < new_end_time)
```

**القواعد**

- يؤثر الاستثناء في موعد محدد واحد فقط (`Occurrence`)، وليس في الخيار الأسبوعي المتكرر.
- يحتفظ `original_location` بالمكان الأصلي وقت إنشاء الاستثناء.
- تعني `revoked_at IS NULL` أن الاستثناء نشط، بينما تسجّل القيمة غير الفارغة وقت إلغاء الاستثناء (`Revocation`).
- يؤدي إلغاء الاستثناء إلى استعادة الموعد المنتظم، وإرسال إشعار، والاحتفاظ بسجل الاستثناء طالما ظل الخيار الأب قائمًا.
- يختلف إلغاء الموعد (`type = 'cancelled'`) عن التراجع عن الاستثناء (`Revoking an Exception`).
- تؤدي تعارضات إعادة الجدولة إلى إرسال إشعارات فقط، ولا تغيّر اختيارات الطلاب تلقائيًا.
- تنتمي معلومات الفاعل الإداري إلى سجل التدقيق (`Audit Log`)، ولا يوجد عمود `created_by` هنا.
- يرى الطلاب الاستثناءات الحالية والقادمة ذات الصلة؛ بينما تظل السجلات التاريخية داخلية حتى إعادة ضبط الفصل الدراسي، مع خضوعها لحذف الخيار الأب.

### 3.6 `schedule_confirmation_history`

**المالك:** `User Schedule`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| schedule_id | BIGINT UNSIGNED | FK, NOT NULL |
| confirmed_at | DATETIME | NOT NULL |

- `PRIMARY KEY (id)`
- `INDEX (schedule_id, confirmed_at)`
- `FK (schedule_id) REFERENCES student_schedules(id) ON DELETE CASCADE ON UPDATE RESTRICT`
- يُسجَّل كل تأكيد أولي ناجح وكل إعادة تأكيد ناجحة.
- سجل تاريخي غير قابل للتعديل (`Immutable`) يقتصر على الطوابع الزمنية فقط؛ دون لقطة للجدول (`Schedule Snapshot`) أو `updated_at`.

### 3.7 `schedule_modification_history`

**المالك:** `User Schedule`

| العمود | نوع البيانات | القيود |
|---|---|---|
| id | BIGINT UNSIGNED | PK, AUTO_INCREMENT |
| schedule_id | BIGINT UNSIGNED | FK, NOT NULL |
| action | ENUM('course_added','course_removed','lecture_changed','section_changed','option_invalidated') | NOT NULL |
| source | ENUM('student','admin') | NOT NULL |
| changes | JSON | NOT NULL |
| created_at | DATETIME | NOT NULL |

- `PRIMARY KEY (id)`
- `INDEX (schedule_id, created_at)`
- `FK (schedule_id) REFERENCES student_schedules(id) ON DELETE CASCADE ON UPDATE RESTRICT`
- يخزّن `changes` تفاصيل ما قبل التعديل وما بعده.
- تشمل القيمة `source = admin` عمليات المالك (`Owner`) أيضًا.
- تُسجَّل التعديلات المحفوظة فعليًا، بما في ذلك الإبطال الإداري للخيارات؛ ولا يجوز تسجيل التعديلات غير المؤكَّدة كتغييرات معتمدة.
- غير قابل للتعديل (`Immutable`)؛ ولا يوجد عمود `updated_at`.

## 4. العلاقات ومخطط العلاقات (ERD)

```mermaid
erDiagram
    users ||--o| student_schedules : owns
    courses ||--o{ course_schedule_options : offers
    student_schedules ||--o{ schedule_selections : contains
    courses ||--o{ schedule_selections : selected
    course_schedule_options o|--o{ schedule_selections : lecture_option
    course_schedule_options o|--o{ schedule_selections : section_option
    course_schedule_options ||--o{ one_time_schedule_changes : has
    student_schedules ||--o{ schedule_confirmation_history : records
    student_schedules ||--o{ schedule_modification_history : records
    semesters {
        bigint id PK
        tinyint number
        datetime started_at
        datetime ended_at
    }
```

لا يمتلك جدول `semesters` علاقة مفتاح أجنبي (`FK`) مباشرة مع الجداول التشغيلية. ويُعد جدولا `users` و`courses` جدولين قائمين في موديولات خارجية، وليسا جدولين إضافيين ينشئهما هذا التصميم.

## 5. قواعد العمل والحفظ

- يختار الطلاب يدويًا المقررات الدراسية التي سجّلوها في الكلية؛ فلا يوجد تكامل مع قاعدة بيانات الجامعة.
- يجوز للطلاب اختيار مقرراتهم المسجّلة عبر مختلف المستويات الأكاديمية، وقد أُزيلت المتطلبات السابقة للمقررات (`Course Prerequisites`) بالكامل (`D03`).
- الساعات المعتمدة أعداد صحيحة؛ ويُسمح بالمقررات ذات الصفر ساعة معتمدة.
- الحد الأدنى لمجموع الساعات المعتمدة المؤكَّدة هو 13، والحد الأقصى هو 21. لا يجوز لإضافة المقررات تجاوز 21 ساعة، كما يجب أن يحترم حذف المقررات قاعدة الحد الأدنى.
- يُلزم اختيار خيار محاضرة واحد وخيار سكشن واحد لكل مقرر دراسي مختار.
- يجب منع التداخل بين أي فترات أسبوعية مختارة للمحاضرات والسكاشن في اليوم نفسه. ولا تُعدّ الفترات المتجاورة متداخلة.
- يؤدي التأكيد الأول إلى حفظ الجدول والاختيارات في قاعدة البيانات. أما التعديلات اللاحقة فلا تُحفظ إلا بعد نجاح إعادة التأكيد، ويظل الجدول المحفوظ سابقًا ساريًا حتى ذلك الحين باستثناء حالات الإبطال الإداري.
- يجب التحقق من الخيارات الحالية والساعات المعتمدة والتعارضات في الواجهة الخلفية (`Backend`) قبل تنفيذ `Commit`.
- يجب أن يكون التأكيد وعمليات الكتابة المرتبطة به في السجل التاريخي ذريةً (Atomic).
- تُعرض الامتحانات والاختبارات القصيرة بصورة منفصلة في موديول الامتحانات (`Exams`) وليس في الجدول الأسبوعي.
- يجوز للمسؤول (`Admin`) والمالك (`Owner`) عرض جداول الطلاب والبحث بالاسم أو بالرقم الجامعي (`Student ID`)، ولكن لا يجوز لهما تعديل اختيارات الطالب مباشرةً.

## 6. التعديلات الإدارية

- عند حذف خيار منتظم، تصبح مراجع الاختيار المرتبطة به `NULL`، وتتحول الجداول المتأثرة إلى `incomplete`، ويُرسل إشعار للطلاب المتأثرين.
- عند تعديل خيار منتظم، يجب إعادة التحقق من الجداول المتأثرة؛ فإذا نشأت تعارضات، تُبطل الاختيارات المتأثرة وتُوسم تلك الجداول بـ `incomplete`، وإلا يُحتفظ بالاختيارات كما هي.
- يجب على الطلاب اختيار بدائل وإعادة تأكيد الجداول غير المكتملة (`incomplete`).
- إذا أدى تعديل الساعات المعتمدة لمقرر إلى خروج جدول عن النطاق `13–21` ساعة، يتحول الجدول إلى `incomplete` ويُطلق إشعار للطالب.
- يؤدي إنشاء استثناء لمرة واحدة أو تعديله أو إلغاؤه إلى إشعار الطلاب المتأثرين، بينما يبقى الخيار الأسبوعي المتكرر دون تغيير.
- يجب تنسيق التغييرات على الخيارات والاختيارات وحالة الجدول والسجل التاريخي عبر خدمات الموديولات المالكة والمعاملات (`Database Transactions`)، وعدم الاعتماد على `SET NULL` وحده لتنفيذ قواعد العمل (`Business Logic`).

## 7. التكامل

| الموديول | المسؤولية |
|---|---|
| Identity & Access | يمتلك جدول `users`؛ ويوفر الهوية وحالة الحساب؛ وينسّق حذف الحساب. |
| Courses | يمتلك تعريفات المقررات، والخيارات المنتظمة، والاستثناءات؛ وينشر التغييرات ذات الصلة. |
| User Schedule | يمتلك الاختيارات المؤكَّدة، والتحقق، وحالة الجدول، والسجلات التاريخية. |
| Assignments / Exams / Projects & Teams | تحصل على اختيارات المقررات المؤكَّدة عبر واجهات `User Schedule`. |
| Notifications | يستقبل الأحداث ذات الصلة ويدير المستلمين والتسليم. |
| Audit Log | يسجّل العمليات الإدارية ذات الصلة بصورة مستقلة عن السجلات التاريخية للجدول. |
| Admin Dashboard | طبقة عرض/استعلام فقط؛ ولا يمتلك أي بيانات خاصة بالجداول الدراسية. |

## 8. الحذف وإعادة ضبط الفصل الدراسي

- حذف الحساب: يستدعي موديول `Identity & Access` موديول `User Schedule` لإزالة جدول الطالب ضمن معاملة قاعدة البيانات المنسّقة. وتُحذف الاختيارات وجدولا السجل التاريخي تسلسليًا (`CASCADE`) عند حذف الجدول. ويقيّد المفتاح الأجنبي للمستخدم عملية الحذف حتى ينجح التنظيف.
- عند نهاية الفصل الدراسي، يبدأ المالك (`Owner`) حذفًا منسّقًا للبيانات الخاصة بالفصل: حذف جداول الطلاب (والاختيارات والسجلات التاريخية التابعة لها)، والتعديلات لمرة واحدة، والخيارات المنتظمة، إلى جانب البيانات التشغيلية المملوكة للموديولات الأخرى.
- يجب على الطلاب إعادة بناء جداولهم الدراسية في الفصل الدراسي الجديد.
- لا يؤرشف هذا التصميم أي نسخ قديمة من الجداول أو أي سجل تاريخي تشغيلي خاص بفصل سابق.
- تبقى بيانات الحسابات القائمة محفوظة. وتُحتفظ بتعريفات المقررات الثابتة وفق تصميم `Courses` الأقدم؛ غير أن الصياغة الأوسع اللاحقة لإعادة الضبط تتطلب تسوية ومواءمة قبل التنفيذ (انظر القسم 9).
- يتولى الموديول المالك تنظيف الملفات الفعلية من التخزين بعد نجاح `Commit` في قاعدة البيانات حيثما ينطبق ذلك.

## 9. بنود المراجعة وحدود الاعتماد

تُجمّع بنى الجداول السبعة أعلاه التصميم المعتمد. أما البنود التالية فليست صراحةً قرارات معتمدة جديدة:

- يحتفظ موديول `SemesterManagement` بالصفوف المكتملة في `semesters` بصورة دائمة. يجب التحقق من آلية التسييج والعزل الزمني (`Fencing` — أي منع العمليات المتأخرة أو القديمة من التأثير على فصل دراسي جديد) رغم غياب مفاتيح أجنبية للفصل الدراسي في الجداول التشغيلية.
- تحتفظ المعمارية الأقدم بتعريفات المقررات الثابتة وسجلات سجل التدقيق (`Audit Log`) عبر الفصول الدراسية، بينما وصف نقاش لاحق حذف كل شيء باستثناء `users`. يجب تأكيد الحد الدقيق لإعادة الضبط قبل تنفيذ العمليات الهدّامة، والحفاظ على السجلات المرجعية للهوية ما لم يُعتمَد تعديل صريح على ذلك.
- يؤدي القيد `ON DELETE CASCADE` على `one_time_schedule_changes` إلى حذف سجل الاستثناءات إذا حُذف الخيار الأب قبل نهاية الفصل الدراسي، بينما يحافظ الإلغاء (`Revocation`) وحده على السجل. ولا يضمن المخطط المعتمد الاحتفاظ الكامل بالسجل التاريخي بعد حذف الخيار الأب.
- يُسمح باستثناء نشط واحد فقط لكل خيار أصلي وتاريخ أصلي، ويجب إلغاء الاستثناء القائم قبل استبداله. يجب حسم آلية فرض ذلك ضد التزامن على المخطط الحالي قبل التنفيذ.
- تبقى استراتيجية التزامن والقفل الدقيقة، وتنفيذ تسليم الأحداث، ومخطط حمولات `JSON` الخاصة بالسجل التاريخي (`JSON History Payload Schema`) قرارات تنفيذية لاحقة.
- وُثِّقت الفهارس الداعمة للمفاتيح الأجنبية بوصفها متطلبًا من InnoDB، وليس كفهارس أداء معتمدة حديثًا.
- وُثِّق تفسير قيم `TIME` المحلية الأسبوعية و`DATE` لتواريخ الحدوث للتمييز بينها وبين تخزين `DATETIME` بتوقيت `UTC`؛ ويجب تأكيد هذه القاعدة أثناء التنفيذ إذا لزم الأمر.

**نهاية الوثيقة**
