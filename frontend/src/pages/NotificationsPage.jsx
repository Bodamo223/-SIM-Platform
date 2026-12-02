import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "../css/NotificationsPage.module.css";

const PAGE_SIZE = 5;
const STATUS_DURATION_MS = 3000;
const DAY_MS = 24 * 60 * 60 * 1000;
const LOCALE = "ar-u-nu-latn";

const TYPES = {
  assignment: { label: "التكليفات", icon: "fa-clipboard-list" },
  schedule: { label: "الجداول والامتحانات", icon: "fa-calendar-days" },
  course: { label: "المقررات والمواد", icon: "fa-book-open" },
  announcement: { label: "إعلانات القسم", icon: "fa-bullhorn" },
  system: { label: "النظام والحساب", icon: "fa-user-gear" },
};

const FILTERS = [
  { id: "all", label: "الكل" },
  { id: "unread", label: "غير مقروءة" },
  { id: "lectures-sections", label: "المحاضرات والسكاشن" },
  { id: "assignment", label: "التكليفات" },
  { id: "schedule", label: "الجداول والامتحانات" },
  { id: "announcement", label: "إعلانات القسم" },
];

const META_FIELDS = [
  { key: "course_name", label: "المقرر" },
  { key: "publisher", label: "الناشر" },
  { key: "file_name", label: "الملف" },
  { key: "room", label: "القاعة" },
  { key: "old_time", label: "الموعد السابق", isDate: true },
  { key: "new_time", label: "الموعد الجديد", isDate: true },
  { key: "due_at", label: "موعد التسليم", isDate: true },
];

const GROUP_LABELS = { today: "اليوم", yesterday: "أمس", older: "الأقدم" };

// Mock data shaped like the planned Laravel response (see the notification object contract).
const minutesAgo = (minutes) =>
  new Date(Date.now() - minutes * 60 * 1000).toISOString();

const daysAgoAt = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
};

const daysFromNow = (days) =>
  new Date(Date.now() + days * DAY_MS).toISOString();

