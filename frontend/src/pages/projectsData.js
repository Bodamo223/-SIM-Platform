// projectsData.js - Realistic data & helpers for SIM Platform Projects Hub

export const CURRENT_STUDENT = {
  id: "20230101",
  name: "أحمد محمد العوضي",
  level: "المستوى الثالث",
  department: "SIM",
  email: "ahmed.elawady@sci.asu.edu.eg",
  role: "Frontend Developer",
  avatar: "أع",
  skills: ["React", "JavaScript", "CSS Modules", "UI/UX"],
  lookingForTeam: false,
};

export const AVAILABLE_ROLES = [
  "مصمم واجهات وتجربة مستخدم (UI/UX Designer)",
  "مطور واجهات أمامية (Frontend Developer)",
  "مطور نظم خلفية وقواعد بيانات (Backend Architect)",
  "مطور تطبيقات جوال (Mobile Developer)",
  "مهندس سحابي وعمليات (DevOps & Cloud)",
  "أخصائي ذكاء اصطناعي (AI & Machine Learning)",
  "مهندس جودة وتوثيق (QA & Tech Writer)",
];

export const COURSES_PROJECTS = [
  {
    id: "cs302",
    code: "CS302",
    courseName: "هندسة البرمجيات",
    title: "نظام إدارة مشاريع وتوثيق متكامل (SIM Agile Workspace)",
    doctor: "أ.د. محمد الشريف",
    doctorOffice: "مكتب: 2A-104 · مبنى الحاسبات",
    doctorTitle: "أستاذ هندسة البرمجيات والأنظمة الموزعة",
    assistant: "م. أحمد رضوان",
    deadline: "2026-12-15T23:59:00",
    minMembers: 3,
    maxMembers: 5,
    marks: 30,
    currentMilestone: "المرحلة الحالية: النموذج الأولي واختبار واجهات المستخدم (Midterm Prototype)",
    milestones: [
      { id: 1, name: "1. المقترح وفكرة المشروع", percent: 100, status: "completed", note: "تم التقييم والاعتماد من د. محمد الشريف" },
      { id: 2, name: "2. النموذج الأولي والواجهات", percent: 60, status: "active", note: "التسليم الجزئي لمراجعة الكود: متبقي 12 يوماً" },
      { id: 3, name: "3. التسليم النهائي والمناقشة", percent: 0, status: "scheduled", note: "موعد المناقشات: 15-18 ديسمبر 2026" },
    ],
    description:
      "تطوير منصة ويب متكاملة لإدارة دورة حياة البرمجيات بأسلوب Agile، تشمل تتبع المهام (Sprint Board)، وتوثيق المتطلبات (SRS)، وإصدار التقارير للمشرفين.",
    deliverables: [
      "مستند مواصفات المتطلبات (SRS Document)",
      "مستودع الكود المصدري على GitHub مع Git Flow سليم",
      "عرض تقديمي تجريبي (Working Prototype Demo)",
    ],
  },
  {
    id: "is301",
    code: "IS301",
    courseName: "نظم قواعد البيانات",
    title: "نظام قاعدة بيانات وإدارة العمليات لمستشفى جامعي",
    doctor: "د. سحر عبد الرحمن",
    doctorOffice: "مكتب: 3B-201 · مبنى العلوم",
    doctorTitle: "أستاذ مشارك في علوم البيانات وقواعد البيانات",
    assistant: "م. دينا عادل",
    deadline: "2026-12-05T23:59:00",
    minMembers: 3,
    maxMembers: 4,
    marks: 25,
    currentMilestone: "المرحلة الحالية: تصميم مخطط ERD والجداول العلائقية المطبّعة (Normalization)",
    milestones: [
      { id: 1, name: "1. تحليل المتطلبات والكيانات", percent: 100, status: "completed", note: "معتمد من د. سحر" },
      { id: 2, name: "2. مخطط ERD وكود إنشاء الجداول", percent: 75, status: "active", note: "جاري مراجعة القيود والمفاتيح الأجنبية" },
      { id: 3, name: "3. الاستعلامات وإجراءات التخزين والمناقشة", percent: 0, status: "scheduled", note: "الموعد: 5 ديسمبر 2026" },
    ],
    description:
      "تحليل وتصميم مخطط ERD متقدم وتطبيق قاعدة بيانات علائقية كاملة مع Triggers و Stored Procedures وواجهة مستخدم تفاعلية لإدارة العيادات والأطباء والسجلات.",
    deliverables: [
      "مخطط الكيانات والعلاقات (ERD & Normalization BCNF)",
      "ملف إعداد قاعدة البيانات SQL مع عينة بيانات كاملة",
      "واجهة مستخدم لإجراء الاستعلامات الحيوية",
    ],
  },
  {
    id: "it305",
    code: "IT305",
    courseName: "تقنيات وتطوير الويب",
    title: "بوابة تفاعلية للخدمات والأنشطة الطلابية بقسم SIM",
    doctor: "د. خالد النجار",
    doctorOffice: "مكتب: 1C-112 · قسم تكنولوجيا المعلومات",
    doctorTitle: "أستاذ تطوير الويب والوسائط الرقمية",
    assistant: "م. محمد فوزي",
    deadline: "2026-11-28T23:59:00",
    minMembers: 2,
    maxMembers: 4,
    marks: 20,
    currentMilestone: "المرحلة الحالية: تكامل المكونات والربط مع الواجهات البرمجية (REST APIs Integration)",
    milestones: [
      { id: 1, name: "1. هيكل الصفحات وتصميم Figma", percent: 100, status: "completed", note: "اعتماد الـ Design System" },
      { id: 2, name: "2. بناء مكونات React وإدارة الحالة", percent: 50, status: "active", note: "جاري برمجة التوجيه والمصادقة" },
      { id: 3, name: "3. النشر النهائي والاختبار التفاعلي", percent: 0, status: "scheduled", note: "الموعد: 28 نوفمبر 2026" },
    ],
    description:
      "بناء تطبيق ويب SPA ديناميكي باستخدام React مع تصميم متجاوب فائق الجودة، ونظام مصادقة، وإشعارات فورية، ودعم الوضع الليلي.",
    deliverables: [
      "تصميم Figma مع الالتزام بالـ Design System",
      "كود React نظيف يعتمد CSS Modules ومكونات قابلة لإعادة الاستخدام",
      "نشر مباشر (Live Production Deployment)",
    ],
  },
  {
    id: "ai401",
    code: "AI401",
    courseName: "الذكاء الاصطناعي وتعلم الآلة",
    title: "نموذج تصنيف وتشخيص الصور الطبية باستخدام Deep Learning",
    doctor: "أ.د. أسامة فاروق",
    doctorOffice: "مكتب: 4A-402 · معمل الذكاء الاصطناعي",
    doctorTitle: "أستاذ الرؤية الحاسوبية والتعلم العميق",
    assistant: "م. كريم سامي",
    deadline: "2026-12-22T23:59:00",
    minMembers: 3,
    maxMembers: 5,
    marks: 35,
    currentMilestone: "المرحلة الحالية: تدريب شبكة CNN وتحسين مقاييس الدقة (Model Fine-Tuning)",
    milestones: [
      { id: 1, name: "1. جمع وتنظيف البيانات الطبية", percent: 100, status: "completed", note: "تم اعتماد الـ Dataset" },
      { id: 2, name: "2. معمارية الشبكة والتدريب الأولي", percent: 80, status: "active", note: "دقة النموذج الحالية: 88.4%" },
      { id: 3, name: "3. واجهة العرض التفاعلية والمناقشة النهائية", percent: 0, status: "scheduled", note: "الموعد: 22 ديسمبر 2026" },
    ],
    description:
      "تدريب وتقييم شبكة عصبية التفافية (CNN) لتشخيص الأشعة الطبية بدقة تتجاوز 90%، مع ربط النموذج بواجهة تطبيق تفاعلية سهلة الاستخدام للطاقم الطبي.",
    deliverables: [
      "دفتر Jupyter موثق لخطوات تنظيف البيانات وتدريب النموذج",
      "تقرير تحليلي لمقاييس الدقة ومصفوفة الالتباس (Confusion Matrix)",
      "واجهة API أو Web Demo للاختبار الفوري",
    ],
  },
];

