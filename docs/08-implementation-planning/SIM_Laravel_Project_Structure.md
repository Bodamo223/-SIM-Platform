# هيكل مشروع Laravel في منصة SIM

```text
backend/app/
├── Modules/
│   ├── IdentityAccess/
│   ├── SemesterManagement/
│   ├── Courses/
│   ├── UserSchedule/
│   ├── Assignments/
│   ├── Exams/
│   ├── ProjectsTeams/
│   ├── Notifications/
│   └── AuditLog/
├── AdminDashboard/
├── Shared/
└── Providers/
```

احتفظ بمجلدات Laravel الأصلية: `database/`، و`config/`، و`routes/`، و`bootstrap/`، و`storage/`، و`tests/`. أنشئ مجلدات وملفات `Controllers`، و`Models`، و`Services`، و`Requests`، و`Resources`، و`Policies`، و`Middleware`، و`Events`، و`Listeners`، و`Jobs`، و`Exceptions`، و`Providers`، و`routes.php` داخل الوحدات (`Modules`) فقط عند الحاجة إليها. سجّل المسارات ذات الإصدارات (Versioned Routes) مركزيًا عبر نظام التوجيه الأصلي في Laravel. أبقِ منطق مزوّد الذكاء الاصطناعي ضمن وحدة `Courses`. وتقرأ لوحة تحكم المسؤول (`Admin Dashboard`) إسقاطات البيانات (Projections) المصرح بها من الوحدات.

تتولى المتحكمات (`Controllers`) تنسيق الطلبات، وتنفّذ الخدمات (`Services`) قواعد العمل (`Business Logic`)، وتتحقق طلبات النماذج (`Form Requests`) من صحة المدخلات، وتفرض السياسات (`Policies`) التفويض (`Authorization`)، وتُنسّق موارد الواجهة (`API Resources`) الاستجابات. استخدم خدمات الوحدة المالكة لعمليات الكتابة على نطاق الأعمال (Domain Writes). ولا تُضف مستودعات (`Repositories`) أو واجهات (`Interfaces`) أو كائنات نقل بيانات (`DTOs`) أو حزم وحدات خارجية إلا إذا كان ذلك مبرَّرًا ومعتمدًا بحسب الحالة.
