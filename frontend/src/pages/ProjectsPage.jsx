import { useState, useMemo } from "react";
import styles from "../css/ProjectsPage.module.css";
import {
  COURSES_PROJECTS,
  INITIAL_TEAMS,
  INITIAL_FREE_AGENTS,
  INITIAL_INVITES,
  CURRENT_STUDENT,
} from "./projectsData";
import { TeamCard } from "../components/TeamCard";
import { FreeAgentCard } from "../components/FreeAgentCard";
import {
  CreateTeamModal,
  TeamDetailsModal,
  ManageTeamModal,
  JoinRequestModal,
  ProjectInvitesModal,
} from "../components/ProjectModals";

export function ProjectsPage() {
  const [currentStudent] = useState(CURRENT_STUDENT);
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [freeAgents] = useState(INITIAL_FREE_AGENTS);
  const [invites, setInvites] = useState(INITIAL_INVITES);

  // Filters & Navigation
  const [selectedCourseId, setSelectedCourseId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'open' | 'mine'
  const [viewMode, setViewMode] = useState("teams"); // 'teams' | 'agents'

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailsTeam, setDetailsTeam] = useState(null);
  const [manageTeam, setManageTeam] = useState(null);
  const [joinTeam, setJoinTeam] = useState(null);
  const [isInvitesOpen, setIsInvitesOpen] = useState(false);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg("");
    }, 3500);
  };

  // Find active team where current student is the leader
  const myLeadTeam = useMemo(
    () => teams.find((t) => t.leaderId === currentStudent.id),
    [teams, currentStudent.id],
  );

  // KPIs
  const myTeamsCount = teams.filter((t) =>
    t.members.some((m) => m.id === currentStudent.id),
  ).length;

  const openTeamsCount = teams.filter(
    (t) => t.members.length < t.maxCapacity,
  ).length;

  // Selected Course Object (if filtered)
  

  // Filtered Teams
  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      // Course filter
      if (selectedCourseId !== "all" && team.courseId !== selectedCourseId) {
        return false;
      }

      // Status filter
      if (statusFilter === "open" && team.members.length >= team.maxCapacity) {
        return false;
      }
      if (
        statusFilter === "mine" &&
        !team.members.some((m) => m.id === currentStudent.id)
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesLeader = team.leaderName?.toLowerCase().includes(query);
        const matchesName = team.name.toLowerCase().includes(query);
        const matchesTopic = team.topic.toLowerCase().includes(query);
        const matchesDesc = team.description.toLowerCase().includes(query);
        const matchesStack = team.techStack?.some((t) =>
          t.toLowerCase().includes(query),
        );
        const matchesRoles = team.lookingForRoles?.some((r) =>
          r.toLowerCase().includes(query),
        );
        if (
          !matchesLeader &&
          !matchesName &&
          !matchesTopic &&
          !matchesDesc &&
          !matchesStack &&
          !matchesRoles
        ) {
          return false;
        }
      }

      return true;
    });
  }, [teams, selectedCourseId, statusFilter, searchQuery, currentStudent.id]);

  // Filtered Free Agents
  const filteredAgents = useMemo(() => {
    return freeAgents.filter((agent) => {
      if (
        selectedCourseId !== "all" &&
        agent.interestedCourses &&
        !agent.interestedCourses.includes(selectedCourseId)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = agent.name.toLowerCase().includes(query);
        const matchesRole = agent.preferredRole.toLowerCase().includes(query);
        const matchesSkills = agent.skills?.some((s) =>
          s.toLowerCase().includes(query),
        );
        if (!matchesName && !matchesRole && !matchesSkills) {
          return false;
        }
      }

      return true;
    });
  }, [freeAgents, selectedCourseId, searchQuery]);

  // Handler: Create Team
  const handleCreateTeam = (newTeam) => {
    setTeams((prev) => [newTeam, ...prev]);
    setIsCreateOpen(false);
    showToast(`تم إنشاء فريق "${newTeam.name}" بنجاح وتعيينك قائداً له!`);
  };

  // Handler: Update Team (from Manage Modal)
  const handleUpdateTeam = (updatedTeam) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === updatedTeam.id ? updatedTeam : t)),
    );
    setManageTeam(updatedTeam);
  };

  // Handler: Submit Join Request
  const handleSubmitJoinRequest = (teamId, newRequest) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id === teamId) {
          return {
            ...t,
            joinRequests: [...(t.joinRequests || []), newRequest],
          };
        }
        return t;
      }),
    );
    setJoinTeam(null);
    showToast("تم إرسال طلب الانضمام إلى قائد الفريق بنجاح!");
  };

  // Handler: Accept Incoming Invite
  const handleAcceptInvite = (invite) => {
    // Add current student to that team
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id === invite.teamId) {
          const newMember = {
            id: currentStudent.id,
            name: currentStudent.name,
            role: invite.roleOffered || "Team Member",
            isLeader: false,
            joinedAt: new Date().toISOString().split("T")[0],
          };
          const updatedMembers = [...t.members, newMember];
          return {
            ...t,
            members: updatedMembers,
            status: updatedMembers.length >= t.maxCapacity ? "full" : "open",
          };
        }
        return t;
      }),
    );
    // Remove from invites
    setInvites((prev) => prev.filter((i) => i.id !== invite.id));
    setIsInvitesOpen(false);
    showToast(`مبروك! انضممت بنجاح إلى فريق "${invite.teamName}".`);
  };

  // Handler: Decline Incoming Invite
  const handleDeclineInvite = (inviteId) => {
    setInvites((prev) => prev.filter((i) => i.id !== inviteId));
    showToast("تم رفض الدعوة.");
  };

  // Handler: Recruit Free Agent (from Talent Pool)
  const handleRecruitAgent = (agent) => {
    if (!myLeadTeam) {
      showToast("ليس لديك فريق نشط بصفتك قائداً لتتمكن من إرسال دعوة.");
      return;
    }
    setManageTeam(myLeadTeam);
    showToast(
      `تم فتح لوحة إدارة فريقك (${myLeadTeam.name}) لدعوة ${agent.name}.`,
    );
  };

  return (
    <div className={styles["page-container"]}>
      {/* Toast Alert */}
      {toastMsg && (
        <aside className={styles["toast-alert"]} role="status">
          <i
            className={`fa-solid fa-circle-check ${styles["toast-icon"]}`}
            aria-hidden="true"
          />
          <span>{toastMsg}</span>
        </aside>
      )}

      {/* Hero Section */}
      <section className={styles["hero"]}>
        <div className={styles["hero-top"]}>
          <div className={styles["hero-main-row"]}>
            <div className={styles["hero-text"]}>
              <h1 className={styles["hero-title"]}>مشاريع المواد وفرق العمل</h1>
              <p className={styles["hero-subtitle"]}>
                استكشف مشاريع الفصل، شكّل فريقك البرمجي، وظّف زملاءك بالرقم
                الأكاديمي، أو انضم للفرق التي تمتلك شواغر برمجية متوافقة مع
                مهاراتك.
              </p>
            </div>

            <div className={styles["hero-actions"]}>
              <button
                type="button"
                className={styles["btn-invites"]}
                onClick={() => setIsInvitesOpen(true)}
                aria-label={`الدعوات والطلبات (${invites.length})`}
              >
                <i className="fa-solid fa-envelope" aria-hidden="true" />
                <span>الدعوات الواردة</span>
                {invites.length > 0 && (
                  <span className={styles["badge-counter"]}>
                    {invites.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={styles["btn-create"]}
                onClick={() => setIsCreateOpen(true)}
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
                إنشاء فريق جديد
              </button>
            </div>
          </div>
        </div>

        <div className={styles["kpi-ribbon"]}>
          <div className={styles["kpi-card"]}>
            <div className={styles["kpi-content"]}>
              <span className={styles["kpi-label"]}>عدد المشاريع المطلوبة</span>
              <span className={styles["kpi-value"]}>5 مشاريع</span>
            </div>
            <div className={styles["kpi-icon-wrap"]}>
              <i className="fa-solid fa-diagram-project"></i>
            </div>
          </div>
          <div className={styles["kpi-card"]}>
            <div className={styles["kpi-content"]}>
              <span className={styles["kpi-label"]}>الفرق المسجل بها</span>
              <span className={styles["kpi-value"]}>{myTeamsCount} فريق</span>
            </div>
            <div className={styles["kpi-icon-wrap"]}>
              <i className="fa-solid fa-users" aria-hidden="true" />
            </div>
          </div>

          <div className={styles["kpi-card"]}>
            <div className={styles["kpi-content"]}>
              <span className={styles["kpi-label"]}>
                الدعوات والطلبات الواردة
              </span>
              <span className={styles["kpi-value"]}>
                {invites.length} دعوات
              </span>
            </div>
            <div className={styles["kpi-icon-wrap"]}>
              <i
                className="fa-solid fa-envelope-open-text"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* KPI 3: Open Recruiting Teams */}
          <div className={styles["kpi-card"]}>
            <div className={styles["kpi-content"]}>
              <span className={styles["kpi-label"]}>فرق بها مقاعد متاحة</span>

              <span className={styles["kpi-value"]}>{openTeamsCount} فريق</span>
            </div>
            <div className={styles["kpi-icon-wrap"]}>
              <i className="fa-solid fa-user-plus" aria-hidden="true" />
            </div>
          </div>

          {/* KPI 4: Looking for Team Interactive Switcher */}
        </div>
      </section>

      {/* Course Horizontal Tabs Strip */}

      {/* Course Specification Banner & Milestone Progress Tracker */}
      

      {/* Controls Bar: Search, Status Filter, and View Mode Switch */}
      <div className={styles["controls-bar"]}>
        <div className={styles["search-filter-box"]}>
          <div className={styles["search-input-wrap"]}>
            <i
              className={`fa-solid fa-magnifying-glass ${styles["search-icon"]}`}
              aria-hidden="true"
            />
            <input
              type="text"
              className={styles["search-input"]}
              placeholder={
                viewMode === "teams"
                  ? "ابحث باسم الطالب (قائد الفريق)."
                  : "ابحث باسم الطالب أو الرقم الجامعي."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="بحث في المشاريع"
            />
          </div>

          {viewMode === "teams" && (
            <select
              className={styles["filter-select"]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="تصفية حسب حالة الفريق"
            >
              <option value="all">كل الفرق</option>
              <option value="open">فرق متاحة للانضمام</option>
              <option value="mine">فرقي فقط</option>
            </select>
          )}
        </div>

        {/* View Mode Toggle: Teams Directory vs Free Agents */}
        <div className={styles["view-mode-tabs"]}>
          <button
            type="button"
            className={`${styles["view-btn"]} ${
              viewMode === "teams" ? styles["view-btn-active"] : ""
            }`}
            onClick={() => setViewMode("teams")}
          >
            <i className="fa-solid fa-people-group" aria-hidden="true" />
            فرق المشاريع ({filteredTeams.length})
          </button>
          <button
            type="button"
            className={`${styles["view-btn"]} ${
              viewMode === "agents" ? styles["view-btn-active"] : ""
            }`}
            onClick={() => setViewMode("agents")}
          >
            <i className="fa-solid fa-user-astronaut" aria-hidden="true" />
            طلاب بدون فريق ({filteredAgents.length})
          </button>
        </div>

        <div
          className={styles["course-tabs-nav"]}
          role="group"
          aria-label="تصنيف المقررات الدراسية"
        >
          <button
            type="button"
            className={`${styles["tab-pill"]} ${
              selectedCourseId === "all" ? styles["tab-pill-active"] : ""
            }`}
            onClick={() => setSelectedCourseId("all")}
          >
            <i className="fa-solid fa-cubes" aria-hidden="true" />
            الكل ({COURSES_PROJECTS.length} مقررات)
          </button>

          {COURSES_PROJECTS.map((course) => (
            <button
              key={course.id}
              type="button"
              className={`${styles["tab-pill"]} ${
                selectedCourseId === course.id ? styles["tab-pill-active"] : ""
              }`}
              onClick={() => setSelectedCourseId(course.id)}
            >
              <i className="fa-solid fa-book" aria-hidden="true" />
              <span>{course.courseName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid View */}
      {viewMode === "teams" ? (
        filteredTeams.length > 0 ? (
          <div className={styles["cards-grid"]}>
            {filteredTeams.map((team) => {
              const course = COURSES_PROJECTS.find(
                (c) => c.id === team.courseId,
              );
              return (
                <TeamCard
                  key={team.id}
                  team={team}
                  course={course}
                  currentStudentId={currentStudent.id}
                  onManageTeam={(t) => setManageTeam(t)}
                  onViewDetails={(t) => setDetailsTeam(t)}
                  onRequestJoin={(t) => setJoinTeam(t)}
                />
              );
            })}
          </div>
        ) : (
          <div className={styles["empty-state"]}>
            <i
              className={`fa-solid fa-users-slash ${styles["empty-icon"]}`}
              aria-hidden="true"
            />
            <h3 className={styles["empty-title"]}>
              لم يتم العثور على أي فرق مطابقة
            </h3>
            <p className={styles["empty-desc"]}>
              جرب تغيير كلمات البحث أو إعادة تعيين الفلاتر لعرض كافة الفرق
              المتاحة.
            </p>
            <button
              type="button"
              className={styles["btn-reset"]}
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setSelectedCourseId("all");
              }}
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        )
      ) : filteredAgents.length > 0 ? (
        <div className={styles["cards-grid"]}>
          {filteredAgents.map((agent) => (
            <FreeAgentCard
              key={agent.id}
              agent={agent}
              hasActiveTeamAsLeader={Boolean(myLeadTeam)}
              onInviteToTeam={(a) => handleRecruitAgent(a)}
            />
          ))}
        </div>
      ) : (
        <div className={styles["empty-state"]}>
          <i
            className={`fa-solid fa-user-graduate ${styles["empty-icon"]}`}
            aria-hidden="true"
          />
          <h3 className={styles["empty-title"]}>
            لا يوجد طلاب بدون فرق حالياً
          </h3>
          <p className={styles["empty-desc"]}>
            جرب تغيير كلمات البحث أو إعادة تعيين الفلاتر لعرض كافة الطلاب الذين
            لم ينضموا الي فريق.
          </p>
        </div>
      )}

      {/* Modals */}
      {isCreateOpen && (
        <CreateTeamModal
          courses={COURSES_PROJECTS}
          selectedCourseId={selectedCourseId}
          currentStudent={currentStudent}
          onClose={() => setIsCreateOpen(false)}
          onCreateTeam={handleCreateTeam}
        />
      )}

      {detailsTeam && (
        <TeamDetailsModal
          team={detailsTeam}
          course={COURSES_PROJECTS.find((c) => c.id === detailsTeam.courseId)}
          onClose={() => setDetailsTeam(null)}
          onShowFeedback={showToast}
        />
      )}

      {manageTeam && (
        <ManageTeamModal
          team={manageTeam}
          course={COURSES_PROJECTS.find((c) => c.id === manageTeam.courseId)}
          allTeams={teams}
          onClose={() => setManageTeam(null)}
          onUpdateTeam={handleUpdateTeam}
          onShowFeedback={showToast}
        />
      )}

      {joinTeam && (
        <JoinRequestModal
          team={joinTeam}
          course={COURSES_PROJECTS.find((c) => c.id === joinTeam.courseId)}
          currentStudent={currentStudent}
          onClose={() => setJoinTeam(null)}
          onSubmitRequest={handleSubmitJoinRequest}
        />
      )}

      {isInvitesOpen && (
        <ProjectInvitesModal
          invites={invites}
          onClose={() => setIsInvitesOpen(false)}
          onAcceptInvite={handleAcceptInvite}
          onDeclineInvite={handleDeclineInvite}
        />
      )}
    </div>
  );
}
