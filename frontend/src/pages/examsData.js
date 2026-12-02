export const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const LOCALE = "ar-u-nu-latn";

export const EXAM_TYPES = {
  midterm: { label: "الميدتيرم", tone: "warning" },
  final: { label: "النهائي", tone: "error" },
  practical: { label: "العملي والشفهي", tone: "secondary" },
  quiz: { label: "كويزات", tone: "primary" },
};

export const EXAM_STATUSES = {
  today: { label: "اليوم", tone: "error" },
  upcoming: { label: "قادم", tone: "warning" },
  completed: { label: "مكتمل", tone: "success" },
};

const DURATION_LABELS = { 1: "ساعة", 1.5: "ساعة ونصف", 2: "ساعتان" };

const makeDate = (daysOffset, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

// Mock data shaped like the planned Laravel response. `score` exists only after grading.
export const EXAMS = [
  {
    id: "ex-1",
    courseCode: "CS204",
    courseName: "هياكل البيانات والخوارزميات",
    type: "midterm",
    term: "الترم الخريفي 2026",
    doctor: "أ.د. أحمد الشناوي",
    startTime: makeDate(2, 9),
    durationHours: 2,
    hall: "مدرج 3 - مبنى العلوم",
    marks: 20,
    score: null,
    topics: [
      "القوائم المتصلة (Linked Lists)",
      "المكدس والرتل (Stacks & Queues) وتطبيقاتهما",
      "خوارزميات الترتيب والبحث الأساسية",
      "حساب التعقيد الزمني (Big-O Notation)",
    ],
    notes: "يرجى الحضور قبل بدء الامتحان بـ 15 دقيقة للتنظيم.",
  },
  {
    id: "ex-2",
    courseCode: "MM202",
    courseName: "نظم ومعالجة الوسائط المتعددة",
    type: "practical",
    term: "الترم الخريفي 2026",
    doctor: "د. سارة محمود",
    startTime: makeDate(5, 11, 30),
    durationHours: 1.5,
    hall: "معمل الوسائط المتعددة 2 - الدور الثالث",
    marks: 15,
    score: null,
    topics: [
      "معالجة وتحسين الصور الرقمية",
      "تقنيات ضغط الفيديو والصوت (Lossy vs Lossless)",
      "تطبيق عملي على تحويل فورييه (FFT)",
    ],
    notes: "الاختبار عملي على أجهزة المعمل، سجّل دخولك بحساب المنصة.",
  },
  {
    id: "ex-3",
    courseCode: "MATH211",
    courseName: "الجبر الخطي والرياضيات المتقطعة",
    type: "midterm",
    term: "الترم الخريفي 2026",
    doctor: "د. هدى فتحي",
    startTime: makeDate(8, 10),
    durationHours: 2,
    hall: "قاعة المحاضرات المركزية 1",
    marks: 20,
    score: null,
    topics: [
      "المصفوفات والعمليات الأولية على الصفوف",
      "المحددات وقاعدة كرامر",
      "فضاءات المتجهات والارتباط الخطي",
    ],
    notes: "يُمنع استخدام الآلات الحاسبة القابلة لتخزين المعادلات.",
  },
  {
    id: "ex-4",
    courseCode: "CS201",
    courseName: "البرمجة كائنية التوجه (OOP)",
    type: "final",
    term: "الترم الخريفي 2026",
    doctor: "د. محمود عبد العزيز",
    startTime: makeDate(20, 9),
    durationHours: 3,
    hall: "الصالة المغطاة - لجان الامتحانات الكبرى",
    marks: 60,
    score: null,
    topics: [
      "التغليف والوراثة وتعدد الأشكال",
      "إدارة الذاكرة والتعامل مع الاستثناءات",
      "القوالب والبرمجة العامة (Templates & Generics)",
      "أنماط التصميم الشائعة (Design Patterns)",
    ],
    notes: "امتحان نهائي تحريري يشمل منهج الفصل بالكامل.",
  },
  {
    id: "ex-5",
    courseCode: "MM206",
    courseName: "رسوم الحاسوب التفاعلية",
    type: "practical",
    term: "الترم الخريفي 2026",
    doctor: "د. رانيا يوسف",
    startTime: makeDate(-3, 10),
    durationHours: 2,
    hall: "معمل الجرافيكس 1 - مبنى الوسائط",
    marks: 15,
    score: 14,
    topics: ["خط أنابيب التصيير ثلاثي الأبعاد", "تحويلات الإحداثيات والإضاءة"],
    notes: "تم رصد الدرجات.",
  },
  {
    id: "ex-6",
    courseCode: "IT205",
    courseName: "تقنيات تطوير الويب التفاعلي",
    type: "quiz",
    term: "الترم الخريفي 2026",
    doctor: "د. طارق إبراهيم",
    startTime: makeDate(-9, 12),
    durationHours: 1,
    hall: "مدرج 1 - مبنى الحاسب الآلي",
    marks: 10,
    score: 9,
    topics: [
      "إدارة الحالة (State) في React",
      "التعامل مع واجهات REST البرمجية",
      "التصميم المتجاوب مع CSS Modules",
    ],
    notes: "تم رصد الدرجات.",
  },
];

export const getExamStatus = (exam, now) => {
  const diff = new Date(exam.startTime).getTime() - now;
  if (diff < 0) return "completed";
  return diff <= DAY_MS ? "today" : "upcoming";
};

export const formatExamDate = (isoString) =>
  new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(isoString));

export const formatExamTime = ({ startTime, durationHours }) => {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + durationHours * HOUR_MS);
  const formatter = new Intl.DateTimeFormat(LOCALE, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const durationLabel =
    DURATION_LABELS[durationHours] ?? `${durationHours} ساعات`;
  return `${formatter.format(start)} - ${formatter.format(end)} (${durationLabel})`;
};

export const getTimeRemaining = (isoString, now) => {
  const diff = Math.max(new Date(isoString).getTime() - now, 0);
  return {
    days: Math.floor(diff / DAY_MS),
    hours: Math.floor((diff % DAY_MS) / HOUR_MS),
    minutes: Math.floor((diff % HOUR_MS) / MINUTE_MS),
    seconds: Math.floor((diff % MINUTE_MS) / 1000),
  };
};
