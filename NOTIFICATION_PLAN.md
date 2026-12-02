# خطة وتصميم صفحة الإشعارات (Notifications Page) — منصة SIM

> Historical workspace note. Use [the current engineering baseline](docs/00-governance/BASELINE_RULES.md) and [implementation plan](docs/08-implementation-planning/SIM_Implementation_Plan.md) for current work.

## 1. الهدف والمفهوم العام (Goal & Concept)
توفير مركز إشعارات متكامل وسلس لطلاب قسم **صناعة البرمجيات والوسائط المتعددة (SIM)**، يضمن عدم تفويت أي موعد تسليم، تعديل في الجداول، نزول درجات، أو إعلانات رسمية من إدارة القسم وأعضاء هيئة التدريس.

---

## 2. أنواع الإشعارات المناسبة لطلاب SIM (Notification Categories)

| الفئة (Category) | اللون والأيقونة المقترحة | أمثلة حقيقية للطلاب | الإجراء السريع (Action CTA) |
|---|---|---|---|
| **المهام والتكليفات (Assignments)** | 🟡 أصفر / برتقالي (`fa-clock`, `fa-file-alt`) | تذكير باقتراب تسليم تكليف (باقي 24 ساعة)، نزول تكليف جديد | زر "عرض التكليف" ينقل إلى `/assignments` |
| **المحاضرات والمواد (Courses & Materials)** | 🔵 أزرق (`fa-book`, `fa-video`) | رفع سلايدات جديدة، إضافة تسجيل للمحاضرة | زر "فتح المادة" ينقل إلى صفحة المحتوى |
| **الجداول والامتحانات (Schedule & Exams)** | 🔴 أحمر / قرمزي (`fa-calendar-alt`, `fa-exclamation-circle`) | تغيير قاعة أو موعد سكشن، إعلان جدول الميدتيرم أو الفاينال | زر "عرض الجدول" ينقل إلى `/schedule` |
| **إعلانات القسم (Department News)** | 🟣 بنفسجي (`fa-bullhorn`) | فتح باب التسجيل لمشاريع التخرج، تدريبات صيفية، قرارات رسمية | زر "قراءة البيان" أو فتح نافذة تفاصيل |
| **النظام والأمان (System & Account)** | 🟢 أخضر / رمادي (`fa-shield-alt`, `fa-check-circle`) | تم تغيير كلمة المرور بنجاح، تحديث بيانات الملف الشخصي | رابط إلى `/profile` |

---

## 3. الميزات الأساسية المقترحة للصفحة (Core Features)

### أ) شريط الفلترة السريعة (Filter Tabs)
- **الكل (All)**: عرض كافة الإشعارات مرتبة زمنياً من الأحدث إلى الأقدم.
- **غير مقروءة (Unread)**: مع عداد رقمي يوضح عدد التنبيهات الجديدة.
- **التكليفات (Assignments)**
- **الجداول والمحاضرات (Schedule)**
- **إعلانات القسم (Announcements)**

### ب) شريط التحكم العلوي (Action Bar)
- **تحديد الكل كمقروء (Mark all as read)**: بنقرة واحدة لتحويل كافة الإشعارات إلى مقروءة.
- **حذف المقروء (Clear read)**: لإبقاء الصفحة منظمة ونظيفة.
- **شريط بحث بسيط (Search)**: للبحث في عناوين أو محتوى الإشعارات.

### ج) بطاقة الإشعار (Notification Card Item)
- **مؤشر القراءة (Unread indicator)**: نقطة ملونة بارزة للإشعار غير المقروء مع خلفية مميزة بلطف.
- **أيقونة الفئة (Category Icon)**: بلون مميز لسهولة التمييز البصري الفوري.
- **العنوان والوصف المختصر (Title & Snippet)**.
- **الوقت النسبي (Relative Timestamp)**: مثل: "منذ 10 دقائق"، "منذ ساعتين"، "أمس"، مع تاريخ دقيق عند الوقوف عليه.
- **زر توجيه مباشر (Deep Link Button)**: ينتقل بالطالب مباشرة إلى الصفحة ذات الصلة.
- **قائمة إجراءات سريعة لكل إشعار (Item Actions)**:
  - تحويل إلى مقروء / غير مقروء.
  - حذف الإشعار.

### د) الحالات المختلفة للواجهة (UI States)
- **حالة التحميل (Loading State)**: استخدام Skeleton Loading بنفس هيكل بطاقات الإشعارات.
- **حالة الصفحة الفارغة (Empty State)**: ظهور أيقونة ورسالة لطيفة (مثل: "لا توجد إشعارات حالياً — أنت على اطلاع بكل جديد!").
- **حالة الفلتر الفارغ (Empty Filter State)**: عند اختيار "غير مقروءة" ولا يوجد أي إشعار جديد.

---

## 4. التكامل مع المنصة الحالية (Integration Plan)

1. **إضافة أيقونة الإشعارات في شريط التنقل (`Navbar.jsx`)**:
   - أيقونة جرس `fa-bell` بجانب زر الوضع الليلي (Dark Mode).
   - بادج أحمر صغير (Badge) يوضح عدد الإشعارات غير المقروءة.
   - النقر عليها ينقل لصفحة `/notifications` (أو نافذة منبثقة سريعة dropdown مستقبلاً).

2. **إنشاء الصفحة والمكونات**:
   - `src/pages/NotificationsPage.jsx`
   - `src/css/NotificationsPage.module.css`
   - مكون فرعي صغير لبطاقة الإشعار: `src/components/NotificationItem.jsx` (إذا تطلب الأمر للحفاظ على بساطة الكود).

3. **إضافة المسار في (`App.jsx`)**:
   ```jsx
   <Route path="/notifications" element={<NotificationsPage />} />
   ```

---

## 5. خطة التنفيذ خطوة بخطوة (Step-by-Step Implementation)

1. **الخطوة 1: تجهيز هيكل البيانات التجريبية (Mock Data)**
   - إنشاء مصفوفة كائنات `notifications` تحتوي على `id`, `type`, `title`, `description`, `timestamp`, `isRead`, `link`.
2. **الخطوة 2: إنشاء صفحة `NotificationsPage.jsx` وملف التنسيق `NotificationsPage.module.css`**
   - الالتزام بقواعد CSS Modules (`styles["class-name"]`) واستخدام متغيرات الألوان العامة.
   - دعم الوضع الليلي والفاتح وتجاوب الشاشات (Mobile, Tablet, Desktop).
3. **الخطوة 3: برمجة التفاعلات وإدارة الحالة (State Management)**
   - إدارة حالة الفلترة (active tab).
   - دوال التفاعل: `markAllAsRead`, `toggleReadStatus(id)`, `deleteNotification(id)`.
4. **الخطوة 4: تحديث شريط التنقل والمسارات**
   - إضافة مسار `/notifications` في `App.jsx`.
   - إضافة زر الجرس مع شارة العداد في `Navbar.jsx`.
