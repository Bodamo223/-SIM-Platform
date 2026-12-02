import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import styles from "../css/CoursesPage.module.css";

const SLIDE_OFFSET_PX = 30;
const ENTER_DURATION_S = 0.28;
const EXIT_DURATION_S = 0.18;
const STEP_EASE = "easeOut";

const getSlideOffset = (direction, shouldReduceMotion) =>
  shouldReduceMotion ? 0 : direction * SLIDE_OFFSET_PX;

const tabVariants = {
  initial: ({ direction, shouldReduceMotion }) => ({
    opacity: 0,
    x: getSlideOffset(direction, shouldReduceMotion),
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: ENTER_DURATION_S, ease: STEP_EASE },
  },
  exit: ({ direction, shouldReduceMotion }) => ({
    opacity: 0,
    x: -getSlideOffset(direction, shouldReduceMotion),
    transition: { duration: EXIT_DURATION_S, ease: STEP_EASE },
  }),
};


const METRICS_DATA = [
  {
    id: "metric-courses",
    title: "المقررات المسجلة",
    count: "5",
    unit: "مقررات",
    icon: "fa-solid fa-book-bookmark",
  },
  {
    id: "metric-hours",
    title: "إجمالي الساعات",
    count: "15",
    unit: "ساعة معتمدة",
    icon: "fa-solid fa-clock",
  },
  {
    id: "metric-lectures",
    title: "المحاضرات المتاحة",
    count: "58",
    unit: "محاضرة ",
    icon: "fa-solid fa-person-chalkboard",
  },
  {
    id: "metric-sheets",
    title: "شيتات السكاشن",
    count: "36",
    unit: "شيت",
    icon: "fa-solid fa-file-lines",
  },
];

const CATEGORIES = [
  "الكل",
  "متطلبات التخصص",
  "متطلبات الكلية",
  "متطلبات الجامعة",
];

