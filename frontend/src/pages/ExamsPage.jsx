import { useEffect, useState } from "react";
import { ExamBadge } from "../components/ExamBadge";
import { ExamCard } from "../components/ExamCard";
import { ExamDetailsModal } from "../components/ExamDetailsModal";
import {
  EXAMS,
  EXAM_STATUSES,
  EXAM_TYPES,
  formatExamDate,
  formatExamTime,
  getExamStatus,
  getTimeRemaining,
} from "./examsData";
import styles from "../css/ExamsPage.module.css";

const TICK_MS = 1000;
const COUNTDOWN_UNITS = [
  { key: "days", label: "يوم" },
  { key: "hours", label: "ساعة" },
  { key: "minutes", label: "دقيقة" },
  { key: "seconds", label: "ثانية" },
];
const STATUS_FILTERS = [
  { id: "all", label: "كل الحالات" },
  { id: "upcoming", label: "القادمة" },
  { id: "completed", label: "المكتملة" },
];
const TYPE_FILTERS = [{ id: "all", label: "الكل" }].concat(
  Object.entries(EXAM_TYPES).map(([id, { label }]) => ({ id, label })),
);

const pad = (value) => String(value).padStart(2, "0");

export function ExamsPage() {
  const [now, setNow] = useState();
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("cards");
  const [selectedExam, setSelectedExam] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const examsWithStatus = EXAMS.map((exam) => ({
    exam,
    status: getExamStatus(exam, now),
  })).sort((a, b) => new Date(a.exam.startTime) - new Date(b.exam.startTime));

  const upcoming = examsWithStatus.filter(
    ({ status }) => status !== "completed",
  );
  const completed = examsWithStatus.filter(
    ({ status }) => status === "completed",
  );
  const nextExam = upcoming[0]?.exam ?? null;

  const query = search.trim().toLowerCase();
  const visibleExams = examsWithStatus.filter(({ exam, status }) => {
    const matchesType = typeFilter === "all" || exam.type === typeFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "completed") === (status === "completed");
    const matchesSearch =
      !query ||
      [exam.courseName, exam.courseCode, exam.hall].some((field) =>
        field.toLowerCase().includes(query),
      );
    return matchesType && matchesStatus && matchesSearch;
  });

  const countOfType = (id) =>
    id === "all"
      ? EXAMS.length
      : EXAMS.filter((exam) => exam.type === id).length;

  const resetFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setSearch("");
  };

  const countdown = nextExam && getTimeRemaining(nextExam.startTime, now);

  const kpis = [
    {
      icon: "fa-clipboard-check",
      tone: "primary",
      label: "إجمالي الامتحانات المسجلة",
      hint: "مقررات بالفصل الحالي",
      value: EXAMS.length,
    },
    {
      icon: "fa-hourglass-half",
      tone: "secondary",
      label: "امتحانات قادمة مجدولة",
      hint: "لم تُعقد بعد",
      value: upcoming.length,
    },
    {
      icon: "fa-circle-check",
      tone: "success",
      label: "امتحانات مكتملة",
      hint: "اختبارات منتهية",
      value: completed.length,
    },
  ];

  return (
    <div className={styles["page"]}>
      <div className={styles["container"]}>
        <header className={styles["page-header"]}>
          <h1 className={styles["page-title"]}>مركز الامتحانات</h1>
          <p className={styles["page-subtitle"]}>
            جدول الاختبارات ومواعيد القاعات للفصل الدراسي الحالي
          </p>
        </header>

        {nextExam && (
          <section className={styles["hero"]} aria-label="الامتحان القادم">
            <div className={styles["hero-info"]}>
              <div className={styles["hero-badges"]}>
                <span className={styles["hero-live"]}>
                  <span className={styles["live-dot"]}></span>
                  الامتحان الأقرب القادم
                </span>
              </div>

              <div className={styles["hero-header"]}>
                <h2 className={styles["hero-title"]}>{nextExam.courseName}</h2>
                <span className={styles["hero-code"]}>
                  {nextExam.courseCode}
                </span>
              </div>

              <ul className={styles["hero-chips"]}>
                <li className={styles["hero-chip"]}>
                  <i
                    className="fa-solid fa-location-dot"
                    aria-hidden="true"
                  ></i>
                  {nextExam.hall}
                </li>
                <li className={styles["hero-chip"]}>
                  <i
                    className="fa-solid fa-calendar-day"
                    aria-hidden="true"
                  ></i>
                  {formatExamDate(nextExam.startTime)}
                </li>
                <li className={styles["hero-chip"]}>
                  <i className="fa-solid fa-clock" aria-hidden="true"></i>
                  {formatExamTime(nextExam)}
                </li>
              </ul>

              <div className={styles["hero-actions"]}>
                <button
                  type="button"
                  className={styles["primary-btn"]}
                  onClick={() => setSelectedExam(nextExam)}
                >
                  عرض تفاصيل ومواضيع الامتحان المقررة
                  <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            <div className={styles["countdown-card"]}>
              <p className={styles["countdown-title"]}>
                <i
                  className="fa-solid fa-hourglass-half"
                  aria-hidden="true"
                ></i>
                الزمن المتبقي حتى بدء الاختبار
              </p>
              <div className={styles["countdown"]} role="timer">
                {COUNTDOWN_UNITS.map(({ key, label }) => (
                  <div key={key} className={styles["countdown-unit"]}>
                    <span className={styles["countdown-digits"]}>
                      {pad(countdown[key])}
                    </span>
                    <span className={styles["countdown-label"]}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className={styles["kpis"]} aria-label="إحصائيات الامتحانات">
          {kpis.map(({ icon, tone, label, value }) => (
            <article key={label} className={styles["kpi"]}>
              <div className={styles["kpi-body"]}>
                <span className={styles["kpi-label"]}>{label}</span>
                <div className={styles["kpi-row"]}>
                  <strong className={styles["kpi-value"]}>{value}</strong>
                  <h3>إمتحانات</h3>
                </div>
              </div>
              <div
                className={`${styles["kpi-icon"]} ${styles[`tone-${tone}`]}`}
              >
                <i className={`fa-solid ${icon}`} aria-hidden="true"></i>
              </div>
            </article>
          ))}
        </section>

        <section className={styles["toolbar"]} aria-label="البحث والتصفية">
          <div className={styles["tabs"]}>
            {TYPE_FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`${styles["tab"]} ${
                  typeFilter === id ? styles["tab-active"] : ""
                }`}
                aria-pressed={typeFilter === id}
                onClick={() => setTypeFilter(id)}
              >
                {label} ({countOfType(id)})
              </button>
            ))}
          </div>

          <div className={styles["controls"]}>
            <div className={styles["search"]}>
              <i
                className="fa-solid fa-magnifying-glass"
                aria-hidden="true"
              ></i>
              <input
                type="search"
                className={styles["search-input"]}
                placeholder="ابحث باسم المقرر أو مكان الإمتحان"
                aria-label="بحث في الامتحانات"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className={styles["select"]}
              aria-label="تصفية حسب الحالة"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              {STATUS_FILTERS.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>

            <div
              className={styles["view-toggle"]}
              role="group"
              aria-label="طريقة العرض"
            >
              {[
                { id: "cards", icon: "fa-grip", label: "عرض البطاقات" },
                { id: "table", icon: "fa-table-list", label: "عرض الجدول" },
              ].map(({ id, icon, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles["view-btn"]} ${
                    viewMode === id ? styles["view-btn-active"] : ""
                  }`}
                  aria-label={label}
                  aria-pressed={viewMode === id}
                  onClick={() => setViewMode(id)}
                >
                  <i className={`fa-solid ${icon}`} aria-hidden="true"></i>
                </button>
              ))}
            </div>
          </div>
        </section>

        {visibleExams.length === 0 && (
          <div className={styles["empty"]}>
            <i className="fa-solid fa-inbox" aria-hidden="true"></i>
            <h2 className={styles["empty-title"]}>لا توجد امتحانات مطابقة</h2>
            <p>لم نجد أي اختبار يطابق البحث أو التصفية الحالية.</p>
            <button
              type="button"
              className={styles["primary-btn"]}
              onClick={resetFilters}
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        )}

        {visibleExams.length > 0 && viewMode === "cards" && (
          <div className={styles["cards"]}>
            {visibleExams.map(({ exam, status }) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                status={status}
                onOpenDetails={setSelectedExam}
              />
            ))}
          </div>
        )}

        {visibleExams.length > 0 && viewMode === "table" && (
          <div className={styles["table-wrapper"]}>
            <table className={styles["table"]}>
              <thead>
                <tr>
                  <th>المقرر</th>
                  <th>النوع</th>
                  <th>الموعد</th>
                  <th>القاعة</th>
                  <th>الدرجة</th>
                  <th>الحالة</th>
                  <th>
                    <span className={styles["sr-only"]}>تفاصيل</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleExams.map(({ exam, status }) => (
                  <tr key={exam.id}>
                    <td>
                      <span className={styles["table-code"]}>
                        {exam.courseCode}
                      </span>
                      <span className={styles["table-name"]}>
                        {exam.courseName}
                      </span>
                    </td>
                    <td>
                      <ExamBadge {...EXAM_TYPES[exam.type]} />
                    </td>
                    <td>
                      <span className={styles["table-name"]}>
                        {formatExamDate(exam.startTime)}
                      </span>
                      <span className={styles["table-sub"]}>
                        {formatExamTime(exam)}
                      </span>
                    </td>
                    <td>{exam.hall}</td>
                    <td>{exam.marks} درجة</td>
                    <td>
                      <ExamBadge {...EXAM_STATUSES[status]} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles["table-btn"]}
                        onClick={() => setSelectedExam(exam)}
                      >
                        التفاصيل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedExam && (
        <ExamDetailsModal
          exam={selectedExam}
          onClose={() => setSelectedExam(null)}
        />
      )}
    </div>
  );
}
