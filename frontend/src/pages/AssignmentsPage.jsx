import { useEffect, useMemo, useState } from "react";
import styles from "../css/AssignmentsPage.module.css";

const STORAGE_KEY = "sim-assignments-tracker";

const COURSES = [
  { id: "chem201", label: "كيمياء تحليلية" },
  { id: "phys202", label: "فيزياء كهرومغناطيسية" },
  { id: "math211", label: "جبر خطي" },
  { id: "zoo101", label: "علم الحيوان العام" },
];

const assignments = [
  {
    id: "a1",
    courseId: "chem201",
    type: "تقرير معمل",
    title: "تقرير معايرة حمض-قاعدة ومعايرة الأكسدة والاختزال",
    doctor: "أ.د. منى عبدالرحمن",
    deadline: "2026-11-26T10:00:00",
    venue: "تسليم ورقي باليد في معمل الكيمياء 2",
    timeWindow: "السبت 26 سبتمبر من 10 صباحاً حتى 12 ظهراً",
    marks: 5,
    instructions:
      "تسليم التقرير مطبوعاً مع جداول النتائج، حسابات التركيز، ومنحنى المعايرة. يُرفض التسليم الإلكتروني.",
    textbook:
      "كتاب العمل المعملي ص 32–38، التجارب 2 و3 بالكامل مع أسئلة المناقشة.",
    completed: false,
    note: "",
  },
  {
    id: "a2",
    courseId: "phys202",
    type: "شيت مسائل",
    title: "شيت قانون فاراداي ومعادلات ماكسويل في الفراغ",
    doctor: "د. سامية فوزي",
    deadline: "2026-09-29T12:00:00",
    venue: "تسليم أثناء حصة التمارين",
    timeWindow:
      "الثلاثاء 29 سبتمبر في سكشن التمارين من 12 ظهراً حتى 2 مساءً — قاعة ف 3",
    marks: 10,
    instructions:
      "حل المسائل بخط واضح مع ذكر القانون المستخدم في كل خطوة. يُسلَّم الشيت ورقياً للدكتور أثناء حصة التمارين.",
    textbook:
      "كتاب جريفيث للديناميكا الكهربائية: ص 210–218، المسائل 7.12 و7.15 و7.21.",
    completed: false,
    note: "",
  },
  {
    id: "a3",
    courseId: "zoo101",
    title: "مقارنة بين الشعب الحيوانية اللافقارية وتصنيفها",
    doctor: "د. هشام نبيل",
    deadline: "2026-09-23T09:00:00",
    venue: "صندوق البريد الأكاديمي للدكتور — ممر قسم علم الحيوان",
    timeWindow:
      "كان الموعد حتى الثلاثاء 23 سبتمبر قبل المحاضرة الساعة 9 صباحاً",
    marks: 5,
    instructions:
      "إجابة تحريرية مختصرة (3 صفحات كحد أقصى) مع رسم تصنيفي. التسليم ورقي فقط في صندوق مكتب الدكتور.",
    textbook: "مذكرة علم الحيوان العام: ص 88–97، الأسئلة المقالية 4 و6 و8.",
    completed: false,
    note: "",
  },
  {
    id: "a4",
    courseId: "math211",
    type: "بحث مصغر",
    title: "تطبيق القيم الذاتية في تحويل المحاور وأنظمة المعادلات",
    doctor: "أ.د. خالد محمود",
    deadline: "2026-10-04T14:00:00",
    venue: "مكتب أ.د. خالد محمود — مبنى الرياضيات مكتب 215",
    timeWindow: "الأحد 4 أكتوبر من 12 ظهراً حتى 2 مساءً",
    marks: 15,
    instructions:
      "بحث من 6–8 صفحات يتضمن مثالين محلولين يدوياً ومثال برمجي اختياري. التسليم مطبوع ومجلد بغلاف ورقي.",
    textbook:
      "كتاب ليون: الجبر الخطي وتطبيقاته، الفصول 5–6، التمارين 5.4 و6.2.",
    completed: false,
    note: "",
  },
  {
    id: "a5",
    courseId: "chem201",
    type: "واجب نظري",
    title: "مسائل الاتزان الكيميائي وثابت حاصل الإذابة",
    doctor: "أ.د. منى عبدالرحمن",
    deadline: "2026-09-18T11:00:00",
    venue: "تسليم ورقي في بداية محاضرة الكيمياء التحليلية — قاعة ك 1",
    timeWindow: "تم التسليم يوم الخميس 18 سبتمبر أثناء المحاضرة",
    marks: 5,
    instructions:
      "حل مجموعة مسائل الاتزان مع توضيح الفرضيات والتقريب المستخدم في كل مسألة.",
    textbook: "سكوج: الكيمياء التحليلية الأساسية، ص 140–148، المسائل 1 و4 و7.",
    completed: true,
    note: "سلّمت الورقة في المحاضرة وتم التوقيع من المعيد.",
  },
  {
    id: "a6",
    courseId: "phys202",
    type: "تقرير معمل",
    title: "تقرير تجربة المجال المغناطيسي لسلك مستقيم وملف حلزوني",
    doctor: "د. سامية فوزي",
    deadline: "2026-10-08T10:00:00",
    venue: "تسليم ورقي باليد في معمل الفيزياء الكهربية",
    timeWindow: "الخميس 8 أكتوبر من 10 صباحاً حتى 12 ظهراً",
    marks: 8,
    instructions:
      "تضمين جداول القياسات، رسم العلاقة بين التيار والمجال، وحساب الخطأ النسبي.",
    textbook: "كراسة المعمل: التجربة 4، الصفحات 21–26 مع أسئلة الاستنتاج.",
    completed: false,
    note: "",
  },
];