const COURSES_DATA = [
  {
    id: "cs-4170206",
    code: "CS-4170206",
    title: "تراكيب البيانات والخوارزميات (Data Structures & Algorithms)",
    category: "متطلب تخصص إجباري",
    categoryType: "متطلبات التخصص",
    creditHours: 3,
    icon: "fa-solid fa-network-wired",
    lecturesCount: 12,
    sheetsCount: 8,
    lectures: [
      {
        id: "ds-lec-4",
        badge: "محاضرة 04",
        title:
          "Binary Search Trees & AVL Trees (أشجار البحث الثنائية المتوازنة)",
        week: "الأسبوع الرابع",
        date: "18 مارس 2027",
        fileSize: "4.2 MB",
      },
      {
        id: "ds-lec-3",
        badge: "محاضرة 03",
        title:
          "Stacks & Queues Applications (تطبيقات الطوابير والمكدسات البرمجية)",
        week: "الأسبوع الثالث",
        date: "11 مارس 2027",
        fileSize: "3.8 MB",
      },
      {
        id: "ds-lec-2",
        badge: "محاضرة 02",
        title:
          "Linked Lists: Singly & Doubly Linked (القوائم المترابطة الأحادية والمزدوجة)",
        week: "الأسبوع الثاني",
        date: "4 مارس 2027",
        fileSize: "5.1 MB",
      },
      {
        id: "ds-lec-1",
        badge: "محاضرة 01",
        title:
          "Introduction to Algorithms Complexity & Big-O Notation (تحليل تعقيد الخوارزميات)",
        week: "الأسبوع الأول",
        date: "25 فبراير 2027",
        fileSize: "2.9 MB",
      },
    ],
    sheets: [
      {
        id: "ds-sheet-4",
        badge: "شيت 04",
        title:
          "Tree Traversals & AVL Rotation Exercises (تمارين أشجار AVL والتوازن)",
        week: "الأسبوع الرابع",
        date: "20 مارس 2027",
        fileSize: "2.1 MB",
      },
      {
        id: "ds-sheet-3",
        badge: "شيت 03",
        title:
          "Stack & Queue Practice Problems (تمارين المكدس ورتل الانتظار البرمجية)",
        week: "الأسبوع الثالث",
        date: "13 مارس 2027",
        fileSize: "1.9 MB",
      },
      {
        id: "ds-sheet-2",
        badge: "شيت 02",
        title:
          "C++ Pointer & Dynamic Memory Labs (تطبيقات المؤشرات والذاكرة الديناميكية)",
        week: "الأسبوع الثاني",
        date: "6 مارس 2027",
        fileSize: "2.4 MB",
      },
      {
        id: "ds-sheet-1",
        badge: "شيت 01",
        title:
          "Algorithm Complexity Worksheets (أوراق عمل قياس التعقيد الحسابي)",
        week: "الأسبوع الأول",
        date: "27 فبراير 2027",
        fileSize: "1.5 MB",
      },
    ],
  },
  {
    id: "is-4170288",
    code: "IS-4170288",
    title: "نظم إدارة قواعد البيانات (Database Management Systems)",
    category: "متطلب تخصص إجباري",
    categoryType: "متطلبات التخصص",
    creditHours: 3,
    icon: "fa-solid fa-database",
    lecturesCount: 10,
    sheetsCount: 6,
    lectures: [
      {
        id: "db-lec-2",
        badge: "محاضرة 02",
        title:
          "Relational Algebra & SQL Query Optimization (الجبر العلائقي وتحسين استعلامات SQL)",
        week: "الأسبوع الثاني",
        date: "5 مارس 2027",
        fileSize: "3.7 MB",
      },
      {
        id: "db-lec-1",
        badge: "محاضرة 01",
        title:
          "Database Models & Relational Concepts (نماذج قواعد البيانات والمفاهيم العلائقية)",
        week: "الأسبوع الأول",
        date: "26 فبراير 2027",
        fileSize: "3.1 MB",
      },
    ],
    sheets: [
      {
        id: "db-sheet-1",
        badge: "شيت 01",
        title:
          "ERD Design & Schema Normalization (تصميم مخططات ERD ومستويات التسوية)",
        week: "الأسبوع الأول",
        date: "28 فبراير 2027",
        fileSize: "2.0 MB",
      },
    ],
  },
  {
    id: "se-4170301",
    code: "SE-4170301",
    title: "هندسة البرمجيات المتقدمة (Advanced Software Engineering)",
    category: "متطلب تخصص إجباري",
    categoryType: "متطلبات التخصص",
    creditHours: 3,
    icon: "fa-solid fa-laptop-code",
    lecturesCount: 14,
    sheetsCount: 9,
    lectures: [
      {
        id: "se-lec-2",
        badge: "محاضرة 02",
        title:
          "Software Architecture Patterns & Microservices (أنماط المعمارية البرمجية)",
        week: "الأسبوع الثاني",
        date: "3 مارس 2027",
        fileSize: "4.5 MB",
      },
      {
        id: "se-lec-1",
        badge: "محاضرة 01",
        title:
          "Agile Methodologies & Scrum Framework (منهجيات أجايل وإطار سكرام)",
        week: "الأسبوع الأول",
        date: "24 فبراير 2027",
        fileSize: "3.3 MB",
      },
    ],
    sheets: [
      {
        id: "se-sheet-1",
        badge: "شيت 01",
        title:
          "Sprint Planning & User Stories Formulation (تخطيط السبرنت وصياغة قصص المستخدم)",
        week: "الأسبوع الأول",
        date: "27 فبراير 2027",
        fileSize: "1.8 MB",
      },
    ],
  },
  {
    id: "bs-4110184",
    code: "BS-4110184",
    title: "الاحتمالات والإحصاء التطبيقي (Probability & Applied Statistics)",
    category: "متطلب كلية",
    categoryType: "متطلبات الكلية",
    creditHours: 3,
    icon: "fa-solid fa-chart-pie",
    lecturesCount: 11,
    sheetsCount: 8,
    lectures: [
      {
        id: "bs-lec-2",
        badge: "محاضرة 02",
        title:
          "Random Variables & Probability Distributions (المتغيرات العشوائية والتوزيعات الاحتمالية)",
        week: "الأسبوع الثاني",
        date: "2 مارس 2027",
        fileSize: "3.0 MB",
      },
      {
        id: "bs-lec-1",
        badge: "محاضرة 01",
        title:
          "Descriptive Statistics & Combinatorics (الإحصاء الوصفي وقوانين التباديل والتوافيق)",
        week: "الأسبوع الأول",
        date: "23 فبراير 2027",
        fileSize: "2.7 MB",
      },
    ],
    sheets: [
      {
        id: "bs-sheet-1",
        badge: "شيت 01",
        title:
          "Statistical Analysis Problems (مسائل التحليل الإحصائي والتوزيعات)",
        week: "الأسبوع الأول",
        date: "26 فبراير 2027",
        fileSize: "1.9 MB",
      },
    ],
  },
  {
    id: "cs-4170208",
    code: "CS-4170208",
    title: "نظم الوسائط المتعددة (Multimedia Systems)",
    category: "متطلب تخصص إجباري",
    categoryType: "متطلبات التخصص",
    creditHours: 3,
    icon: "fa-solid fa-photo-film",
    lecturesCount: 11,
    sheetsCount: 5,
    lectures: [
      {
        id: "mm-lec-2",
        badge: "محاضرة 02",
        title:
          "Lossless & Lossy Compression Techniques (تقنيات ضغط البيانات الرقمية)",
        week: "الأسبوع الثاني",
        date: "1 مارس 2027",
        fileSize: "4.8 MB",
      },
      {
        id: "mm-lec-1",
        badge: "محاضرة 01",
        title:
          "Introduction to Digital Media Representation (تمثيل الوسائط الرقمية والصوت والصورة)",
        week: "الأسبوع الأول",
        date: "22 فبراير 2027",
        fileSize: "3.6 MB",
      },
    ],
    sheets: [
      {
        id: "mm-sheet-1",
        badge: "شيت 01",
        title:
          "Image Processing & Sampling Lab (تطبيقات معالجة الصور الرقمية والترميز)",
        week: "الأسبوع الأول",
        date: "25 فبراير 2027",
        fileSize: "2.3 MB",
      },
    ],
  },
];

