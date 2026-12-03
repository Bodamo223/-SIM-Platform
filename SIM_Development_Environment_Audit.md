# تدقيق بيئة تطوير منصة SIM

**تاريخ التدقيق** 1 December 2026 (Africa/Cairo)

## حكم الجاهزية

**جاهز للتطوير المحلي على Laravel 12. إعداد التكامل ما زال معلقاً.** تتطابق بيئتا PHP وNode.js على نظام Windows مع الإصدارات المعتمدة، ويجتاز Composer متطلبات ملف القفل (`lockfile`) الحالي، وتُشغّل توزيعة Ubuntu WSL2 محرك Docker Engine عبر `systemd`. ويؤكد سجل Docker الموثّق نجاح اختبار الدخان (smoke test — اختبار التحقق السريع الأساسي) وسحب الصور الثلاث بالكامل. وتبقى خدمات MySQL وRedis وMailpit، وخادم Reverb، وفحوصات تكامل التطبيق عملاً مستقبلياً.

يُعد Laravel 13 هدف ترقية قابلاً للتنفيذ على بيئة تشغيل PHP المثبّتة. غير أن ملف البيان (`manifest`) وملف القفل (`lockfile`) الحاليين لا يزالان يستهدفان Laravel 12، ويتطلبان تحديثاً معتمداً للاعتماديات (dependencies) واختبار تراجع (regression testing) قبل الانتقال. يقتصر هذا التدقيق على بيئة التطوير فقط.

## سلسلة أدوات Windows

| التقنية | الإصدار المتحقَّق منه |
|---|---|
| PHP CLI | 8.5.13 |
| PhpRedis | 6.3.0 |
| Composer | 2.9.8 |
| Node.js / npm | 24.23.0 / 11.21.3 |
| Laravel / PHPUnit | 12.69.1 / 11.5.56 |
| React / Vite | 19.2.8 / 8.2.2 |

أبلغ PHP مباشرةً عن توفر الإضافات `curl` و`fileinfo` و`mbstring` و`openssl` و`PDO` و`pdo_mysql` و`mysqli` و`redis` و`zip`. وكان مشغّل MySQL PDO مفعَّلاً. كما كانت جميع إضافات PHP الست عشرة المصرَّح عنها في ملف القفل موجودة في قائمة الوحدات المحمَّلة. واجتاز Composer كذلك الأمرين `validate --no-check-publish` و`check-platform-reqs --lock` برمز خروج `0`. وكانت الإضافات (plugins) وسكربتات التطبيق معطَّلة أثناء الفحصين.

## توافق الاعتماديات (Dependency compatibility)

### Laravel 12 وLaravel 13