const TABS = [
  { id: "active", label: "قيد التنفيذ" },
  { id: "completed", label: "المكتملة" },
  { id: "missed", label: "الفائتة" },
  { id: "all", label: "الكل" },
];

const SORT_OPTIONS = [
  { id: "dueDate", label: "الأقرب موعداً" },
  { id: "marks", label: "الأعلى درجة" },
];

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completed: {}, notes: {} };
    const parsed = JSON.parse(raw);
    return {
      completed: parsed.completed ?? {},
      notes: parsed.notes ?? {},
    };
  } catch {
    return { completed: {}, notes: {} };
  }
}

function buildInitialList() {
  const persisted = loadPersisted();
  return assignments.map((item) => ({
    ...item,
    completed:
      persisted.completed[item.id] !== undefined
        ? persisted.completed[item.id]
        : item.completed,
    note: persisted.notes[item.id] ?? item.note,
  }));
}

function getCourse(courseId) {
  return (
    COURSES.find((course) => course.id === courseId) ?? {
      id: "unknown",
      label: "مادة غير محددة",
    }
  );
}

function formatMarks(marks) {
  if (marks === 1) return "درجة واحدة أعمال سنة";
  if (marks === 2) return "درجتان أعمال سنة";
  if (marks >= 3 && marks <= 10) return `${marks} درجات أعمال سنة`;
  return `${marks} درجة أعمال سنة`;
}

