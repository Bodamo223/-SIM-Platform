import { useState, useEffect } from "react";
import styles from "../css/ProjectModals.module.css";

// Modal Backdrop Wrapper with keyboard Escape listener
function ModalWrapper({ children, onClose, isWide = false }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
  return (
    <div
      className={styles["overlay"]}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`${styles["modal"]} ${isWide ? styles["modal-wide"] : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

// 1. Create Team Modal
export function CreateTeamModal({
  courses,
  selectedCourseId,
  onClose,
}) {
  const [courseId, setCourseId] = useState(
    selectedCourseId !== "all" ? selectedCourseId : courses[0]?.id || "",
  );



  return (
    <ModalWrapper onClose={onClose}>
      <header className={styles["header"]}>
        <div className={styles["header-title-box"]}>
          <i
            className={`fa-solid fa-users-gear ${styles["header-icon"]}`}
            aria-hidden="true"
          />
          <h2 className={styles["title"]}>إنشاء فريق جديد لمشروع المادة</h2>
        </div>
        <button
          type="button"
          className={styles["close-btn"]}
          onClick={onClose}
          aria-label="إغلاق"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <form>
        <div className={styles["body"]}>
          <div className={styles["form-group"]}>
            <label className={styles["label"]} htmlFor="project-course-select">
              <i className="fa-solid fa-book" aria-hidden="true" />
              المقرر الدراسي
            </label>
            <select
              id="project-course-select"
              className={styles["select"]}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.courseName} (الحد الأقصى: {c.maxMembers} طلاب)
                </option>
              ))}
            </select>
          </div>

          <div className={styles["form-group"]}>
            <label className={styles["label"]} htmlFor="team-members-count">
              <i className="fa-solid fa-users" aria-hidden="true" />
              عدد أفراد الفريق
            </label>
            <input
              id="team-members-count"
              type="number"
              className={styles["input"]}
            />
          </div>
        </div>

        <footer className={styles["footer"]}>
          <button
            type="button"
            className={styles["btn-cancel"]}
            onClick={onClose}
          >
            إلغاء
          </button>
          <button type="submit" className={styles["btn-submit"]}>
            <i className="fa-solid fa-check" aria-hidden="true" />
            إنشاء وتعييني قائداً للفريق
          </button>
        </footer>
      </form>
    </ModalWrapper>
  );
}

// 2. Team Details Modal (Read & Export for Members and Visitors)
export function TeamDetailsModal({ team, course, onClose, onShowFeedback }) {
  const [copied, setCopied] = useState(false);

  const handleExportRoster = () => {
    const lines = [
      `كشف فريق مشروع مادة: ${course?.code || ""} - ${course?.courseName || ""}`,
      `اسم الفريق: ${team.name}`,
      `عنوان المشروع: ${team.topic}`,
      `المشرف الأكاديمي: ${course?.doctor || "دكتور المقرر"} | المعيد: ${course?.assistant || ""}`,
      `----------------------------------------------------`,
      `أعضاء الفريق:`,
      ...team.members.map(
        (m, idx) =>
          `${idx + 1}. ${m.name} | الرقم الأكاديمي: ${m.id} | الدور: ${m.role} ${m.isLeader ? "(قائد الفريق)" : ""}`,
      ),
      `----------------------------------------------------`,
      `روابط المشروع:`,
      `GitHub: ${team.links?.github || "غير مسجل"}`,
      `Figma: ${team.links?.figma || "غير مسجل"}`,
      `Drive: ${team.links?.drive || "غير مسجل"}`,
    ];

    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    onShowFeedback("تم نسخ كشف الفريق المعتمد بصيغة منسقة للحافظة بنجاح!");
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <ModalWrapper onClose={onClose} isWide>
      <header className={styles["header"]}>
        <div className={styles["header-title-box"]}>
          <i
            className={`fa-solid fa-users ${styles["header-icon"]}`}
            aria-hidden="true"
          />
          <h2 className={styles["title"]}>{team.name}</h2>
        </div>
        <button
          type="button"
          className={styles["close-btn"]}
          onClick={onClose}
          aria-label="إغلاق"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className={styles["body"]}>
        <div className={styles["section-box"]}>
          <div className={styles["section-title"]}>
            <span>
              <i className="fa-solid fa-lightbulb" aria-hidden="true" /> فكرة
              المشروع والمقرر
            </span>
            <span className={styles["verify-desc"]}>
              {course ? `${course.code} - ${course.courseName}` : ""}
            </span>
          </div>
          <p className={styles["verify-name"]}>{team.topic}</p>
          <p className={styles["verify-desc"]}>{team.description}</p>
        </div>

        <div className={styles["export-roster-box"]}>
          <div>
            <h4 className={styles["verify-name"]}>
              <i className="fa-solid fa-file-export" aria-hidden="true" /> كشف
              الفريق الرسمي للمعيد
            </h4>
            <p className={styles["verify-desc"]}>
              توليد كشف نصي فوري بالأرقام الأكاديمية والأدوار وروابط المشروع
              لإرسالها للمشرفين.
            </p>
          </div>
          <button
            type="button"
            className={styles["export-btn"]}
            onClick={handleExportRoster}
          >
            <i
              className={`fa-solid ${copied ? "fa-check" : "fa-copy"}`}
              aria-hidden="true"
            />
            {copied ? "تم النسخ بنجاح" : "نسخ كشف الفريق"}
          </button>
        </div>

        <div className={styles["section-box"]}>
          <h4 className={styles["section-title"]}>
            <span>
              <i className="fa-solid fa-user-group" aria-hidden="true" /> أعضاء
              الفريق ({team.members.length} / {team.maxCapacity})
            </span>
          </h4>
          <div className={styles["members-list"]}>
            {team.members.map((member) => (
              <div key={member.id} className={styles["member-row"]}>
                <div className={styles["member-info"]}>
                  <div className={styles["member-avatar"]}>
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <span className={styles["member-name"]}>{member.name}</span>
                    <div className={styles["member-role"]}>
                      الرقم الأكاديمي: {member.id} • {member.role}
                    </div>
                  </div>
                </div>
                {member.isLeader && (
                  <span className={styles["leader-badge"]}>
                    <i className="fa-solid fa-crown" aria-hidden="true" /> قائد
                    الفريق
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className={styles["section-box"]}>
          <h4 className={styles["section-title"]}>
            <i className="fa-solid fa-link" aria-hidden="true" /> مستودعات
            وروابط المشروع
          </h4>
          <div className={styles["links-grid"]}>
            {team.links?.github ? (
              <a
                href={team.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["resource-link"]}
              >
                <i className="fa-brands fa-github" aria-hidden="true" /> مستودع
                GitHub
              </a>
            ) : (
              <span className={styles["resource-link"]}>
                <i className="fa-brands fa-github" aria-hidden="true" /> لم
                يُرفع رابط GitHub بعد
              </span>
            )}
            {team.links?.figma ? (
              <a
                href={team.links.figma}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["resource-link"]}
              >
                <i className="fa-brands fa-figma" aria-hidden="true" /> نموذج
                Figma
              </a>
            ) : (
              <span className={styles["resource-link"]}>
                <i className="fa-brands fa-figma" aria-hidden="true" /> لم يُرفع
                رابط Figma بعد
              </span>
            )}
            {team.links?.drive && (
              <a
                href={team.links.drive}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["resource-link"]}
              >
                <i className="fa-brands fa-google-drive" aria-hidden="true" />{" "}
                ملفات Google Drive
              </a>
            )}
          </div>
        </div>
      </div>

      <footer className={styles["footer"]}>
        <button
          type="button"
          className={styles["btn-cancel"]}
          onClick={onClose}
        >
          إغلاق
        </button>
      </footer>
    </ModalWrapper>
  );
}

// 3. Manage Team Modal (Admin Dashboard for Leader)
export function ManageTeamModal({
  team,
  course,
  onClose,
  onUpdateTeam,
  onShowFeedback,
}) {
  const handleRemoveMember = (memberId, memberName) => {
    if (memberId === team.leaderId) {
      onShowFeedback("لا يمكن للقائد إزالة نفسه من الفريق.");
      return;
    }
    const updatedMembers = team.members.filter((m) => m.id !== memberId);
    onUpdateTeam({
      ...team,
      members: updatedMembers,
      status: updatedMembers.length < team.maxCapacity ? "open" : "full",
    });
    onShowFeedback(`تم حذف العضو ${memberName} من الفريق.`);
  };

  const handleAcceptRequest = (request) => {
    if (team.members.length >= team.maxCapacity) {
      onShowFeedback("الفريق مكتمل بالفعل!");
      return;
    }

    const newMember = {
      id: request.studentId,
      name: request.studentName,
      role: request.studentRole || "Team Member",
      isLeader: false,
      joinedAt: new Date().toISOString().split("T")[0],
    };

    const updatedMembers = [...team.members, newMember];
    const updatedRequests = team.joinRequests.filter(
      (r) => r.id !== request.id,
    );

    onUpdateTeam({
      ...team,
      members: updatedMembers,
      joinRequests: updatedRequests,
      status: updatedMembers.length >= team.maxCapacity ? "full" : "open",
    });

    onShowFeedback(`تم قبول طلب انضمام ${request.studentName} وإضافته للفريق!`);
  };

  const handleDeclineRequest = (requestId, studentName) => {
    const updatedRequests = team.joinRequests.filter((r) => r.id !== requestId);
    onUpdateTeam({
      ...team,
      joinRequests: updatedRequests,
    });
    onShowFeedback(`تم رفض طلب انضمام ${studentName}.`);
  };

  return (
    <ModalWrapper onClose={onClose}>
      <header className={styles["header"]}>
        <div className={styles["header-title-box"]}>
          <i
            className={`fa-solid fa-crown ${styles["header-icon"]} ${styles["crown-icon"]}`}
            aria-hidden="true"
          />
          <div>
            <h2 className={styles["title"]}>لوحة إدارة الفريق</h2>
            <span className={styles["help-text"]}>
              المقرر: {course ? `${course.code} - ${course.courseName}` : ""}
            </span>
          </div>
        </div>
        <div className={styles["header-actions"]}>
         
          <button
            type="button"
            className={styles["close-btn"]}
            onClick={onClose}
            aria-label="إغلاق"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className={styles["body"]}>
        <div className={styles["manage-column"]}>
          {/* Pending Join Requests */}
          {team.joinRequests && team.joinRequests.length > 0 && (
            <div className={styles["section-box"]}>
              <h4 className={styles["section-title"]}>
                <span>
                  <i
                    className={`fa-solid fa-bell ${styles["bell-icon"]}`}
                    aria-hidden="true"
                  />{" "}
                  طلبات الانضمام المعلقة ({team.joinRequests.length})
                </span>
              </h4>
              <div className={styles["requests-list"]}>
                {team.joinRequests.map((req) => (
                  <div key={req.id} className={styles["request-card"]}>
                    <div className={styles["member-info"]}>
                      <div className={styles["member-avatar"]}>
                        {req.studentName.charAt(0)}
                      </div>
                      <div className={styles["member-details"]}>
                        <span className={styles["member-name"]}>
                          {req.studentName}
                        </span>
                        <span className={styles["member-id"]}>
                          الرقم الأكاديمي: {req.studentId}
                        </span>
                      </div>
                    </div>

                    <div className={styles["request-actions"]}>
                      <button
                        type="button"
                        className={styles["btn-accept"]}
                        onClick={() => handleAcceptRequest(req)}
                      >
                        <i className="fa-solid fa-check" aria-hidden="true" />
                        <span>قبول وانضمام</span>
                      </button>
                      <button
                        type="button"
                        className={styles["btn-decline"]}
                        onClick={() =>
                          handleDeclineRequest(req.id, req.studentName)
                        }
                      >
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Current Members Roster */}
          <div className={styles["section-box"]}>
            <h4 className={styles["section-title"]}>
              <span>
                <i
                  className={`fa-solid fa-users ${styles["bell-icon"]}`}
                  aria-hidden="true"
                />{" "}
                أعضاء الفريق الحاليين ({team.members.length} / {team.maxCapacity})
              </span>
            </h4>
            <div className={styles["members-list"]}>
              {team.members.map((member) => (
                <div key={member.id} className={styles["member-row"]}>
                  <div className={styles["member-info"]}>
                    <div className={styles["member-avatar"]}>
                      {member.name.charAt(0)}
                    </div>
                    <div className={styles["member-details"]}>
                      <span className={styles["member-name"]}>
                        {member.name}
                      </span>
                      <span className={styles["member-id"]}>
                        الرقم الأكاديمي: {member.id}
                      </span>
                    </div>
                  </div>
                  <div>
                    {member.isLeader ? (
                      <span className={styles["leader-badge"]}>
                        <i className="fa-solid fa-crown" aria-hidden="true" />{" "}
                        أنت (القائد)
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={styles["remove-btn"]}
                        title="إزالة هذا العضو من الفريق"
                        onClick={() =>
                          handleRemoveMember(member.id, member.name)
                        }
                      >
                        <i
                          className="fa-solid fa-user-minus"
                          aria-hidden="true"
                        />
                        <span>إزالة</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className={styles["footer"]}>
        <button
          type="button"
          className={styles["btn-cancel"]}
          onClick={onClose}
        >
          إغلاق اللوحة
        </button>
      </footer>
    </ModalWrapper >
  );
}

// 4. Join Request Modal (Solo Student requesting to join an open team)
export function JoinRequestModal({
  team,
  course,
  currentStudent,
  onClose,
  onSubmitRequest,
}) {
  const vacancies = team.maxCapacity - team.members.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitRequest(team.id, {
      id: `req-${Date.now()}`,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      studentRole: currentStudent.role || "Team Member",
      submittedAt: "الآن",
    });
  };

  return (
    <ModalWrapper onClose={onClose}>
      <header className={styles["header"]}>
        <div className={styles["header-title-box"]}>
          <i
            className={`fa-solid fa-paper-plane ${styles["header-icon"]}`}
            aria-hidden="true"
          />
          <div>
            <h2 className={styles["title"]}>طلب انضمام إلى الفريق</h2>
            <span className={styles["help-text"]}>
              المقرر: {course ? `${course.code} - ${course.courseName}` : ""}
            </span>
          </div>
        </div>
        <button
          type="button"
          className={styles["close-btn"]}
          onClick={onClose}
          aria-label="إغلاق"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit}>
        <div className={styles["body"]}>
          <div className={styles["section-box"]}>
            <h4 className={styles["section-title"]}>
              <span>
                <i
                  className={`fa-solid fa-users ${styles["bell-icon"]}`}
                  aria-hidden="true"
                />{" "}
                بيانات الفريق المستهدف
              </span>
            </h4>

            <div className={styles["member-row"]}>
              <div className={styles["member-info"]}>
                <div className={styles["member-avatar"]}>
                  {team.leaderName.charAt(0)}
                </div>
                <div className={styles["member-details"]}>
                  <span className={styles["member-name"]}>
                    {team.leaderName}
                  </span>
                  <span className={styles["member-id"]}>
                    قائد الفريق • {team.members.length} / {team.maxCapacity}{" "}
                    أعضاء
                  </span>
                </div>
              </div>

              <span className={styles["vacancy-badge"]}>
                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                <span>متاح ({vacancies} مقاعد)</span>
              </span>
            </div>
          </div>

          <div className={styles["section-box"]}>
            <h4 className={styles["section-title"]}>
              <span>
                <i
                  className={`fa-solid fa-id-card ${styles["bell-icon"]}`}
                  aria-hidden="true"
                />{" "}
                بيانات الطالب المتقدم
              </span>
            </h4>

            <div className={styles["member-row"]}>
              <div className={styles["member-info"]}>
                <div className={styles["member-avatar"]}>
                  {currentStudent.name.charAt(0)}
                </div>
                <div className={styles["member-details"]}>
                  <span className={styles["member-name"]}>
                    {currentStudent.name}
                  </span>
                  <span className={styles["member-id"]}>
                    الرقم الأكاديمي: {currentStudent.id}
                  </span>
                </div>
              </div>

              <span className={styles["applicant-badge"]}>
                <i className="fa-solid fa-user-check" aria-hidden="true" />
                <span>مقدم الطلب</span>
              </span>
            </div>
          </div>
        </div>

        <footer className={styles["footer"]}>
          <button
            type="button"
            className={styles["btn-cancel"]}
            onClick={onClose}
          >
            إلغاء
          </button>
          <button type="submit" className={styles["btn-submit"]}>
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
            <span>تأكيد وإرسال الطلب</span>
          </button>
        </footer>
      </form>
    </ModalWrapper>
  );
}

// 5. Incoming Invites Modal for the Current Student
export function ProjectInvitesModal({
  invites,
  onClose,
  onAcceptInvite,
  onDeclineInvite,
}) {
  return (
    <ModalWrapper onClose={onClose}>
      <header className={styles["header"]}>
        <div className={styles["header-title-box"]}>
          <i
            className={`fa-solid fa-envelope-open-text ${styles["header-icon"]}`}
            aria-hidden="true"
          />
          <div>
            <h2 className={styles["title"]}>
              الدعوات والطلبات الواردة إليك ({invites.length})
            </h2>
            <span className={styles["help-text"]}>
              دعوات الانضمام المرسلة إليك من قادة الفرق الدراسية
            </span>
          </div>
        </div>
        <button
          type="button"
          className={styles["close-btn"]}
          onClick={onClose}
          aria-label="إغلاق"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className={styles["body"]}>
        {invites.length === 0 ? (
          <div className={styles["empty-invites-box"]}>
            <i
              className={`fa-solid fa-inbox ${styles["empty-invites-icon"]}`}
              aria-hidden="true"
            />
            <p className={styles["verify-name"]}>لا توجد دعوات جديدة حالياً</p>
            <p className={styles["verify-desc"]}>
              عندما يرسل لك أي قائد فريق دعوة بالرقم الأكاديمي، ستظهر هنا فوراً.
            </p>
          </div>
        ) : (
          <div className={styles["requests-list"]}>
            {invites.map((inv) => (
              <div key={inv.id} className={styles["section-box"]}>
                <div className={styles["section-title"]}>
                  <span>
                    <i
                      className={`fa-solid fa-graduation-cap ${styles["bell-icon"]}`}
                      aria-hidden="true"
                    />{" "}
                    المقرر: {inv.courseCode} - {inv.courseName}
                  </span>
                  <span className={styles["verify-desc"]}>{inv.invitedAt}</span>
                </div>

                <div className={styles["request-card"]}>
                  <div className={styles["member-info"]}>
                    <div className={styles["member-avatar"]}>
                      {inv.inviterName.charAt(0)}
                    </div>
                    <div className={styles["member-details"]}>
                      <span className={styles["member-name"]}>
                        {inv.inviterName}
                      </span>
                      <span className={styles["member-id"]}>
                        قائد الفريق المرسل للدعوة
                      </span>
                    </div>
                  </div>

                  <div className={styles["request-actions"]}>
                    <button
                      type="button"
                      className={styles["btn-accept"]}
                      onClick={() => onAcceptInvite(inv)}
                    >
                      <i className="fa-solid fa-check" aria-hidden="true" />
                      <span>قبول وانضمام</span>
                    </button>
                    <button
                      type="button"
                      className={styles["btn-decline"]}
                      onClick={() => onDeclineInvite(inv.id)}
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true" />
                      <span>رفض</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className={styles["footer"]}>
        <button
          type="button"
          className={styles["btn-cancel"]}
          onClick={onClose}
        >
          إغلاق
        </button>
      </footer>
    </ModalWrapper>
  );
}