const INITIAL_NOTIFICATIONS = [
  {
    id: 101,
    type: "assignment",
    title: "موعد تسليم التكليف يقترب",
    message:
      "يرجى مراجعة تكليف البرمجة وتسليمه قبل الموعد المحدد. تأكد من رفع الكود المصدري بصيغة ملف مضغوط مع تقرير مختصر عن طريقة الحل.",
    created_at: minutesAgo(10),
    read_at: null,
    action_url: "/assignments",
    action_label: "عرض التكليف",
    metadata: { course_name: "Programming 1", due_at: daysFromNow(2) },
  },
  {
    id: 102,
    type: "announcement",
    title: "ندوة تقنية: الذكاء الاصطناعي وتطبيقات الوسائط المتعددة",
    message:
      "يدعوكم قسم البرمجيات والوسائط المتعددة لحضور الورشة التفاعلية في القاعة الكبرى يوم الأربعاء القادم. الحضور مفتوح لجميع طلاب القسم.",
    created_at: minutesAgo(120),
    read_at: null,
    action_url: null,
    action_label: null,
    metadata: { publisher: "مجلس قسم البرمجيات" },
  },
  {
    id: 103,
    type: "schedule",
    title: "تعديل موعد اختبار منتصف الفصل العملي",
    message:
      "نظراً لأعمال صيانة الخوادم، تم نقل موعد الاختبار العملي إلى معمل مختلف وموعد جديد. يرجى الحضور قبل الموعد بربع ساعة.",
    created_at: minutesAgo(240),
    read_at: null,
    action_url: "/schedule",
    action_label: "عرض الجدول",
    metadata: {
      room: "معمل الحاسوب 3",
      old_time: daysFromNow(3),
      new_time: daysFromNow(4),
    },
  },
  {
    id: 104,
    type: "course",
    title: "تم رفع المحاضرة المسجلة وسلايدات الأسبوع الثامن",
    message:
      "أضاف الدكتور ملفات المحاضرة الخاصة بموضوع نماذج البرمجة الشيئية المتقدمة. يمكنك الاطلاع عليها من صفحة المقرر.",
    created_at: daysAgoAt(1, 15),
    read_at: daysAgoAt(1, 16),
    action_url: "/courses",
    action_label: "فتح المادة",
    metadata: { course_name: "SWE201", file_name: "Week8_Slides.pdf" },
  },
  {
    id: 105,
    type: "system",
    title: "تم اعتماد تسجيل المقررات",
    message:
      "تم اعتماد تسجيلك للفصل الدراسي الحالي بنجاح. يمكنك مراجعة بياناتك من الملف الشخصي.",
    created_at: daysAgoAt(1, 11),
    read_at: daysAgoAt(1, 12),
    action_url: "/profile",
    action_label: "عرض الملف الشخصي",
    metadata: {},
  },
  {
    id: 106,
    type: "assignment",
    title: "تم إضافة تكليف جديد في مقرر هياكل البيانات",
    message:
      "أضاف الدكتور تكليفاً جديداً عن الأشجار الثنائية وأشجار AVL. راجع التفاصيل وموعد التسليم من صفحة التكليفات.",
    created_at: daysAgoAt(3, 10),
    read_at: null,
    action_url: "/assignments",
    action_label: "عرض التكليف",
    metadata: { course_name: "Data Structures" },
  },
  {
    id: 107,
    type: "announcement",
    title: "إعلان فتح باب التدريب الصيفي",
    message:
      "يعلن القسم عن فتح باب التسجيل في برنامج التدريب الصيفي لطلاب المستوى الثالث وما فوق.",
    created_at: daysAgoAt(4, 13),
    read_at: daysAgoAt(4, 14),
    action_url: null,
    action_label: null,
    metadata: { publisher: "رئاسة القسم" },
  },
  {
    id: 108,
    type: "schedule",
    title: "نشر جدول الامتحانات النهائية",
    message:
      "تم نشر جدول الامتحانات النهائية للفصل الحالي. تأكد من مراجعة مواعيد وقاعات كل مقرر.",
    created_at: daysAgoAt(6, 9),
    read_at: daysAgoAt(6, 10),
    action_url: "/schedule",
    action_label: "عرض الجدول",
    metadata: {},
  },
  {
    id: 109,
    type: "course",
    title: "تحديث ملفات مقرر برمجة الويب",
    message: "تم تحديث ملفات المقرر بنسخة جديدة من ملخص الأسبوع الخامس.",
    created_at: daysAgoAt(8, 17),
    read_at: daysAgoAt(8, 18),
    action_url: "/courses",
    action_label: "فتح المادة",
    metadata: { course_name: "SWE312" },
  },
];

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const getGroupKey = (isoDate) => {
  const dayDiff = Math.round(
    (startOfDay(new Date()) - startOfDay(new Date(isoDate))) / DAY_MS,
  );
  if (dayDiff <= 0) return "today";
  return dayDiff === 1 ? "yesterday" : "older";
};

const formatRelativeTime = (isoDate) => {
  const formatter = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  const minutes = Math.max(
    1,
    Math.round((Date.now() - new Date(isoDate)) / 60000),
  );
  if (minutes < 60) return formatter.format(-minutes, "minute");
  if (minutes < 60 * 24)
    return formatter.format(-Math.round(minutes / 60), "hour");
  return formatter.format(-Math.round(minutes / (60 * 24)), "day");
};

const formatFullDate = (isoDate) =>
  new Date(isoDate).toLocaleString(LOCALE, {
    dateStyle: "long",
    timeStyle: "short",
  });

