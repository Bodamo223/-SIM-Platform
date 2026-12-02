import styles from "../css/Footer.module.css";
export function Footer() {
  return (
    <>
      <footer className={styles["footer"]}>
        <div className={styles["wrapper"]}>
          <div
            className={`${styles["platform-description"]} ${styles["container"]}`}
          >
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
            <p>
              منصة SIM منصة إلكترونية تهدف إلى تنظيم الحياة الأكاديمية لطلاب قسم
              هندسة النظم والوسائط المتعددة، من خلال توحيد الجدول الدراسي
              والامتحانات والمهام والملخصات في مكان واحد.
            </p>
          </div>
          <div className={`${styles["services"]} ${styles["container"]}`}>
            <h2>الخدمات</h2>
            <ul className={styles["list"]}>
              <li>
                <p>الجدول الدراسي</p>
              </li>
              <li>
                <p>مركز الإمتحانات</p>
              </li>
              <li>
                <p>مهامي والتكليفات</p>
              </li>
              <li>
                <p>الملخصات</p>
              </li>
            </ul>
          </div>
          <div className={`${styles["department"]} ${styles["container"]}`}>
            <h2>القسم</h2>
            <ul className={styles["list"]}>
              <li>
                <p>التحديثات</p>
              </li>
              <li>
                <p>دليل الفرقة الأولى</p>
              </li>
              <li>
                <p>فرص التدريب</p>
              </li>
            </ul>
          </div>
          <div className={`${styles["contact"]} ${styles["container"]}`}>
            <h2>التواصل</h2>
            <ul className={styles["list"]}>
              <li>
                <p>مجموعات الواتساب الرسمية</p>
              </li>
              <li>
                <p>تابعنا على فيسبوك</p>
              </li>
              <li>
                <p>الإبلاغ عن مشكلة</p>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles["footer-bar"]}>
          <p>تصميم وتطوير: عبدالله محمد عبدالسلام</p>
          <p>© 2026 منصة SIM. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </>
  );
}
