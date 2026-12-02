import styles from "../css/ExamBadge.module.css";

export function ExamBadge({ label, tone }) {
  return (
    <span className={`${styles["badge"]} ${styles[`badge-${tone}`]}`}>
      {label}
    </span>
  );
}
