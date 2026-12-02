import styles from "../css/FreeAgentCard.module.css";

export function FreeAgentCard({
  agent,
  onInviteToTeam,
  hasActiveTeamAsLeader,
}) {
  return (
    <article className={styles["agent-card"]}>
      <div className={styles["card-body"]}>
        <div className={styles["card-header"]}>
          <div className={styles["profile-info"]}>
            <div className={styles["avatar"]} aria-hidden="true">
              {agent.name.charAt(0)}
            </div>
            <h3 className={styles["name"]}>{agent.name}</h3>
          </div>

          <span className={styles["level-badge"]}>
            <i className="fa-solid fa-layer-group" aria-hidden="true" />
            {agent.level}
          </span>
        </div>

        <div className={styles["id-row"]}>
          <span className={styles["id-label"]}>
            <i
              className={`fa-solid fa-id-card ${styles["id-icon"]}`}
              aria-hidden="true"
            />
            الرقم الأكاديمي:
          </span>
          <span className={styles["id-value"]}>{agent.studentId}</span>
        </div>
      </div>

      {hasActiveTeamAsLeader && (
        <div className={styles["card-footer"]}>
          <button
            type="button"
            className={styles["invite-btn"]}
            onClick={() => onInviteToTeam(agent)}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            <span>دعوة إلى فريقي</span>
          </button>
        </div>
      )}
    </article>
  );
}