// Academic directory used to validate student ID when leaders invite peers
export const STUDENTS_DIRECTORY = [
  {
    id: "20230101",
    name: "أحمد محمد العوضي",
    level: "السنة الثالثة",
    gpa: "4.65",
    department: "SIM",
    role: "Frontend Developer",
    skills: ["React", "JavaScript", "CSS Modules"],
  },
  {
    id: "20230114",
    name: "سارة إبراهيم الشناوي",
    level: "السنة الثالثة",
    gpa: "4.78",
    department: "SIM",
    role: "UI/UX Designer",
    skills: ["Figma", "Design Systems", "User Research"],
  },
  {
    id: "20230145",
    name: "خالد بن إبراهيم التميمي",
    level: "السنة الثالثة",
    gpa: "4.82",
    department: "SIM",
    role: "UI/UX Designer",
    skills: ["Figma", "Design Systems", "Tailwind Tokens"],
  },
  {
    id: "20230128",
    name: "كريم طارق عبد الله",
    level: "السنة الثالثة",
    gpa: "4.52",
    department: "SIM",
    role: "Backend Developer",
    skills: ["Laravel", "PHP", "MySQL", "REST API"],
  },
  {
    id: "20230155",
    name: "يوسف محمود خالد",
    level: "السنة الثالثة",
    gpa: "4.40",
    department: "SIM",
    role: "Mobile Developer",
    skills: ["Flutter", "Dart", "Firebase"],
  },
  {
    id: "20230182",
    name: "مريم حسن القاضي",
    level: "السنة الرابعة",
    gpa: "4.91",
    department: "SIM",
    role: "AI & ML Specialist",
    skills: ["Python", "TensorFlow", "Computer Vision"],
  },
  {
    id: "20230190",
    name: "عمر وائل البحيري",
    level: "السنة الثالثة",
    gpa: "4.70",
    department: "SIM",
    role: "Full Stack Engineer",
    skills: ["Node.js", "Express", "React", "PostgreSQL"],
  },
  {
    id: "20230205",
    name: "نور الدين السيد",
    level: "السنة الثالثة",
    gpa: "4.35",
    department: "SIM",
    role: "QA & Tech Writer",
    skills: ["Documentation", "Manual Testing", "Git"],
  },
  {
    id: "20230219",
    name: "هبة مصطفى رضوان",
    level: "السنة الثانية",
    gpa: "4.60",
    department: "SIM",
    role: "Frontend Developer",
    skills: ["HTML5", "CSS3", "JavaScript"],
  },
  {
    id: "20230230",
    name: "زياد عمرو الشافعي",
    level: "السنة الثالثة",
    gpa: "4.75",
    department: "SIM",
    role: "DevOps & Cloud",
    skills: ["Docker", "Linux", "CI/CD"],
  },
  {
    id: "20230891",
    name: "ريان الحربي",
    level: "السنة الثالثة",
    gpa: "4.68",
    department: "SIM",
    role: "Frontend Developer",
    skills: ["React", "Tailwind", "REST APIs"],
  },
];