function formatDueDate(iso) {
  return new Intl.DateTimeFormat("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
function getUrgency(assignment, now) {
  if (assignment.completed) return "completed";
  const due = new Date(assignment.deadline);
  const diffMs = due.getTime() - now.getTime();
  if (diffMs < 0) return "overdue";
  if (diffMs < 48 * 60 * 60 * 1000) return "dueSoon";
  return "upcoming";
}

function formatCountdown(iso, now) {
  const due = new Date(iso);
  const diffMs = due.getTime() - now.getTime();
  const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
  const absDays = Math.round(Math.abs(diffMs) / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    if (absHours < 24) return `متأخر ${absHours} ساعة`;
    if (absDays === 1) return "متأخر بيوم";
    if (absDays === 2) return "متأخر بيومين";
    return `متأخر ${absDays} أيام`;
  }

  if (absHours < 24) {
    if (absHours <= 1) return "باقي أقل من ساعة";
    if (absHours === 2) return "باقي ساعتان";
    return `متبقي ${absHours} ساعة`;
  }
  if (absDays === 1) return "باقي يوم";
  if (absDays === 2) return "باقي يومان";
  if (absDays < 7) return `باقي ${absDays} أيام`;
  if (absDays < 14) return "الأسبوع القادم";
  return `باقي ${absDays} يوماً`;
}

function statusMeta(urgency) {
  if (urgency === "completed")
    return { label: "مكتمل", className: "statusCompleted" };
  if (urgency === "overdue")
    return { label: "متأخر", className: "statusOverdue" };
  if (urgency === "dueSoon") return { label: "قريب", className: "statusSoon" };
  return { label: "قادم", className: "statusUpcoming" };
}

function groupKey(assignment, now) {
  if (assignment.completed) return "completed";
  const due = new Date(assignment.deadline);
  const diffMs = due.getTime() - now.getTime();
  if (diffMs < 0) return "overdue";
  const days = diffMs / (1000 * 60 * 60 * 24);
  if (days <= 7) return "thisWeek";
  if (days <= 14) return "nextWeek";
  return "later";
}

const SECTION_ORDER = [
  { id: "overdue", title: "مهام فائتة" },
  { id: "thisWeek", title: "مهام الأسبوع الحالي" },
  { id: "nextWeek", title: "مهام الأسبوع القادم" },
  { id: "later", title: "مهام لاحقة" },
  { id: "completed", title: "مهام تم تسليمها" },
];

export function AssignmentsPage() {
  const [selectedTab, setSelectedTab] = useState("active");
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("dueDate");
  const [assignmentsList, setAssignmentsList] = useState(buildInitialList);
  const [activeDrawerAssignment, setActiveDrawerAssignment] = useState(null);
  const [now, setNow] = useState(() => new Date());

  // الوقت الحالي بيتحدث كل دقيقة عشان العد التنازلي وحالة "متأخر/مستحق قريباً"
  // تفضل صحيحة لو المستخدم سايب الصفحة مفتوحة فترة طويلة
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const completed = {};
    const notes = {};
    assignmentsList.forEach((item) => {
      completed[item.id] = item.completed;
      notes[item.id] = item.note;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ completed, notes }));
    } catch {
      // فشل الحفظ (مثلاً وضع تصفح خاص) لا يجب أن يوقف التطبيق
    }
  }, [assignmentsList]);

  useEffect(() => {
    if (!activeDrawerAssignment) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setActiveDrawerAssignment(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeDrawerAssignment]);

  const enriched = useMemo(
    () =>
      assignmentsList.map((item) => ({
        ...item,
        course: getCourse(item.courseId),
        urgency: getUrgency(item, now),
        countdown: formatCountdown(item.deadline, now),
      })),
    [assignmentsList, now],
  );

  const activeCount = enriched.filter((item) => !item.completed).length;
  const dueSoonCount = enriched.filter(
    (item) => item.urgency === "dueSoon",
  ).length;
  const urgentAssignment = enriched.find((item) => item.urgency === "dueSoon");

  const filtered = useMemo(() => {
    const query = searchQuery.trim();
    let list = enriched.filter((item) => {
      if (selectedTab === "active" && item.completed) return false;
      if (selectedTab === "completed" && !item.completed) return false;
      if (selectedCourse !== "all" && item.courseId !== selectedCourse)
        return false;
      if (query) {
        const haystack = [
          item.title,
          item.type,
          item.doctor,
          item.venue,
          item.course.label,
        ].join(" ");
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === "marks") return b.marks - a.marks;
      return new Date(a.deadline) - new Date(b.deadline);
    });

    return list;
  }, [enriched, searchQuery, selectedCourse, selectedTab, sortBy]);

  const sections = useMemo(() => {
    return SECTION_ORDER.map((section) => ({
      ...section,
      items: filtered.filter((item) => groupKey(item, now) === section.id),
    })).filter((section) => section.items.length > 0);
  }, [filtered, now]);

  const drawerItem = enriched.find(
    (item) => item.id === activeDrawerAssignment,
  );

  function toggleComplete(id) {
    setAssignmentsList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    );
  }

  function updateNote(id, note) {
    setAssignmentsList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, note } : item)),
    );
  }

  return (
    <div className={styles.page} dir="rtl">
      <div className={styles.container}>
        <header className={styles.pageHeader}>
          <div className={styles.heading}>
            <h1>التكليفات والمهام الدراسية</h1>
            <p>تتبع المهام والتقارير قيد التسليم</p>
          </div>
          <div className={styles.headerBadge}>
            {activeCount} تكاليف قيد التنفيذ • {dueSoonCount} موعد تسليمها قريب
          </div>
        </header>

        {urgentAssignment ? (
          <div className={styles.alertStrip} role="status">
            <i
              className="fa-solid fa-triangle-exclamation"
              aria-hidden="true"
            ></i>
            <p>
              تنبيه: متبقي أقل من 48 ساعة على موعد تسليم تكليف مادة{" "}
              <b>{urgentAssignment.title}</b> يرجى مراجعة التكليفات والتسليم في
              الموعد المحدد.
            </p>
          </div>
        ) : null}

        <div className={styles.toolbar}>
          <div className={styles.tabs} role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selectedTab === tab.id}
                className={`${styles.tab} ${selectedTab === tab.id ? styles.tabActive : ""}`}
                onClick={() => setSelectedTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className={styles.toolbarEnd}>
            <div className={styles.courseChips}>
              <button
                type="button"
                className={`${styles.chip} ${selectedCourse === "all" ? styles.chipActive : ""}`}
                onClick={() => setSelectedCourse("all")}
              >
                كل المواد
              </button>
              {COURSES.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  className={`${styles.chip} ${selectedCourse === course.id ? styles.chipActive : ""}`}
                  onClick={() =>
                    setSelectedCourse((current) =>
                      current === course.id ? "all" : course.id,
                    )
                  }
                >
                  {course.label}
                </button>
              ))}
            </div>
            <div className={styles.toolbarDivider}></div>
            <label className={styles.sortField}>
              <span className={styles.srOnly}>ترتيب حسب</span>
              <i
                className="fa-solid fa-arrow-down-wide-short"
                aria-hidden="true"
              ></i>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.searchField}>
              <i
                className="fa-solid fa-magnifying-glass"
                aria-hidden="true"
              ></i>
              <input
                type="search"
                placeholder="ابحث عن تكليف..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
          </div>
        </div>

        {sections.length === 0 ? (
          <div className={styles.emptyState}>
            <i className="fa-regular fa-folder-open" aria-hidden="true"></i>
            <h2>لا توجد تكاليف متاحة</h2>
            <p>حاول تغيير التبويب أو المادة أو كلمة البحث.</p>
          </div>
        ) : (
          sections.map((section) => (
            <section key={section.id} className={styles.section}>
              <h2>{section.title}</h2>
              <div className={styles.grid}>
                {section.items.map((item) => (
                  <AssignmentCard
                    key={item.id}
                    item={item}
                    onToggle={() => toggleComplete(item.id)}
                    onDetails={() => setActiveDrawerAssignment(item.id)}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {drawerItem ? (
        <Drawer
          item={drawerItem}
          onClose={() => setActiveDrawerAssignment(null)}
          onToggle={() => toggleComplete(drawerItem.id)}
          onNoteChange={(note) => updateNote(drawerItem.id, note)}
        />
      ) : null}
    </div>
  );
}

function AssignmentCard({ item, onToggle, onDetails }) {
  const status = statusMeta(item.urgency);
  const dueClass =
    item.urgency === "dueSoon"
      ? styles.dueSoon
      : item.urgency === "overdue"
        ? styles.dueUrgent
        : "";

  return (
    <article
      className={`${styles.card} ${item.completed ? styles.cardDone : ""}`}
    >
      <div className={styles.cardTop}>
        <div className={styles.cardTags}>
          <span>{item.course.label}</span>
        </div>
        <span className={`${styles.statusTag} ${styles[status.className]}`}>
          {status.label}
        </span>
      </div>

      <div className={styles.cardTitleBlock}>
        <h3>{item.title}</h3>
        <p>بإشراف: {item.doctor}</p>
      </div>

      <div className={styles.divider}></div>

      <ul className={styles.metaList}>
        <li>
          <i className="fa-solid fa-calendar" aria-hidden="true"></i>
          <p>
            تاريخ التسليم:{" "}
            <strong className={dueClass}>{item.countdown}</strong>
          </p>
        </li>
        <li>
          <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
          <p>مكان التسليم: {item.venue}</p>
        </li>
        <li>
          <i className="fa-solid fa-bookmark" aria-hidden="true"></i>
          <p>
            الدرجة :{" "}
            <strong className={styles.marks}>{formatMarks(item.marks)}</strong>
          </p>
        </li>
      </ul>

      <div className={styles.divider}></div>

      <div className={styles.cardActions}>
        <button
          type="button"
          className={`${styles.ghostBtn} ${item.completed ? styles.ghostBtnDone : ""}`}
          onClick={onToggle}
        >
          <span className={styles.checkDot} aria-hidden="true">
            {item.completed ? <i className="fa-solid fa-check"></i> : null}
          </span>
          {item.completed ? "تم التسليم" : "تأكيد التسليم"}
        </button>
        <button type="button" className={styles.primaryBtn} onClick={onDetails}>
          عرض التفاصيل
        </button>
      </div>
    </article>
  );
}

function Drawer({ item, onClose, onToggle, onNoteChange }) {
  const status = statusMeta(item.urgency);

  return (
    <div className={styles.drawerRoot}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="إغلاق التفاصيل"
        onClick={onClose}
      ></button>
      <aside className={styles.drawer} role="dialog" aria-modal="true">
        <div className={styles.sheetHandle} aria-hidden="true"></div>
        <div className={styles.drawerHead}>
          <div className={styles.cardTags}>
            <span>{item.course.label}</span>
            <span className={`${styles.statusTag} ${styles[status.className]}`}>
              {status.label}
            </span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="إغلاق"
          >
            <i className="fa-regular fa-circle-xmark"></i>
          </button>
        </div>

        <h2 className={styles.drawerTitle}>{item.title}</h2>

        <div className={styles.doctor}>
          <div>
            <strong>{item.doctor}</strong>
            <p>منسق المقرر</p>
          </div>
        </div>

        <div className={styles.divider}></div>

        <section className={styles.drawerSection}>
          <h3>إرشادات ومتطلبات التسليم:</h3>
          <p>{item.instructions}</p>
          <div className={styles.textbookBox}>
            <strong>أرقام المسائل والصفحات المحددة:</strong>
            <p>{item.textbook}</p>
          </div>
        </section>

        <div className={styles.divider}></div>

        <section className={styles.drawerSection}>
          <h3>مكان وموعد التسليم الرسمي:</h3>
          <ul className={styles.metaList}>
            <li>
              <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
              <p>{item.venue}</p>
            </li>
            <li>
              <i className="fa-regular fa-clock" aria-hidden="true"></i>
              <p>الفترة: {item.timeWindow}</p>
            </li>
            <li>
              <i className="fa-regular fa-calendar" aria-hidden="true"></i>
              <p>الموعد: {formatDueDate(item.deadline)}</p>
            </li>
          </ul>
        </section>

        <div className={styles.divider}></div>

        <section className={styles.drawerSection}>
          <h3>ملاحظاتي الشخصية:</h3>
          <textarea
            className={styles.noteArea}
            rows={4}
            value={item.note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder="أضف ملاحظة تذكيرية عن تقدمك في هذا التكليف..."
          />
        </section>

        <div className={styles.drawerFooter}>
          <button
            type="button"
            className={`${styles.primaryBtn} ${styles.fullBtn} ${item.completed ? styles.successBtn : ""}`}
            onClick={onToggle}
          >
            {item.completed ? "إلغاء علامة التسليم" : "وضع علامة «تم التسليم»"}
          </button>
        </div>
      </aside>
    </div>
  );
}