- يتطلب ملف `backend/composer.json` إصدار PHP `^8.2` وLaravel `^12.0` وSanctum `^4.0` وTinker `^2.10.1`. ويتطلب بيان التطوير PHPUnit `^11.5.50`. لم يُعثر على أي تجاوز لإصدار منصة PHP في Composer. ويتطابق ملف القفل مع إصدار Laravel المثبَّت.
- يتطلب Laravel 13 إصدار PHP 8.3 أو أحدث، ويستوفي PHP 8.5.13 هذا الشرط. ولإجراء ترقية مستقبلية، يجب رفع الحد الأدنى المصرَّح عنه لـ PHP ليتوافق مع إطار العمل وتحديث Laravel إلى `^13.0` وTinker إلى `^3.0` وPHPUnit إلى `^12.0` وفق توجيهات الدليل. يحدّ الإصدار المقفول Tinker 2.11.1 اعتمادياته من Illuminate عند 12.x، في حين يسمح الإصدار المقفول Sanctum 4.5.0 بالفعل بـ Illuminate 13. كما أن Pest وBoost غير موجودين في هذا المشروع. [متطلبات نشر Laravel 13](https://laravel.com/docs/13.x/deployment) · [دليل ترقية Laravel 13](https://laravel.com/docs/13.x/upgrade) · [بيان Tinker 3.x](https://github.com/laravel/tinker/blob/3.x/composer.json)
- عند اعتماد الترقية، يجب حل مجموعة الاعتماديات بالكامل وإجراء اختبارات التراجع لحماية تزوير الطلبات (CSRF)، ومصادقة ملفات تعريف الارتباط (cookies) في Sanctum، وتسلسل الجلسات (session serialization)، وبادئات Redis وذاكرة التخزين المؤقت (cache prefixes)، وعمليات MySQL upserts حيثما تُستخدم. يضيف Laravel 13 التحقق من المصدر (origin verification)، كما أن نسخ إعداد تسلسل الجلسات من الهيكل الجديد قد يُبطل الجلسات الحالية. لم تُنفَّذ أي ترقية أو حل للاعتماديات أو اختبارات تراجع للتطبيق. [دليل ترقية Laravel 13](https://laravel.com/docs/13.x/upgrade)

### React وVite

يستوفي Node.js 24.23.0 نطاق المحرك المطلوب لإصدار Vite 8.2.2 المقفول وإضافة React plugin 6.1.1 وهو `^20.19.0 || >=22.12.0`. وتُصرِّح الإضافة بدعم Vite 8، ويقبل React DOM 19.2.8 إصدار React 19.2.8. أعادت واجهة سطر أوامر Vite المثبَّتة القيمة `vite/8.2.2 win32-x64 node-v24.23.0` برمز خروج `0`. وكانت عملية بناء الواجهة الأمامية (build) وفحص الأسلوب (lint) واختبار المتصفح خارج نطاق التدقيق. [متطلبات تشغيل Vite 8](https://vite.dev/blog/announcing-vite8#node-js-support)

## Ubuntu WSL2 وDocker

تحقّق التدقيق من وجود Docker Engine 29.10.1 وCompose 5.8.1 على Ubuntu WSL2 مع `systemd`. وقد نجح اختبار الدخان لـ Docker. وشملت أدلة التثبيت الصور التالية:

| الصورة (Image) | إصدار بيئة التشغيل | بصمة المستودع المسجَّلة (Recorded repository digest) |
| --- | --- | --- |
| `mysql:8.4` | 8.4.13 | `sha256:8c233bad33d520a7aae1c1e619c3a9775f4a1ba2d463d692fada04ec7f40be00` |
| `redis:8` | 8.12.0 | `sha256:56a1737794e36c3ebe8a4544a8ab421af3ab1a6488fb2238aec228c404933fed` |
| `axllent/mailpit:v1.34.1` | 1.34.1 | `sha256:1c0beb8db617aa61841cfcbb166529a6c246f606059038e3b0bf08d609fbfb3d` |

لا يزال تكامل SMTP وHTTP لخدمة Mailpit يتطلب اختباراً. وقد جرى التحقق من تمرير `localhost` بين Windows وWSL باستخدام خدمة مؤقتة. يجب التحقق من الاتصال الفعلي بالحاويات (containers) خلال مرحلة التأسيس (Foundation).

تم تثبيت MySQL Workbench وRedis Insight وPostman. ويظل استهلاك الموارد تحت حمل التطوير الكامل غير مقاس بعد.

## المقارنة مع الخط المرجعي الهندسي (Engineering Baseline)

- يحافظ التقسيم المحلي المعتمد على معمارية الخط المرجعي: Modular Monolith بـ Laravel، وواجهة أمامية بـ React/Vite، وقاعدة بيانات MySQL/InnoDB، وRedis، وReverb. يشغّل نظام Windows بيئات تشغيل التطبيق، بينما يوفّر WSL2 مضيف حاويات Linux، ويعمل Mailpit لالتقاط رسائل SMTP محلياً. [قواعد الخط المرجعي](docs/00-governance/BASELINE_RULES.md) · [المعمارية](docs/02-architecture/SIM_Detailed_Software_Architecture.md)
- يجب أن تدعم البنية التحتية المستقبلية مصادقة تطبيق الصفحة الواحدة (SPA) ذات الحالة عبر Sanctum، والجلسات والتخزين المؤقت والطوابير (queues) المدعومة بـ Redis، وقنوات Reverb المصرح بها. يُعد تخطيط المنافذ المحلي والتقاط SMTP خيارات خاصة بالتطوير. أما في الإنتاج، فتظل متطلبات HTTPS/WSS من نفس المصدر (same-origin)، وتسليم البريد الإلكتروني، والسعة، والنسخ الاحتياطي/الاستعادة، وبوابات التكامل أموراً منفصلة. [تصميم الأمان](docs/05-security/SIM_Security_Design_v1.3.md) · [تصميم الأداء](docs/06-performance/SIM_Performance_and_Scalability_Design.md) · [القرارات المفتوحة](docs/00-governance/OPEN_DECISIONS.md)
- تمنح مراجعة جاهزية الخط المرجعي اجتيازاً مشروطاً للانتقال إلى مرحلة تخطيط التنفيذ (Implementation Planning). ولا يؤدي تطابق سلسلة الأدوات المحلية إلى إغلاق القرارات المعمارية للخط المرجعي أو التحقق من سلوك الإنتاج. [مراجعة الجاهزية](docs/00-governance/READINESS_REVIEW.md)

## إعدادات البنية التحتية المتبقية

1. في مرحلة إعداد البنية التحتية، حدِّد إعدادات خدمات MySQL وRedis وMailpit وأي وحدات تخزين (volumes) وفحوصات صحة (health checks) وأسرار محلية مطلوبة. انشر المنافذ المطلوبة فقط على عنوان الاسترجاع المحلي (`loopback`). وتحقق من كل خدمة من Windows بعد التشغيل.
2. اضبط Laravel على Windows لاستخدام حاوية MySQL المحلية، وإضافة PhpRedis للمكونات المخصَّصة المعتمدة على Redis، وخادم SMTP لـ Mailpit. اختر بيانات اعتماد التطوير المحلي عند التهيئة. وتحقّق من سلوك ملفات تعريف الارتباط لـ Sanctum SPA والمصدر (origin) وحماية CSRF مع عناوين URL المختارة على Windows.
3. أضف Reverb واضبطه أثناء عمل الخلفية المعتمد. حزمة `laravel/reverb` غير موجودة في ملف قفل Composer الحالي. استخدم المنفذ `8081` للخادم المحلي ووائم إعدادات البث (broadcasting) وإعدادات WebSockets في الواجهة الأمامية المستقبلية معه.

5. إذا تم اعتماد Laravel 13، فحدِّث الاعتماديات المصرَّح عنها وشغِّل فحوصات التراجع المذكورة أعلاه قبل اعتبار الترقية جاهزة.