export const INITIAL_TEAMS = [
  {
    id: "team-1",
    courseId: "cs302",
    name: "Coders of Tomorrow",
    topic: "منصة SprintFlow لإدارة المشاريع الجامعية بأسلوب Agile",
    description:
      "نقوم ببناء نظام شامل للطلاب لمتابعة تسليمات التكليفات وتنظيم السبرينتات الأسبوعية بين أعضاء الفريق بصورة تلقائية وسلسة.",
    leaderId: "20230101", // Current student is the leader
    leaderName: "أحمد محمد العوضي",
    techStack: ["React", "Laravel", "MySQL", "Figma"],
    lookingForRoles: ["UI/UX Designer", "DevOps Engineer"],
    status: "open",
    members: [
      {
        id: "20230101",
        name: "أحمد محمد العوضي",
        role: "Team Leader / Frontend",
        isLeader: true,
        joinedAt: "2026-10-01",
      },
      {
        id: "20230128",
        name: "كريم طارق عبد الله",
        role: "Backend Architect",
        isLeader: false,
        joinedAt: "2026-10-02",
      },
      {
        id: "20230205",
        name: "نور الدين السيد",
        role: "QA & Technical Writer",
        isLeader: false,
        joinedAt: "2026-10-04",
      },
    ],
    maxCapacity: 5,
    links: {
      github: "https://github.com/sim-platform/sprint-flow",
      figma: "https://figma.com/@sim-design/sprintflow-mockup",
      drive: "https://drive.google.com/drive/folders/sim-cs302-team1",
    },
    joinRequests: [
      {
        id: "req-1",
        studentId: "20230114",
        studentName: "سارة إبراهيم الشناوي",
        studentRole: "UI/UX Designer",
        note: "مرحباً يا شباب، أنا مصممة واجهات ومتحمسة جداً لأشتغل معاكم على الـ Design System وتجربة المستخدم.",
        submittedAt: "منذ ساعتين",
      },
    ],
    invitedStudentIds: ["20230230"],
  },
  {
    id: "team-2",
    courseId: "cs302",
    name: "Binary Mavericks",
    topic: "أداة المراجعة التلقائية لكود الطلاب (AutoGrader Pro)",
    description:
      "فريقنا يعمل على أداة تحليل أمني ومقارنة التشابه بين الأكواد المرفوعة لمنع الانتحال وفحص جودة الكود.",
    leaderId: "20230190",
    leaderName: "عمر وائل البحيري",
    techStack: ["Node.js", "Docker", "Python", "React"],
    lookingForRoles: [],
    status: "full",
    members: [
      { id: "20230190", name: "عمر وائل البحيري", role: "Team Leader", isLeader: true, joinedAt: "2026-09-28" },
      { id: "20230155", name: "يوسف محمود خالد", role: "Full Stack", isLeader: false, joinedAt: "2026-09-29" },
      { id: "20230230", name: "زياد عمرو الشافعي", role: "DevOps", isLeader: false, joinedAt: "2026-09-30" },
      { id: "20230182", name: "مريم حسن القاضي", role: "Code Analyzer", isLeader: false, joinedAt: "2026-10-01" },
      { id: "20230219", name: "هبة مصطفى رضوان", role: "Frontend UI", isLeader: false, joinedAt: "2026-10-02" },
    ],
    maxCapacity: 5,
    links: {
      github: "https://github.com/sim-platform/autograder-pro",
      figma: "",
      drive: "https://drive.google.com/drive/folders/autograder-cs302",
    },
    joinRequests: [],
    invitedStudentIds: [],
  },
  {
    id: "team-3",
    courseId: "is301",
    name: "Data Guardians",
    topic: "قاعدة بيانات مستشفى عين شمس التخصصي وقسم الطوارئ",
    description:
      "تصميم قاعدة بيانات علائقية متقدمة تدعم التوزيع الجغرافي وحساب فترات الانتظار ومتابعة الأدوية المنتهية الصلاحية.",
    leaderId: "20230128",
    leaderName: "كريم طارق عبد الله",
    techStack: ["PostgreSQL", "Stored Procedures", "PHP", "Tailwind"],
    lookingForRoles: ["Frontend Developer"],
    status: "open",
    members: [
      { id: "20230128", name: "كريم طارق عبد الله", role: "Team Leader / DB Admin", isLeader: true, joinedAt: "2026-10-05" },
      { id: "20230205", name: "نور الدين السيد", role: "System Analyst", isLeader: false, joinedAt: "2026-10-06" },
    ],
    maxCapacity: 4,
    links: {
      github: "https://github.com/sim-platform/hospital-dbms",
      figma: "",
      drive: "https://drive.google.com/drive/folders/data-guardians-is301",
    },
    joinRequests: [],
    invitedStudentIds: [],
  },
  {
    id: "team-4",
    courseId: "it305",
    name: "WebCrafters",
    topic: "منصة SIM Community للتبادل المعرفي وتلخيص المحاضرات",
    description:
      "تطبيق ويب فائق السرعة يسمح للطلاب بمشاركة ملخصات المقررات والأسئلة السابقة والتصويت على جودتها بنظام Upvotes.",
    leaderId: "20230114",
    leaderName: "سارة إبراهيم الشناوي",
    techStack: ["React", "CSS Modules", "Express", "MongoDB"],
    lookingForRoles: ["Backend Engineer"],
    status: "open",
    members: [
      { id: "20230114", name: "سارة إبراهيم الشناوي", role: "Team Leader / UI Designer", isLeader: true, joinedAt: "2026-10-08" },
      { id: "20230219", name: "هبة مصطفى رضوان", role: "Frontend Developer", isLeader: false, joinedAt: "2026-10-09" },
    ],
    maxCapacity: 4,
    links: {
      github: "https://github.com/sim-platform/sim-community",
      figma: "https://figma.com/@sara/sim-community-wireframe",
      drive: "",
    },
    joinRequests: [],
    invitedStudentIds: [],
  },
  {
    id: "team-5",
    courseId: "ai401",
    name: "Visionary AI",
    topic: "تشخيص أورام الرئة في صور الأشعة المقطعية باستخدام ResNet-50",
    description:
      "بناء شبكة تدريبية عميقة باستخدام PyTorch لمعالجة صور الأشعة المقطعية ومساعدة الأطباء في رصد الكتل غير الطبيعية.",
    leaderId: "20230182",
    leaderName: "مريم حسن القاضي",
    techStack: ["Python", "PyTorch", "FastAPI", "OpenCV"],
    lookingForRoles: ["Full Stack / Demo Developer"],
    status: "open",
    members: [
      { id: "20230182", name: "مريم حسن القاضي", role: "Team Leader / ML Engineer", isLeader: true, joinedAt: "2026-10-03" },
      { id: "20230190", name: "عمر وائل البحيري", role: "FastAPI Backend", isLeader: false, joinedAt: "2026-10-05" },
    ],
    maxCapacity: 5,
    links: {
      github: "https://github.com/sim-platform/lung-cancer-vision",
      figma: "",
      drive: "https://drive.google.com/drive/folders/visionary-ai-401",
    },
    joinRequests: [],
    invitedStudentIds: [],
  },
];

