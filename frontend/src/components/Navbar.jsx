import styles from "../css/Navbar.module.css";
import { Link, NavLink } from "react-router-dom";
import { useDarkMode } from "../hooks/useDarkMode";

export function Navbar() {
  const [isDark, toggleDarkMode] = useDarkMode();

  return (
    <nav>
      <div className={styles["logo-container"]}>
        <svg
          width="38"
          height="38"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"
            stroke="var(--color-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"
            stroke="var(--color-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 10v6"
            stroke="var(--color-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className={styles["logo-text"]}>
          <strong>SIM</strong>
          <span>SOFTWARE INDUSTRY & MULTIMEDIA</span>
        </div>
      </div>

      <ul className={styles["links"]}>
        <li>
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            الرئيسية
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/schedule"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            الجدول الدراسي
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/courses"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            المواد الدراسية
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/assignments"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            المهام والتكليفات
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/exams"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            مركز الإمتحانات
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              isActive ? styles["active-link"] : styles["link"]
            }
          >
            مشاريع المواد
          </NavLink>
        </li>
      </ul>

      <div className={styles["nav-actions"]}>
        <div className={styles["dark-mode-btn"]}>
          <button
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            className={styles["theme-toggle"]}
          >
            <svg
              className={`${styles.icon} ${styles.sun} ${
                isDark ? styles["visible-icon"] : styles["hidden-icon"]
              }`}
              viewBox="0 0 24 24"
              fill="yellow"
            >
              <circle cx="12" cy="12" r="5" />
              <rect x="11" y="1" width="2" height="3.5" rx="1" />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(45 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(90 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(135 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(180 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(225 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(270 12 12)"
              />
              <rect
                x="11"
                y="1"
                width="2"
                height="3.5"
                rx="1"
                transform="rotate(315 12 12)"
              />
            </svg>

            <svg
              className={`${styles.icon} ${styles.moon} ${
                isDark ? styles["hidden-icon"] : styles["visible-icon"]
              }`}
              viewBox="0 0 24 24"
              fill="darkblue"
            >
              <path d="M21.75 15.5A9.75 9.75 0 0 1 8.5 2.25A10.25 10.25 0 1 0 21.75 15.5Z" />
            </svg>
          </button>
        </div>
        <Link to="/login" className={styles["login"]}>
          تسجيل الدخول
        </Link>
      </div>
    </nav>
  );
}