export function CoursesPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [expandedCourseIds, setExpandedCourseIds] = useState(
    () => new Set(),
  );
  const [courseTabs, setCourseTabs] = useState({
    "cs-4170206": "lectures",
    "is-4170288": "lectures",
    "se-4170301": "lectures",
    "bs-4110184": "lectures",
    "cs-4170208": "lectures",
  });
  const [tabDirections, setTabDirections] = useState({});

  const toggleCourseExpand = (courseId) => {
    setExpandedCourseIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) {
        next.delete(courseId);
      } else {
        next.add(courseId);
      }
      return next;
    });
  };

  const handleTabChange = (courseId, nextTab) => {
    const currentTab = courseTabs[courseId] || "lectures";
    if (currentTab === nextTab) return;
    const direction = nextTab === "sheets" ? 1 : -1;
    setTabDirections((prev) => ({ ...prev, [courseId]: direction }));
    setCourseTabs((prev) => ({
      ...prev,
      [courseId]: nextTab,
    }));
  };

  const filteredCourses = COURSES_DATA.filter((course) => {
    const matchesCategory =
      activeCategory === "الكل" || course.categoryType === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.code.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={styles["courses-page"]}>
      <div className={styles["container"]}>
        {/* Header Section */}
        <header className={styles["header-section"]}>
          <div className={styles["top-bar"]}>
            <div className={styles["header-info"]}>
              <div className={styles["title-row"]}>
                <h1 className={styles["page-title"]}>المواد الدراسية</h1>
                
              </div>
              <p className={styles["header-desc"]}>
                استعراض المحاضرات الدراسية والسكاشن، والملفات التعليمية لجميع
                المقررات المسجلة
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className={styles["metrics-grid"]}>
            {METRICS_DATA.map((metric) => (
              <div key={metric.id} className={styles["metric-card"]}>
                <div className={styles["metric-content"]}>
                  <span className={styles["metric-label"]}>{metric.title}</span>
                  <div className={styles["metric-value-row"]}>
                    <span className={styles["metric-number"]}>
                      {metric.count}
                    </span>
                    <span className={styles["metric-unit"]}>{metric.unit}</span>
                  </div>
                </div>
                <div className={styles["metric-icon-wrap"]}>
                  <i className={metric.icon}></i>
                </div>
              </div>
            ))}
          </div>

          {/* Filters & Search Toolbar */}
          <div className={styles["toolbar"]}>
            <div className={styles["search-box"]}>
              <i
                className={`fa-solid fa-magnifying-glass ${styles["search-icon"]}`}
              ></i>
              <input
                type="text"
                className={styles["search-input"]}
                placeholder="ابحث باسم المادة أو كود المقرر..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className={styles["filter-pills"]}>
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                const pillClass = `${styles["pill-btn"]} ${
                  isActive ? styles["pill-btn-active"] : ""
                }`;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={pillClass}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Course Cards Accordion Stack */}
        <main className={styles["courses-stack"]}>
          {filteredCourses.length === 0 ? (
            <div className={styles["empty-state"]}>
              <i className="fa-regular fa-folder-open"></i>
              <p>لا توجد مقررات تطابق عملية البحث الحالية.</p>
            </div>
          ) : (
            filteredCourses.map((course) => {
              const isExpanded = expandedCourseIds.has(course.id);
              const activeTab = courseTabs[course.id] || "lectures";
              const currentMaterials =
                activeTab === "lectures" ? course.lectures : course.sheets;

              return (
                <article
                  key={course.id}
                  className={`${styles["course-card"]} ${
                    isExpanded ? styles["course-card-expanded"] : ""
                  }`}
                >
                  {/* Card Header (Toggle Trigger) */}
                  <div
                    className={styles["card-header"]}
                    onClick={() => toggleCourseExpand(course.id)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleCourseExpand(course.id);
                      }
                    }}
                  >
                    <div className={styles["course-title-side"]}>
                      <div className={styles["course-meta-text"]}>
                        <div className={styles["course-name-row"]}>
                          <h2 className={styles["course-name"]}>
                            {course.title}
                          </h2>
                          <span className={styles["course-code-tag"]}>
                            {course.code}
                          </span>
                        </div>
                        <div className={styles["course-subtags"]}>
                          <span className={styles["course-type-badge"]}>
                            {course.category}
                          </span>
                          <span className={styles["bullet-separator"]}>•</span>
                          <span className={styles["course-hours-badge"]}>
                            {course.creditHours} ساعات معتمدة
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles["card-trigger-side"]}>
                      <span className={styles["materials-summary-pill"]}>
                        {course.lecturesCount} محاضرة • {course.sheetsCount}{" "}
                        شيتات
                      </span>
                      <div
                        className={`${styles["toggle-arrow-btn"]} ${
                          isExpanded ? styles["arrow-rotated"] : ""
                        }`}
                        aria-label={isExpanded ? "طي المقرر" : "فتح المقرر"}
                      >
                        <i className="fa-solid fa-chevron-down"></i>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content Area with Smooth Accordion & Tab Slider */}
                  <div
                    className={`${styles["accordion-content-wrap"]} ${
                      isExpanded ? styles["accordion-open"] : ""
                    }`}
                  >
                    <div className={styles["accordion-inner"]}>
                      <div className={styles["expanded-workspace"]}>
                        {/* Segmented Tab Switcher */}
                        <div className={styles["tab-switcher"]}>
                          <button
                            type="button"
                            className={`${styles["tab-btn"]} ${
                              activeTab === "lectures"
                                ? styles["tab-btn-active"]
                                : ""
                            }`}
                            onClick={() =>
                              handleTabChange(course.id, "lectures")
                            }
                          >
                            <i className="fa-solid fa-book-open"></i>
                            <span>المحاضرات</span>
                          </button>
                          <button
                            type="button"
                            className={`${styles["tab-btn"]} ${
                              activeTab === "sheets"
                                ? styles["tab-btn-active"]
                                : ""
                            }`}
                            onClick={() =>
                              handleTabChange(course.id, "sheets")
                            }
                          >
                            <i className="fa-solid fa-file-code"></i>
                            <span>السكاشن والشيتات</span>
                          </button>
                        </div>

                        {/* Smooth Slider Materials Grid */}
                        <AnimatePresence
                          mode="wait"
                          custom={{
                            direction: tabDirections[course.id] || 1,
                            shouldReduceMotion,
                          }}
                        >
                          <motion.div
                            key={`${course.id}-${activeTab}`}
                            custom={{
                              direction: tabDirections[course.id] || 1,
                              shouldReduceMotion,
                            }}
                            variants={tabVariants}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className={styles["materials-grid"]}
                          >
                            {currentMaterials.map((item) => (
                              <div
                                key={item.id}
                                className={styles["material-item-card"]}
                              >
                                <div className={styles["material-top-row"]}>
                                  <div
                                    className={styles["material-file-meta"]}
                                  >
                                    <i className="fa-solid fa-file-pdf"></i>
                                    <span>{item.fileSize}</span>
                                  </div>
                                  <span className={styles["material-tag"]}>
                                    {item.badge}
                                  </span>
                                </div>

                                <h3 className={styles["material-title"]}>
                                  {item.title}
                                </h3>

                                <div className={styles["material-sub-meta"]}>
                                  <span className={styles["date-item"]}>
                                    <i className="fa-regular fa-calendar"></i>
                                    <span>{item.date}</span>
                                  </span>
                                </div>

                                <div
                                  className={styles["material-actions-row"]}
                                >
                                  <button
                                    type="button"
                                    className={styles["view-content-btn"]}
                                    onClick={() =>
                                      navigate(
                                        `/courses/${course.id}/materials/${item.id}`,
                                      )
                                    }
                                  >
                                    <span>عرض المحتوى</span>
                                  </button>
                                  <button
                                    type="button"
                                    className={styles["download-single-btn"]}
                                    aria-label="تحميل الملف"
                                    onClick={() =>
                                      alert(`جاري تحميل الملف: ${item.title}`)
                                    }
                                  >
                                    <i className="fa-solid fa-download"></i>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </main>
      </div>
    </div>
  );
}
