import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "../css/StudentProfilePage.module.css";
import defaultAvatar from "../assets/Abdallah Picture.jpg";

const INITIAL_STUDENT_DATA = {
  name: "عبدالله محمد عبدالسلام محمد",
  email: "abdallahmo229@gmail.com",
  phone: "+20 101 234 5678",
  academicId: "20263021236",
  academicLevel: "الفرقة الثانية",
  group: "G8",
  department:
    "برنامج صناعة البرمجيات والوسائط المتعددة (Software Industry & Multimedia)",
  joinDate: "10/12/2026",
  currentSemesterHours: 15,
};

const REGISTERED_COURSES = [
  {
    code: "CS311",
    title: "هياكل البيانات والخوارزميات المتقدمة",
    instructor: "د. محمد عبد المنعم",
    hours: "3 ساعات معتمدة",
    isAvailable: true,
  },
  {
    code: "IS320",
    title: "تصميم وإدارة قواعد البيانات",
    instructor: "أ.د. سلوى عبد الفتاح",
    hours: "3 ساعات معتمدة",
    isAvailable: true,
  },
  {
    code: "SE305",
    title: "هندسة البرمجيات وتحليل النظم",
    instructor: "د. طارق الحفناوي",
    hours: "3 ساعات معتمدة",
    isAvailable: true,
  },
  {
    code: "MM302",
    title: "تفاعل الإنسان والحاسوب وتصميم الواجهات (HCI)",
    instructor: "د. مروة الشاذلي",
    hours: "3 ساعات معتمدة",
    isAvailable: true,
  },
  {
    code: "CS399",
    title: "مشروع البرمجيات التمهيدي",
    instructor: "لجنة مشاريع SIM المشتركة",
    hours: "3 ساعات معتمدة",
    isAvailable: false,
    isPending: true,
  },
];

