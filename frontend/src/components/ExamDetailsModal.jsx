import { useEffect } from "react";
import { Link } from "react-router-dom";
import { formatExamDate, formatExamTime } from "../pages/examsData";
import styles from "../css/ExamDetailsModal.module.css";

export function ExamDetailsModal({ exam, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className={styles["overlay"]} onClick={onClose}>
      <div
        className={styles["modal"]}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles["header"]}>
          <div>
            <span className={styles["code"]}>{exam.courseCode}</span>
            <h2 id="exam-modal-title" className={styles["title"]}>
              {exam.courseName}
            </h2>
            <p className={styles["when"]}>
              {formatExamDate(exam.startTime)} — {formatExamTime(exam)}
            </p>
          </div>
          <button
            type="button"
            className={styles["close-btn"]}
            onClick={onClose}
            aria-label="إغلاق النافذة"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </header>

        <div className={styles["body"]}>
          <section>
            <h3 className={styles["section-title"]}>
              <i className="fa-solid fa-book-open-reader" aria-hidden="true"></i>
              الموضوعات المقررة في الامتحان
            </h3>
            <ul className={styles["topics"]}>
              {exam.topics.map((topic) => (
                <li key={topic} className={styles["topic"]}>
                  <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                  {topic}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className={styles["footer"]}>
          <Link to="/courses" className={styles["course-link"]}>
            <i className="fa-solid fa-folder-open" aria-hidden="true"></i>
            مواد ونماذج المقرر
          </Link>
          <button type="button" className={styles["done-btn"]} onClick={onClose}>
            إغلاق
          </button>
        </footer>
      </div>
    </div>
  );
}
