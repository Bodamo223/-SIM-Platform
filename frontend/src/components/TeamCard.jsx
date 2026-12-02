import styles from "../css/TeamCard.module.css";
import defaultLeaderAvatar from "../assets/Abdallah Picture.jpg";

export function TeamCard({
  team,
  course,
  currentStudentId,
  onManageTeam,
  onViewDetails,
  onRequestJoin,
}) {
  const isLeader = team.leaderId === currentStudentId;
  const isMember = team.members.some((m) => m.id === currentStudentId);
  const hasRequested = team.joinRequests?.some(
    (req) => req.studentId === currentStudentId,
  );
  const isFull = team.members.length >= team.maxCapacity;
  const vacancies = team.maxCapacity - team.members.length;
  const leaderMember = team.members.find((m) => m.isLeader);
  const leaderName = team.leaderName || leaderMember?.name || "قائد الفريق";
  const leaderImage =
    team.leaderAvatar || leaderMember?.avatar || defaultLeaderAvatar;

  return (
    <article
      className={`${styles["team-card"]} ${
        isLeader ? styles["featured-leader-card"] : ""
      }`}
    >
      {isMember && (
        <span className={styles["my-team-tag"]}>
          {isLeader ? "أنت قائد الفريق" : "أنت عضو مشارك"}
        </span>
      )}

      <div>
        <div
          className={`${styles["card-top"]} ${
            isMember ? styles["card-top-member"] : ""
          }`}
        >
          <div className={styles["card-header"]}>
            <span
              className={`${styles["status-badge"]} ${
                isFull ? styles["status-full"] : styles["status-open"]
              }`}
            >
              <i
                className={`fa-solid ${isFull ? "fa-lock" : "fa-user-plus"}`}
                aria-hidden="true"
              />
              {isFull
                ? "مكتمل (" + team.members.length + "/" + team.maxCapacity + ")"
                : "متاح (" + vacancies + " متاح)"}
            </span>
          </div>

          <div className={styles["team-leader"]}>
            <img
              src={leaderImage}
              alt={`صورة قائد الفريق ${leaderName}`}
              className={styles["leader-photo"]}
            />
            <div className={styles["leader-info"]}>
              <span className={styles["leader-label"]}>قائد الفريق</span>
              <h3 className={styles["leader-name"]}>{leaderName}</h3>
            </div>
          </div>
        </div>

        <div className={styles["course-title"]}>
          <span className={styles["course-label"]}>
            <i
              className={`fa-solid fa-graduation-cap ${styles["topic-icon"]}`}
              aria-hidden="true"
            />
            اسم المقرر:
          </span>
          {course ? (
            <>
              <span className={styles["course-name"]}>{course.courseName}</span>
              <span className={styles["course-code"]}>{course.code}</span>
            </>
          ) : (
            <span className={styles["course-name"]}>مقرر دراسي</span>
          )}
        </div>
      </div>

      <div className={styles["card-footer"]}>
        <div className={styles["members-stack"]}>
          <div className={styles["avatars-overlap"]}>
            {team.members.map((member) => (
              <span
                key={member.id}
                className={`${styles["avatar"]} 
                }`}
                title={`${member.name} (${member.role})`}
              >
                {member.name.charAt(0)}
              </span>
            ))}
          </div>
        </div>

        <div>
          {isLeader ? (
            <button
              type="button"
              className={`${styles["action-btn"]} ${styles["btn-manage"]}`}
              onClick={() => onManageTeam(team)}
            >
              <i className="fa-solid fa-crown" aria-hidden="true" />
              إدارة الفريق
            </button>
          ) : isMember ? (
            <button
              type="button"
              className={`${styles["action-btn"]} ${styles["btn-outline"]}`}
              onClick={() => onViewDetails(team)}
            >
              <i className="fa-solid fa-circle-info" aria-hidden="true" />
              تفاصيل الفريق
            </button>
          ) : hasRequested ? (
            <button
              type="button"
              className={`${styles["action-btn"]} ${styles["btn-pending"]}`}
              disabled
            >
              <i className="fa-solid fa-clock" aria-hidden="true" />
              قيد المراجعة
            </button>
          ) : isFull ? (
            <button
              type="button"
              className={`${styles["action-btn"]} ${styles["btn-disabled"]}`}
              disabled
            >
              <i className="fa-solid fa-ban" aria-hidden="true" />
              مكتمل
            </button>
          ) : (
            <button
              type="button"
              className={`${styles["action-btn"]} ${styles["btn-primary"]}`}
              onClick={() => onRequestJoin(team)}
            >
              <i className="fa-solid fa-paper-plane" aria-hidden="true" />
              طلب انضمام
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