export const INITIAL_FREE_AGENTS = [
  {
    id: "agent-1",
    studentId: "20230114",
    name: "سارة إبراهيم الشناوي",
    level: "المستوى الثالث",
    preferredRole: "UI/UX Designer",
    bio: "أبحث عن فريق جاد في مادة CS302 أو AI401. متمكنة في Figma وتصميم تجربة المستخدم والنماذج التفاعلية.",
    skills: ["Figma", "Design Systems", "Prototyping", "UX Research"],
    contact: {
      email: "sara.ibrahim@sci.asu.edu.eg",
      whatsapp: "+201012345678",
    },
    interestedCourses: ["cs302", "ai401"],
  },
  {
    id: "agent-2",
    studentId: "20230155",
    name: "يوسف محمود خالد",
    level: "المستوى الثالث",
    preferredRole: "Mobile & Frontend Developer",
    bio: "متاح للانضمام لفريق في مقرر IT305 أو IS301، خبرة في Flutter و React وبناء واجهات سريعة ومتجاوبة.",
    skills: ["Flutter", "React", "JavaScript", "REST APIs"],
    contact: {
      email: "youssef.khaled@sci.asu.edu.eg",
      whatsapp: "+201098765432",
    },
    interestedCourses: ["it305", "is301"],
  },
  {
    id: "agent-3",
    studentId: "20230230",
    name: "زياد عمرو الشافعي",
    level: "المستوى الثالث",
    preferredRole: "DevOps & Cloud Engineer",
    bio: "أرغب بالانضمام لفريق يحتاج إعداد بيئة Docker وسيرفرات الاستضافة و CI/CD Pipelines.",
    skills: ["Docker", "Linux", "GitHub Actions", "Nginx"],
    contact: {
      email: "ziad.amr@sci.asu.edu.eg",
      whatsapp: "+201123456789",
    },
    interestedCourses: ["cs302", "it305"],
  },
];

export const INITIAL_INVITES = [
  {
    id: "inv-1",
    teamId: "team-4",
    teamName: "WebCrafters",
    courseId: "it305",
    courseCode: "IT305",
    courseName: "تقنيات وتطوير الويب",
    inviterName: "سارة إبراهيم الشناوي",
    inviterRole: "Team Leader",
    roleOffered: "Frontend Lead",
    message: "أهلاً أحمد، نحتاج خبرتك القوية في React و CSS Modules لبناء واجهات منصة SIM Community معنا!",
    invitedAt: "منذ 3 ساعات",
  },
];

export const formatProjectDeadline = (isoString) => {
  const date = new Date(isoString);
  return date.toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export const getDaysRemaining = (isoString) => {
  const diff = new Date(isoString) - new Date();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days > 0 ? days : 0;
};
