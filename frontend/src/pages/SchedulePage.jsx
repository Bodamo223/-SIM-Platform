import styles from "../css/SchedulePage.module.css";
export function SchedulePage() {
  return (
    <>
      <div className={styles["page"]}>
        <div className={styles["container"]}>
          <header>
            <div className={styles["heading"]}>
              <h1>الجدول الدراسي</h1>
              <p>تابع محاضراتك وساعاتك الدراسية للأسبوع الحالي</p>
            </div>
            <div className={styles["week-days"]}>
              <div className={styles["day"]}>
                <p>الجمعة</p>
              </div>
              <div className={styles["day"]}>
                <p>الخميس</p>
              </div>
              <div className={styles["day"]}>
                <p>الأربعاء</p>
              </div>
              <div className={styles["day"]}>
                <p>الثلاثاء</p>
              </div>
              <div className={styles["day"]}>
                <p>الاثنين</p>
              </div>
              <div className={styles["day"]}>
                <p>الأحد</p>
              </div>
              <div className={styles["day"]}>
                <p>السبت</p>
              </div>
            </div>
            <div className={styles["week-navigator"]}>
              <div className={styles["navigator"]}>
                <button>
                  <i
                    className="fa-solid fa-chevron-left"
                    style={{ marginRight: "8px" }}
                  ></i>
                  الاسبوع القادم
                </button>
                <div className={styles["week"]}>
                  <h3>الاسبوع الحالي</h3>
                  <p>15 سبتمبر - 21 سبتمبر 2026</p>
                </div>
                <button>
                  الاسبوع السابق
                  <i
                    className="fa-solid fa-chevron-right"
                    style={{ marginLeft: "8px" }}
                  ></i>
                </button>
              </div>
            </div>
          </header>
          <main>
            <div className={styles["search-container"]}>
              <div className={styles["input-container"]}>
                <i className="fa-solid fa-magnifying-glass"></i>
                <input type="text" placeholder="ابحث عن مادة أو دكتور" />
              </div>
              <div className={styles["results"]}>
                <p>اكتب لتبحث عن مادة أو دكتور في الأسبوع</p>
              </div>
            </div>
            <div className={styles["activities-container"]}>
              <div className={styles["header"]}>
                <h2>الثلاثاء</h2>
                <p>15 سبتمبر 2026</p>
              </div>

              <div className={styles["activities"]}>
                <div className={styles["activity"]}>
                  <div className={styles["heading"]}>
                    <span className={styles["badge"]}>محاضرة</span>
                    <h3>هندسة البرمجيات</h3>
                  </div>
                  <div className={styles["activity-details"]}>
                    <div className={styles["detail"]}>
                      <p>قاعة ٢ - مبنى الحاسب</p>
                      <span>
                        <i className="fa-solid fa-location-dot"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>د. أحمد محمد</p>
                      <span>
                        <i className="fa-solid fa-user"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>10:00 ص - 12:00 م</p>
                      <span>
                        <i className="fa-solid fa-clock"></i>
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles["activity"]}>
                  <div className={styles["heading"]}>
                    <span className={styles["badge"]}>محاضرة</span>
                    <h3>هندسة البرمجيات</h3>
                  </div>
                  <div className={styles["activity-details"]}>
                    <div className={styles["detail"]}>
                      <p>قاعة ٢ - مبنى الحاسب</p>
                      <span>
                        <i className="fa-solid fa-location-dot"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>د. أحمد محمد</p>
                      <span>
                        <i className="fa-solid fa-user"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>10:00 ص - 12:00 م</p>
                      <span>
                        <i className="fa-solid fa-clock"></i>
                      </span>
                    </div>
                  </div>
                </div>
                <div className={styles["activity"]}>
                  <div className={styles["heading"]}>
                    <span className={styles["badge"]}>محاضرة</span>
                    <h3>برمجة</h3>
                  </div>
                  <div className={styles["activity-details"]}>
                    <div className={styles["detail"]}>
                      <p>قاعة ٢ - مبنى الحاسب</p>
                      <span>
                        <i className="fa-solid fa-location-dot"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>د. أحمد محمد</p>
                      <span>
                        <i className="fa-solid fa-user"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>10:00 ص - 12:00 م</p>
                      <span>
                        <i className="fa-solid fa-clock"></i>
                      </span>
                    </div>
                  </div>
                </div>
                <div className={styles["activity"]}>
                  <div className={styles["heading"]}>
                    <span className={styles["badge"]}>سكشن</span>
                    <h3>قواعد البيانات</h3>
                  </div>
                  <div className={styles["activity-details"]}>
                    <div className={styles["detail"]}>
                      <p>قاعة ٢ - مبنى الحاسب</p>
                      <span>
                        <i className="fa-solid fa-location-dot"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>د. أحمد محمد</p>
                      <span>
                        <i className="fa-solid fa-user"></i>
                      </span>
                    </div>
                    <div className={styles["detail"]}>
                      <p>10:00 ص - 12:00 م</p>
                      <span>
                        <i className="fa-solid fa-clock"></i>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles["day-summary-container"]}>
              <h2>ملخص اليوم</h2>
              <div className={styles["row"]}>
                <span>2</span>
                <p>عدد المحاضرات</p>
              </div>
              <div className={styles["row"]}>
                <span>1</span>
                <p>عدد السكاشن</p>
              </div>
              <div className={styles["row"]}>
                <span>ساعات 6</span>
                <p>إجمالي ساعات الدراسة</p>
              </div>
              <div className={styles["row"]}>
                <span>8:00 ص</span>
                <p>أول محاضرة</p>
              </div>
              <div className={styles["row"]}>
                <span>4:00 م</span>
                <p>آخر محاضرة</p>
              </div>
              <div className={styles["next-lecture"]}>
                <div className={styles["heading"]}>
                  <p>المحاضرة القادمة</p>
                  <i class="fa-regular fa-bell"></i>
                </div>
                <h3>برمجة</h3>
                <p>10:00 ص - قاعة 2 - د. عبدالله محمد</p>
                <p className={styles["timer"]}>بعد 35 دقيقة</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