const formatGroupDate = (isoDate) =>
  new Date(isoDate).toLocaleDateString(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const matchesFilter = (notification, filterId) => {
  if (filterId === "all") return true;
  if (filterId === "unread") return !notification.read_at;
  return notification.type === filterId;
};

const matchesQuery = (notification, query) => {
  if (!query) return true;
  const text = `${notification.title} ${notification.message}`.toLowerCase();
  return text.includes(query);
};

const groupNotifications = (notifications) =>
  notifications.reduce((groups, notification) => {
    const key = getGroupKey(notification.created_at);
    groups[key] = [...(groups[key] ?? []), notification];
    return groups;
  }, {});

const getEmptyMessage = (hasNotifications, query, filterId) => {
  if (!hasNotifications) return "لا توجد إشعارات حالياً.";
  if (query) return "لا توجد إشعارات مطابقة لبحثك.";
  if (filterId === "unread") return "لا توجد إشعارات غير مقروءة.";
  return "لا توجد إشعارات في هذا التصنيف.";
};

function NotificationCard({
  notification,
  isOpen,
  isMenuOpen,
  onToggle,
  onToggleMenu,
  onToggleRead,
  onDelete,
}) {
  const { id, type, title, message, created_at, read_at, metadata } =
    notification;
  const { action_url, action_label } = notification;
  const typeInfo = TYPES[type];
  const isUnread = !read_at;
  const hasAction = Boolean(action_url && action_label);
  const detailsId = `notification-details-${id}`;
  const metaItems = META_FIELDS.filter(({ key }) => metadata?.[key]);

  const cardClasses = [
    styles["card"],
    styles[`tone-${type}`],
    isUnread ? styles["card-unread"] : "",
    isOpen ? styles["card-open"] : "",
  ].join(" ");

  return (
    <article className={cardClasses}>
      <div className={styles["card-row"]}>
        <span className={styles["card-icon"]} aria-hidden="true">
          <i className={`fa-solid ${typeInfo.icon}`} />
        </span>

        <button
          type="button"
          className={styles["card-main"]}
          aria-expanded={isOpen}
          aria-controls={detailsId}
          onClick={() => onToggle(notification)}
        >
          <span className={styles["card-meta"]}>
            <span className={styles["card-category"]}>{typeInfo.label}</span>
            <span className={styles["card-time"]}>
              {formatRelativeTime(created_at)}
            </span>
          </span>
          <span className={styles["card-title"]}>
            {isUnread && (
              <>
                <span className={styles["unread-dot"]} aria-hidden="true" />
                <span className={styles["visually-hidden"]}>غير مقروء: </span>
              </>
            )}
            {title}
          </span>
          {!isOpen && <span className={styles["card-preview"]}>{message}</span>}
        </button>

        <div className={styles["card-side"]}>
          <div className={styles["menu-wrap"]} data-notification-menu>
            <button
              type="button"
              className={styles["icon-button"]}
              aria-label="خيارات الإشعار"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => onToggleMenu(id)}
            >
              <i className="fa-solid fa-ellipsis-vertical" aria-hidden="true" />
            </button>
            {isMenuOpen && (
              <div className={styles["menu"]} role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={styles["menu-item"]}
                  onClick={() => onToggleRead(id)}
                >
                  {isUnread ? "تحديد كمقروء" : "تحديد كغير مقروء"}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles["menu-item"]} ${styles["menu-item-danger"]}`}
                  onClick={() => onDelete(id)}
                >
                  حذف الإشعار
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        id={detailsId}
        className={`${styles["drawer"]} ${isOpen ? styles["drawer-open"] : ""}`}
      >
        <div className={styles["drawer-inner"]}>
          <div className={styles["drawer-content"]}>
            {metaItems.length > 0 && (
              <dl className={styles["meta-grid"]}>
                {metaItems.map(({ key, label, isDate }) => (
                  <div key={key} className={styles["meta-item"]}>
                    <dt>{label}</dt>
                    <dd>
                      {isDate ? formatFullDate(metadata[key]) : metadata[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <p className={styles["full-message"]}>{message}</p>
            <p className={styles["full-date"]}>{formatFullDate(created_at)}</p>
            <div className={styles["drawer-actions"]}>
              <button
                type="button"
                className={styles["ghost-button"]}
                onClick={() => onToggle(notification)}
              >
                <i className="fa-solid fa-chevron-up" aria-hidden="true" />
                طي التفاصيل
              </button>
              {hasAction && (
                <Link to={action_url} className={styles["primary-link"]}>
                  {action_label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [status, setStatus] = useState("");

  const unreadCount = notifications.filter((item) => !item.read_at).length;
  const countByType = (type) =>
    notifications.filter((item) => item.type === type).length;
  const hasReadNotifications = notifications.length > unreadCount;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = notifications
    .filter(
      (item) =>
        matchesFilter(item, activeFilter) &&
        matchesQuery(item, normalizedQuery),
    )
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const visible = filtered.slice(0, visibleCount);
  const groups = groupNotifications(visible);

  const stats = [
    {
      id: "total",
      label: "إجمالي الإشعارات",
      value: notifications.length,
      unit: "إشعارات",
      icon: "fa-bell",
      tone: "total",
    },
    {
      id: "course",
      label: "المحاضرات والسكاشن",
      value: countByType("course"),
      unit: "إشعارات",
      icon: "fa-person-chalkboard",
      tone: "course",
    },
    {
      id: "assignments",
      label: "إشعارات التكليفات",
      value: countByType("assignment"),
      unit: "إشعارات",
      icon: "fa-clipboard-list",
      tone: "assignment",
    },
    {
      id: "schedule",
      label: "إشعارات الامتحانات",
      value: countByType("schedule"),
      unit: "إشعارات",
      icon: "fa-calendar-days",
      tone: "schedule",
    },
    {
      id: "announcements",
      label: "إعلانات القسم",
      value: countByType("announcement"),
      unit: "إشعارات",
      icon: "fa-bullhorn",
      tone: "announcement",
    },
  ];

  useEffect(() => {
    if (!status) return undefined;
    const timer = setTimeout(() => setStatus(""), STATUS_DURATION_MS);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (menuId === null) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!event.target.closest("[data-notification-menu]")) setMenuId(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuId(null);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuId]);

  const markAsRead = (id) =>
    setNotifications((items) =>
      items.map((item) =>
        item.id === id && !item.read_at
          ? { ...item, read_at: new Date().toISOString() }
          : item,
      ),
    );

  const handleToggleCard = (notification) => {
    const willOpen = openId !== notification.id;
    setOpenId(willOpen ? notification.id : null);
    if (willOpen) markAsRead(notification.id);
  };

  const handleToggleRead = (id) => {
    setNotifications((items) =>
      items.map((item) =>
        item.id === id
          ? { ...item, read_at: item.read_at ? null : new Date().toISOString() }
          : item,
      ),
    );
    setMenuId(null);
  };

  const handleDelete = (id) => {
    setNotifications((items) => items.filter((item) => item.id !== id));
    if (openId === id) setOpenId(null);
    setMenuId(null);
    setStatus("تم حذف الإشعار");
  };

  const handleMarkAllRead = () => {
    const readAt = new Date().toISOString();
    setNotifications((items) =>
      items.map((item) => (item.read_at ? item : { ...item, read_at: readAt })),
    );
    setStatus("تم تحديد جميع الإشعارات كمقروءة");
  };

  const handleDeleteRead = () => {
    if (!window.confirm("سيتم حذف الإشعارات المقروءة فقط. هل تريد المتابعة؟"))
      return;
    setNotifications((items) => items.filter((item) => !item.read_at));
    setOpenId((current) =>
      notifications.some((item) => item.id === current && item.read_at)
        ? null
        : current,
    );
    setStatus("تم حذف الإشعارات المقروءة");
  };

  const handleFilterChange = (filterId) => {
    setActiveFilter(filterId);
    setVisibleCount(PAGE_SIZE);
  };

  const handleQueryChange = (value) => {
    setQuery(value);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className={styles["page"]}>
      <div className={styles["container"]}>
        <header className={styles["page-header"]}>
          <div className={styles["heading"]}>
            <div className={styles["title-row"]}>
              <h1>الإشعارات</h1>
              {unreadCount > 0 && (
                <span className={styles["new-badge"]}>{unreadCount} جديدة</span>
              )}
            </div>
            <p>تابع آخر المستجدات المتعلقة بدراستك</p>
          </div>
          <button
            type="button"
            className={styles["outline-button"]}
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
          >
            <i className="fa-solid fa-check-double" aria-hidden="true" />
            تحديد الكل كمقروء
          </button>
        </header>

        <section className={styles["metrics-grid"]} aria-label="ملخص الإشعارات">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className={`${styles["metric-card"]} ${styles[`tone-${stat.tone}`]}`}
            >
              <div className={styles["metric-content"]}>
                <span className={styles["metric-label"]}>{stat.label}</span>
                <div className={styles["metric-value-row"]}>
                  <span className={styles["metric-number"]}>{stat.value}</span>
                  <span className={styles["metric-unit"]}>{stat.unit}</span>
                </div>
              </div>
              <div className={styles["metric-icon-wrap"]}>
                <i className={`fa-solid ${stat.icon}`} aria-hidden="true" />
              </div>
            </div>
          ))}
        </section>

        <section className={styles["toolbar"]} aria-label="البحث والتصفية">
          <div className={styles["tabs"]}>
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={activeFilter === filter.id}
                className={`${styles["tab"]} ${
                  activeFilter === filter.id ? styles["tab-active"] : ""
                }`}
                onClick={() => handleFilterChange(filter.id)}
              >
                {filter.label}
                {filter.id === "unread" && unreadCount > 0 && (
                  <span className={styles["tab-count"]}>{unreadCount}</span>
                )}
              </button>
            ))}
          </div>

          <div className={styles["tools"]}>
            <button
              type="button"
              className={styles["delete-read"]}
              onClick={handleDeleteRead}
              disabled={!hasReadNotifications}
            >
              <i className="fa-regular fa-trash-can" aria-hidden="true" />
              حذف المقروء
            </button>
          </div>
        </section>

        <section className={styles["feed"]} aria-label="قائمة الإشعارات">
          {filtered.length === 0 ? (
            <div className={styles["empty"]}>
              <i className="fa-regular fa-bell" aria-hidden="true" />
              <p>
                {getEmptyMessage(
                  notifications.length > 0,
                  normalizedQuery,
                  activeFilter,
                )}
              </p>
              {query && (
                <button
                  type="button"
                  className={styles["outline-button"]}
                  onClick={() => handleQueryChange("")}
                >
                  مسح البحث
                </button>
              )}
            </div>
          ) : (
            Object.keys(GROUP_LABELS)
              .filter((key) => groups[key])
              .map((key) => (
                <section key={key} className={styles["group"]}>
                  <h2 className={styles["separator"]}>
                    <span className={styles["separator-pill"]}>
                      {GROUP_LABELS[key]}
                      {key !== "older" &&
                        ` — ${formatGroupDate(groups[key][0].created_at)}`}
                    </span>
                  </h2>
                  {groups[key].map((notification) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      isOpen={openId === notification.id}
                      isMenuOpen={menuId === notification.id}
                      onToggle={handleToggleCard}
                      onToggleMenu={(id) =>
                        setMenuId((current) => (current === id ? null : id))
                      }
                      onToggleRead={handleToggleRead}
                      onDelete={handleDelete}
                    />
                  ))}
                </section>
              ))
          )}

          {visibleCount < filtered.length && (
            <button
              type="button"
              className={styles["load-more"]}
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              عرض المزيد
              <i className="fa-solid fa-chevron-down" aria-hidden="true" />
            </button>
          )}
        </section>
      </div>

      <p className={styles["toast"]} role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
