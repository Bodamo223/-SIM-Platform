import { ExamBadge } from "./ExamBadge";
import { EXAM_STATUSES, EXAM_TYPES, formatExamDate, formatExamTime } from "../pages/examsData";
import styles from "../css/ExamCard.module.css";

export function ExamCard({ exam, status, onOpenDetails }) {
  const type = EXAM_TYPES[exam.type];
  const rows = [
    { icon: "fa-calendar-day", text: formatExamDate(exam.startTime) },
    { icon: "fa-clock", text: formatExamTime(exam) },
    { icon: "fa-location-dot", text: exam.hall },
  ];

  return (
    <article className={styles["card"]}>
      <header className={styles["card-header"]}>
        <div className={styles["badges"]}>
          <ExamBadge {...EXAM_STATUSES[status]} />
          <ExamBadge {...type} />
        </div>
        <div className={styles["code-box"]}>
          <span className={styles["code"]}>{exam.courseCode}</span>
        </div>
      </header>

      <h3 className={styles["title"]}>{exam.courseName}</h3>

      <ul className={styles["rows"]}>
        {rows.map(({ icon, text }) => (
          <li key={icon} className={styles["row"]}>
            <i className={`fa-solid ${icon}`} aria-hidden="true"></i>
            <span>{text}</span>
          </li>
        ))}
      </ul>

      <footer className={styles["card-footer"]}>
        <button
          type="button"
          className={styles["details-btn"]}
          onClick={() => onOpenDetails(exam)}
        >
          <i className="fa-solid fa-book-open" aria-hidden="true"></i>
          التفاصيل والمقرر
        </button>
        <div className={styles["marks"]}>
          <span className={styles["marks-label"]}>الدرجة المقررة</span>
          <strong className={styles["marks-value"]}>
            {exam.marks} درجة
          </strong>
        </div>
      </footer>
    </article>
  );
}