export function StudentProfilePage() {
  const [studentData, setStudentData] = useState(INITIAL_STUDENT_DATA);
  const [isOwner, setIsOwner] = useState(true);
  const [formData, setFormData] = useState({
    name: studentData.name,
    email: studentData.email,
    phone: studentData.phone,
  });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  useEffect(() => {
    if (!isImageModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsImageModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isImageModalOpen]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setStudentData((prev) => ({
      ...prev,
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
    }));
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className={styles["page"]}>
      <div className={styles["student-profile-page"]}>
        {/* SECTION ONE: Profile Header Card */}
        <section className={styles["profile-header-card"]}>
          <div className={styles["header-right-side"]}>
            <div className={styles["avatar-wrapper"]}>
              <img
                src={defaultAvatar}
                alt="الصورة الشخصية للطالب"
                className={styles["avatar-img"]}
                onClick={() => setIsImageModalOpen(true)}
                title="اضغط لتكبير الصورة"
              />
              {isOwner && (
                <button
                  type="button"
                  className={styles["avatar-overlay-btn"]}
                  title="تغيير الصورة الشخصية"
                  aria-label="تغيير الصورة الشخصية"
                  onClick={() => setIsImageModalOpen(true)}
                >
                  <i className="fa-solid fa-camera"></i>
                </button>
              )}
            </div>

            <div className={styles["student-info-col"]}>
              <div className={styles["name-title-row"]}>
                <h1 className={styles["student-name"]}>{studentData.name}</h1>
              </div>

              <p className={styles["department-subtitle"]}>
                {studentData.department}
              </p>

              <div className={styles["student-details-row"]}>
                <span className={styles["detail-badge"]}>
                  <i
                    className={`fa-solid fa-id-card ${styles["detail-icon"]}`}
                  ></i>
                  <strong className={styles["detail-key"]}>
                    الرقم الجامعي:
                  </strong>
                  <span className={styles["detail-val"]}>
                    {studentData.academicId}
                  </span>
                </span>

                <span className={styles["detail-badge"]}>
                  <i
                    className={`fa-solid fa-phone ${styles["detail-icon"]}`}
                  ></i>
                  <strong className={styles["detail-key"]}>رقم الهاتف:</strong>
                  <span className={styles["detail-val"]}>
                    {studentData.phone}
                  </span>
                </span>

                <span className={styles["detail-badge"]}>
                  <i
                    className={`fa-solid fa-envelope ${styles["detail-icon"]}`}
                  ></i>

                  <strong className={styles["detail-key"]}>
                    البريد الإلكتروني:{" "}
                  </strong>
                  <span className={styles["detail-val"]}>
                    {studentData.email}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className={styles["header-left-wrapper"]}>
            <div className={styles["header-left-actions"]}>
              {isOwner && (
                <button type="button" className={styles["primary-action-btn"]}>
                  <i className="fa-solid fa-pen-to-square"></i>
                  <span>تعديل الملف الشخصي</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* SECTION TWO: Three Stat Cards */}
        <section className={styles["stats-cards-row"]}>
          <div className={styles["stat-card"]}>
            <div className={styles["stat-card-info"]}>
              <span className={styles["stat-card-title"]}>
                المستوى الدراسي والمجموعة
              </span>
              <p className={styles["stat-card-value"]}>
                {studentData.academicLevel}
              </p>
              <div className={styles["stat-card-sub-line"]}>
                <span>الجروب:</span>
                <span className={styles["stat-premium-tag"]}>
                  {studentData.group}
                </span>
              </div>
            </div>
            <div className={styles["stat-icon-box"]}>
              <i className="fa-solid fa-user-graduate"></i>
            </div>
          </div>

          <div className={styles["stat-card"]}>
            <div className={styles["stat-card-info"]}>
              <span className={styles["stat-card-title"]}>
                تاريخ الانضمام إلى SIM
              </span>
              <p className={styles["stat-card-value"]}>
                {studentData.joinDate}
              </p>
              <div className={styles["stat-card-sub-line"]}>
                <span className={styles["stat-sub-text"]}>10 ديسمبر 2026</span>
              </div>
            </div>
            <div className={styles["stat-icon-box"]}>
              <i className="fa-solid fa-calendar-check"></i>
            </div>
          </div>

          <div className={styles["stat-card"]}>
            <div className={styles["stat-card-info"]}>
              <span className={styles["stat-card-title"]}>
                المواد المسجلة والساعات
              </span>
              <p className={styles["stat-card-value"]}>
                {REGISTERED_COURSES.length} مواد مسجلة
              </p>
              <div className={styles["stat-card-sub-line"]}>
                <span>عدد الساعات:</span>
                <span className={styles["stat-premium-tag"]}>
                  {studentData.currentSemesterHours} ساعة معتمدة
                </span>
              </div>
            </div>
            <div className={styles["stat-icon-box"]}>
              <i className="fa-solid fa-book-open"></i>
            </div>
          </div>
        </section>

        {/* SECTION THREE: Two Columns Side-by-Side */}
        <div className={styles["main-content-grid"]}>
          {/* Column 1: بيانات الطالب */}
          <section className={styles["panel-card"]}>
            <div className={styles["panel-header-bar"]}>
              <div className={styles["panel-header-info"]}>
                <div className={styles["panel-icon-circle"]}>
                  <i className="fa-solid fa-id-badge"></i>
                </div>
                <div className={styles["panel-titles"]}>
                  <h2 className={styles["panel-main-title"]}>بيانات الطالب</h2>
                  <p className={styles["panel-subtitle"]}>
                    البيانات الشخصية والأكاديمية المعتمدة
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className={styles["info-form"]}>
              <div className={styles["form-field"]}>
                <div className={styles["field-label-row"]}>
                  <label
                    htmlFor="student-name"
                    className={styles["field-label"]}
                  >
                    الاسم الكامل (ثلاثي)
                  </label>
                  {isOwner && (
                    <span className={styles["field-hint"]}>
                      حقل قابل للتعديل
                    </span>
                  )}
                </div>
                <div className={styles["input-wrapper"]}>
                  <input
                    id="student-name"
                    type="text"
                    className={styles["form-input"]}
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    disabled={!isOwner}
                  />
                  <i className={`fa-solid fa-user ${styles["input-icon"]}`}></i>
                </div>
              </div>

              <div className={styles["form-field"]}>
                <div className={styles["field-label-row"]}>
                  <label
                    htmlFor="student-email"
                    className={styles["field-label"]}
                  >
                    البريد الإلكتروني
                  </label>
                  {isOwner && (
                    <span className={styles["field-hint"]}>
                      حقل قابل للتعديل
                    </span>
                  )}
                </div>
                <div className={styles["input-wrapper"]}>
                  <input
                    id="student-email"
                    type="email"
                    className={styles["form-input"]}
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    disabled={!isOwner}
                  />
                  <i
                    className={`fa-solid fa-envelope ${styles["input-icon"]}`}
                  ></i>
                </div>
              </div>

              <div className={styles["form-field"]}>
                <div className={styles["field-label-row"]}>
                  <label
                    htmlFor="student-phone"
                    className={styles["field-label"]}
                  >
                    رقم الهاتف
                  </label>
                  {isOwner && (
                    <span className={styles["field-hint"]}>
                      حقل قابل للتعديل
                    </span>
                  )}
                </div>
                <div className={styles["input-wrapper"]}>
                  <input
                    id="student-phone"
                    type="tel"
                    className={styles["form-input"]}
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    disabled={!isOwner}
                  />
                  <i
                    className={`fa-solid fa-phone ${styles["input-icon"]}`}
                  ></i>
                </div>
              </div>

              {/* Immutable Section */}
              <div className={styles["locked-academic-section"]}>
                <div className={styles["locked-header"]}>
                  <i
                    className={`fa-solid fa-lock ${styles["locked-icon"]}`}
                  ></i>
                  <span>البيانات الأكاديمية الثابتة (مسجلة بالكلية)</span>
                </div>

                <div className={styles["locked-grid"]}>
                  <div className={styles["locked-item"]}>
                    <span className={styles["locked-item-label"]}>
                      المستوى الدراسي
                    </span>
                    <div className={styles["locked-item-value-box"]}>
                      <i className="fa-solid fa-graduation-cap"></i>
                      <span>الفرقة الثانية</span>
                    </div>
                  </div>

                  <div className={styles["locked-item"]}>
                    <span className={styles["locked-item-label"]}>
                      الرقم الجامعي
                    </span>
                    <div className={styles["locked-item-value-box"]}>
                      <i className="fa-solid fa-id-card"></i>
                      <span>{studentData.academicId}</span>
                    </div>
                  </div>
                </div>

                <div className={styles["locked-item"]}>
                  <span className={styles["locked-item-label"]}>
                    البرنامج الأكاديمي
                  </span>
                  <div className={styles["locked-item-value-box"]}>
                    <i className="fa-solid fa-laptop-code"></i>
                    <span>صناعة البرمجيات والوسائط المتعددة (SIM)</span>
                  </div>
                </div>

                <p className={styles["locked-note"]}>
                  <strong>ملاحظة هامة:</strong> البيانات الأكاديمية الرسمية
                  مسجلة في شؤون الطلاب ولا يمكن تعديلها من هذه الصفحة؛ يرجى
                  مراجعة إدارة البرنامج في حال وجود أي استفسار.
                </p>
              </div>

              {isOwner && (
                <button type="submit" className={styles["save-changes-btn"]}>
                  <i className="fa-solid fa-floppy-disk"></i>
                  <span>
                    {saveSuccess ? "تم حفظ التعديلات بنجاح ✓" : "حفظ التغييرات"}
                  </span>
                </button>
              )}
            </form>
          </section>

          {/* Column 2: المواد المسجلة */}
          <section className={styles["panel-card"]}>
            <div className={styles["panel-header-bar"]}>
              <div className={styles["panel-header-info"]}>
                <div className={styles["panel-icon-circle"]}>
                  <i className="fa-solid fa-book-bookmark"></i>
                </div>
                <div className={styles["panel-titles"]}>
                  <h2 className={styles["panel-main-title"]}>المواد المسجلة</h2>
                  <p className={styles["panel-subtitle"]}>
                    قائمة المقررات المسجلة رسميًا للفصل الدراسي الحالي
                  </p>
                </div>
              </div>

              <div className={styles["panel-badge-group"]}>
                <span className={styles["panel-badge"]}>
                  {REGISTERED_COURSES.length} مقررات دراسية
                </span>
              </div>
            </div>

            <div className={styles["courses-list"]}>
              {REGISTERED_COURSES.map((course) => (
                <div
                  key={course.code}
                  className={`${styles["course-item-row"]} `}
                >
                  <div className={styles["course-info-cluster"]}>
                    <div className={styles["course-text-stack"]}>
                      <div className={styles["course-title-row"]}>
                        <h3 className={styles["course-title"]}>
                          {course.title}
                        </h3>
                        <span className={`${styles["course-code-badge"]} `}>
                          {course.code}
                        </span>
                      </div>

                      <div className={styles["course-meta-row"]}>
                        <span className={styles["category-tag"]}>
                          متطلب تخصص إجباري
                        </span>
                        <span className={styles["meta-dot"]}>•</span>
                        <span className={styles["course-hours"]}>
                          <span>{course.hours}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link to="/courses" className={styles["course-action-btn"]}>
                    <span>عرض تفاصيل المادة</span>
                    <i className="fa-solid fa-arrow-left"></i>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Lightbox Modal for Profile Picture */}
      {isImageModalOpen && (
        <div
          className={styles["modal-backdrop"]}
          onClick={() => setIsImageModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="عرض الصورة الشخصية"
        >
          <button
            type="button"
            className={styles["modal-close-btn"]}
            onClick={() => setIsImageModalOpen(false)}
            aria-label="إغلاق النافذة"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>

          <div
            className={styles["modal-image-wrapper"]}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={defaultAvatar}
              alt="الصورة الشخصية بحجم كبير"
              className={styles["modal-avatar-img"]}
            />

            {isOwner && (
              <button
                type="button"
                className={styles["change-photo-btn"]}
                onClick={() => {
                  const avatarSection = document.querySelector(
                    `.${styles["avatar-quick-update"]}`,
                  );
                  if (avatarSection) {
                    avatarSection.scrollIntoView({ behavior: "smooth" });
                  }
                  setIsImageModalOpen(false);
                }}
              >
                <i className="fa-solid fa-camera"></i>
                <span>تغيير الصورة الشخصية</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentProfilePage;
