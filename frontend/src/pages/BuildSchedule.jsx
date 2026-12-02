import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import styles from "../css/BuildSchedule.module.css";

const FORWARD_DIRECTION = 1;
const BACKWARD_DIRECTION = -1;
const SLIDE_OFFSET_PX = 40;
const ENTER_DURATION_S = 0.3;
const EXIT_DURATION_S = 0.2;
const STEP_EASE = "easeOut";
const MIN_CREDIT_HOURS = 12;
const MAX_CREDIT_HOURS = 17;

const getSlideOffset = ({ direction, shouldReduceMotion }) =>
  shouldReduceMotion ? 0 : direction * SLIDE_OFFSET_PX;

const stepVariants = {
  initial: (custom) => ({ opacity: 0, x: getSlideOffset(custom) }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: ENTER_DURATION_S, ease: STEP_EASE },
  },
  exit: (custom) => ({
    opacity: 0,
    x: -getSlideOffset(custom),
    transition: { duration: EXIT_DURATION_S, ease: STEP_EASE },
  }),
};

const DAYS_AR = {
  Saturday: "السبت",
  Sunday: "الأحد",
  Monday: "الاثنين",
  Tuesday: "الثلاثاء",
  Wednesday: "الأربعاء",
  Thursday: "الخميس",
  Friday: "الجمعة",
};

const formatTimeAr = (from, to) => {
  if (!from || !to) return "لم يُحدد بعد";
  const to12 = (t) => {
    const [h, m] = t.split(":").map(Number);
    const period = h >= 12 ? "م" : "ص";
    const hour12 = h % 12 || 12;
    return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
  };
  return `${to12(from)} - ${to12(to)}`;
};

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

// Each item needs rawDay, from and to. Touching times (end = start) are not a conflict.
const doTimesOverlap = (a, b) => {
  if (!a.rawDay || a.rawDay !== b.rawDay) return false;
  if (!a.from || !a.to || !b.from || !b.to) return false;
  return (
    timeToMinutes(a.from) < timeToMinutes(b.to) &&
    timeToMinutes(b.from) < timeToMinutes(a.to)
  );
};

const DOCTOR_MAP_AR = {
  "Dr. Ahmed Sedky": "د. أحمد صدقي",
  "Dr. Eman Abd El Latif": "د. إيمان عبد اللطيف",
  "Dr. Mohamed Walid": "د. محمد وليد",
  "Dr. Eman Hamd Allah": "د. إيمان حمد الله",
  "Dr. Mahmoud Gamal": "د. محمود جمال",
  "Dr. Eman Gouda": "د. إيمان جودة",
  "Dr. Hala Farouk": "د. هالة فاروق",
  "Dr. Emad Ashmawy": "د. عماد عشماوي",
  "Dr. Asmaa El Kady": "د. أسماء القاضي",
};

const formatPlaceAr = (place) => {
  if (!place) return "لم يُحدد بعد";
  const hallMatch = place.match(/^Hall\s*(\d+)/i);
  if (hallMatch) {
    const num = hallMatch[1];
    const isModarag = ["2", "3", "4", "5"].includes(num);
    const prefix = isModarag ? "مدرج" : "قاعة";
    return `${prefix} ${num} - الشاطبي`;
  }
  if (place === "A" || place === "B") {
    return `معمل ${place} - الشاطبي`;
  }
  if (place.includes("الشاطبي")) {
    return place;
  }
  return `${place} - الشاطبي`;
};

const COURSE_METADATA = {
  "Multimedia systems": { name: "نظم الوسائط المتعددة", code: "4170208" },
  "Game programming": { name: "برمجة الالعاب", code: "4170205" },
  "Math 2": { name: "رياضيات (2)", code: "4170102" },
  "Data structures": { name: "تراكيب بيانات", code: "4170206" },
  "Software engineering theory": {
    name: "نظرية هندسة البرمجيات",
    code: "4170207",
  },
  "Math 3": { name: "رياضيات (3)", code: "4170201" },
  "Computational tools for data science": {
    name: "ادوات حسابية لعلم البيانات",
    code: "4170204",
  },
  "Societal issues": { name: "قضايا مجتمعية", code: "40000100" },
};

const LECTURES = [
  {
    course: "Math 2",
    day: "Monday",
    from: "12:00",
    to: "13:00",
    place: "Hall 8 - Shatby",
  },
  {
    course: "Math 2",
    day: "Thursday",
    from: "16:00",
    to: "17:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 2",
    day: "Thursday",
    from: "17:00",
    to: "18:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Data structures",
    day: "Saturday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "08:00",
    to: "10:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "10:00",
    to: "12:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "16:00",
    to: "18:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Monday",
    from: "18:00",
    to: "20:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Wednesday",
    from: "12:00",
    to: "14:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Wednesday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Software engineering theory",
    day: "Sunday",
    from: "08:00",
    to: "10:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Monday",
    from: "10:00",
    to: "12:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Monday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "12:00",
    to: "14:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "16:00",
    to: "18:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "10:00",
    to: "12:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "16:00",
    to: "18:00",
    place: "Hall 10",
  },
  {
    course: "Math 3",
    day: "Sunday",
    from: "16:00",
    to: "17:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 3",
    day: "Sunday",
    from: "17:00",
    to: "18:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 3",
    day: "Wednesday",
    from: "18:00",
    to: "19:00",
    place: "Hall 4 - Shatby",
  },
  {
    course: "Math 3",
    day: "Wednesday",
    from: "19:00",
    to: "20:00",
    place: "Hall 4 - Shatby",
  },
  {
    course: "Math 3",
    day: "Thursday",
    from: "13:00",
    to: "14:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Computational tools for data science",
    day: "Saturday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Saturday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "14:00",
    to: "16:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "16:00",
    to: "18:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "18:00",
    to: "20:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "12:00",
    to: "14:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "14:00",
    to: "16:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "18:00",
    to: "20:00",
    place: "B",
  },
];

const SECTIONS = [
  {
    course: "Multimedia systems",
    day: "Saturday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Saturday",
    from: "10:00",
    to: "12:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Saturday",
    from: "12:00",
    to: "14:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Saturday",
    from: "16:00",
    to: "18:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Sunday",
    from: "12:00",
    to: "14:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Sunday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Monday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Monday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Multimedia systems",
    day: "Monday",
    from: "12:00",
    to: "14:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Monday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Monday",
    from: "16:00",
    to: "18:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Tuesday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Tuesday",
    from: "10:00",
    to: "12:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Tuesday",
    from: "12:00",
    to: "14:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Tuesday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Tuesday",
    from: "16:00",
    to: "18:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Wednesday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Wednesday",
    from: "10:00",
    to: "12:00",
    place: "A",
  },
  {
    course: "Multimedia systems",
    day: "Wednesday",
    from: "12:00",
    to: "14:00",
    place: "B",
  },
  {
    course: "Multimedia systems",
    day: "Wednesday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Saturday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Sunday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Sunday",
    from: "18:00",
    to: "20:00",
    place: "B",
  },
  {
    course: "Game programming",
    day: "Monday",
    from: "10:00",
    to: "12:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Monday",
    from: "12:00",
    to: "14:00",
    place: "B",
  },
  {
    course: "Game programming",
    day: "Monday",
    from: "14:00",
    to: "16:00",
    place: "B",
  },
  {
    course: "Game programming",
    day: "Monday",
    from: "16:00",
    to: "18:00",
    place: "B",
  },
  {
    course: "Game programming",
    day: "Monday",
    from: "18:00",
    to: "20:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Wednesday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Game programming",
    day: "Wednesday",
    from: "16:00",
    to: "18:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "08:00",
    to: "10:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "10:00",
    to: "12:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "12:00",
    to: "14:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "14:00",
    to: "16:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "16:00",
    to: "18:00",
    place: "A",
  },
  {
    course: "Game programming",
    day: "Thursday",
    from: "16:00",
    to: "18:00",
    place: "B",
  },
  {
    course: "Math 2",
    day: "Monday",
    from: "12:00",
    to: "13:00",
    place: "Hall 8 - Shatby",
  },
  {
    course: "Math 2",
    day: "Thursday",
    from: "16:00",
    to: "17:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 2",
    day: "Thursday",
    from: "17:00",
    to: "18:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Data structures",
    day: "Saturday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "08:00",
    to: "10:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "10:00",
    to: "12:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "16:00",
    to: "18:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Sunday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Monday",
    from: "18:00",
    to: "20:00",
    place: "B",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Wednesday",
    from: "12:00",
    to: "14:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Data structures",
    day: "Wednesday",
    from: "18:00",
    to: "20:00",
    place: "A",
    biweekly: true,
  },
  {
    course: "Software engineering theory",
    day: "Sunday",
    from: "08:00",
    to: "10:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Monday",
    from: "10:00",
    to: "12:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Monday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "12:00",
    to: "14:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Wednesday",
    from: "16:00",
    to: "18:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "10:00",
    to: "12:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "14:00",
    to: "16:00",
    place: "Hall 10",
  },
  {
    course: "Software engineering theory",
    day: "Thursday",
    from: "16:00",
    to: "18:00",
    place: "Hall 10",
  },
  {
    course: "Math 3",
    day: "Sunday",
    from: "16:00",
    to: "17:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 3",
    day: "Sunday",
    from: "17:00",
    to: "18:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Math 3",
    day: "Wednesday",
    from: "18:00",
    to: "19:00",
    place: "Hall 4 - Shatby",
  },
  {
    course: "Math 3",
    day: "Wednesday",
    from: "19:00",
    to: "20:00",
    place: "Hall 4 - Shatby",
  },
  {
    course: "Math 3",
    day: "Thursday",
    from: "13:00",
    to: "14:00",
    place: "Hall 9 - Shatby",
  },
  {
    course: "Computational tools for data science",
    day: "Saturday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Saturday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "14:00",
    to: "16:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "16:00",
    to: "18:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Wednesday",
    from: "18:00",
    to: "20:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "08:00",
    to: "10:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "10:00",
    to: "12:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "12:00",
    to: "14:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "14:00",
    to: "16:00",
    place: "B",
  },
  {
    course: "Computational tools for data science",
    day: "Thursday",
    from: "18:00",
    to: "20:00",
    place: "B",
  },
];

const INITIAL_COURSES = [
  {
    code: "40000056",
    name: "مقدمه في علم النفس",
    creditHours: 2,
    type: "متطلب جامعة إجباري",
    selected: false,
  },
  {
    code: "49900018",
    name: "إدارة الذات",
    creditHours: 2,
    type: "متطلب جامعة إجباري",
    selected: false,
  },
  {
    code: "4170301",
    name: "جبر خطي",
    creditHours: 2,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170201",
    name: "رياضيات (3)",
    creditHours: 2,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170208",
    name: "نظم الوسائط المتعددة",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170207",
    name: "نظرية هندسة البرمجيات",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170206",
    name: "تراكيب بيانات",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170205",
    name: "برمجة الالعاب",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170204",
    name: "ادوات حسابية لعلم البيانات",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170312",
    name: "الانظمة الذكية",
    creditHours: 3,
    type: "متطلب تخصص اختياري",
    selected: false,
  },
  {
    code: "40000100",
    name: "قضايا مجتمعية",
    creditHours: 0,
    type: "متطلب تخرج",
    selected: false,
  },
  {
    code: "40000001",
    name: "لغة عربية",
    creditHours: 2,
    type: "متطلب جامعة إجباري",
    selected: false,
  },
  {
    code: "40000002",
    name: "لغة انجليزية",
    creditHours: 2,
    type: "متطلب جامعة إجباري",
    selected: false,
  },
  {
    code: "40000052",
    name: "الإنسان والبيئة",
    creditHours: 2,
    type: "متطلب جامعة اختياري",
    selected: false,
  },
  {
    code: "40000061",
    name: "تاريخ علوم",
    creditHours: 2,
    type: "متطلب جامعة اختياري",
    selected: false,
  },
  {
    code: "40000075",
    name: "الحاسب والمجتمع",
    creditHours: 2,
    type: "متطلب جامعة اختياري",
    selected: false,
  },
  {
    code: "4170101",
    name: "رياضيات (1)",
    creditHours: 2,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170102",
    name: "رياضيات (2)",
    creditHours: 2,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170103",
    name: "مقدمة لتكنولوجيا الحاسبات",
    creditHours: 3,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170104",
    name: "الرياضيات لعلم الجوسبة",
    creditHours: 3,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170105",
    name: "فيزياء (1)",
    creditHours: 3,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170106",
    name: "فيزياء (2)",
    creditHours: 3,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170107",
    name: "مقدمة في الاحتمالات والإحصاء",
    creditHours: 2,
    type: "متطلب كلية",
    selected: false,
  },
  {
    code: "4170108",
    name: "برمجة الحاسب",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
  {
    code: "4170203",
    name: "البرمجة الشيئية",
    creditHours: 3,
    type: "متطلب تخصص إجباري",
    selected: false,
  },
];

const INITIAL_LECTURES = Array.from(new Set(LECTURES.map((l) => l.course))).map(
  (courseName) => {
    const meta = COURSE_METADATA[courseName];
    const courseLectures = LECTURES.filter(
      (l) => l.course === courseName && !("groups" in l),
    );
    return {
      courseCode: meta?.code || courseName,
      courseName: meta?.name || courseName,
      selected: false,
      selectedOptionId: null,
      options: courseLectures.map((lec, idx) => ({
        id: `lec-${courseName}-${idx}`,
        day: lec.day ? DAYS_AR[lec.day] || lec.day : "لم يُحدد بعد",
        rawDay: lec.day,
        from: lec.from,
        to: lec.to,
        time: formatTimeAr(lec.from, lec.to),
        room: formatPlaceAr(lec.place),
        instructor: DOCTOR_MAP_AR[lec.instructor] || lec.instructor,
        selected: false,
      })),
    };
  },
);

const INITIAL_SECTIONS = Array.from(new Set(SECTIONS.map((s) => s.course))).map(
  (courseName, idx) => {
    const meta = COURSE_METADATA[courseName];
    const courseSections = SECTIONS.filter((s) => s.course === courseName);
    return {
      id: `sec-${idx + 1}`,
      groupCode: meta?.code || courseName,
      name: meta?.name || courseName,
      selected: false,
      selectedSlotId: null,
      slots: courseSections.map((sec, sIdx) => ({
        id: `slot-${courseName}-${sIdx}`,
        day: DAYS_AR[sec.day] || sec.day,
        rawDay: sec.day,
        from: sec.from,
        to: sec.to,
        time: formatTimeAr(sec.from, sec.to),
        lab: formatPlaceAr(sec.place),
        instructor: sec.biweekly ? "أسبوع بعد أسبوع" : "أسبوعياً",
        selected: false,
      })),
    };
  },
);

const REVIEW_DAYS = [
  {
    day: "الأحد",
    sessionsCount: "2 حصص",
    sessions: [
      {
        time: "12:00-1:30 م",
        hall: "قاعة D11",
        course: "شبكات الحاسب",
        type: "محاضرة",
        typeClass: "badge-lecture",
      },
      {
        time: "4:00-6:00 م",
        hall: "معمل N1",
        course: "معمل الشبكات",
        type: "معمل",
        typeClass: "badge-lab",
      },
    ],
  },
  {
    day: "السبت",
    sessionsCount: "2 حصص",
    sessions: [
      {
        time: "8:00-9:30 ص",
        hall: "قاعة B12",
        course: "هياكل البيانات",
        type: "محاضرة",
        typeClass: "badge-lecture",
      },
      {
        time: "12:00-2:00 م",
        hall: "معمل L3",
        course: "معمل البرمجة",
        type: "معمل",
        typeClass: "badge-lab",
      },
    ],
  },
  {
    day: "الثلاثاء",
    sessionsCount: "2 حصص",
    sessions: [
      {
        time: "2:00-3:30 م",
        hall: "قاعة C08",
        course: "الذكاء الاصطناعي",
        type: "محاضرة",
        typeClass: "badge-lecture",
      },
      {
        time: "12:00-1:30 م",
        hall: "قاعة S02",
        course: "رياضيات متقطعة",
        type: "سكشن",
        typeClass: "badge-section",
      },
    ],
  },
  {
    day: "الاثنين",
    sessionsCount: "2 حصص",
    sessions: [
      {
        time: "10:00-11:30 ص",
        hall: "قاعة A07",
        course: "قواعد البيانات",
        type: "محاضرة",
        typeClass: "badge-lecture",
      },
      {
        time: "2:00-3:30 م",
        hall: "معمل L2",
        course: "سكشن قواعد البيانات",
        type: "سكشن",
        typeClass: "badge-section",
      },
    ],
  },
];

function CoursesStep({ courses, totalCreditHours, onToggleCourse }) {
  return (
    <div className={styles["step-card"]}>
      <div className={styles["step-header"]}>
        <div className={styles["step-title-wrap"]}>
          <h2>اختر موادك لهذا الفصل</h2>
          <p>
            حدد المقررات التي سجلتها لهذا الفصل الدراسي، مع الالتزام بالحد
            الأدنى {MIN_CREDIT_HOURS} ساعة معتمدة والحد الأقصى{" "}
            {MAX_CREDIT_HOURS} ساعة.
          </p>
        </div>
      </div>

      <div className={styles["courses-grid"]}>
        {courses.map((course) => {
          const isSelected = course.selected;
          const isLimitReached =
            !isSelected &&
            totalCreditHours + course.creditHours > MAX_CREDIT_HOURS;

          let cardClass = styles["course-card"];
          if (isSelected) {
            cardClass += ` ${styles["course-card-selected"]}`;
          } else if (isLimitReached) {
            cardClass += ` ${styles["course-card-disabled"]}`;
          }

          let indicatorClass = styles["select-indicator"];
          if (isSelected) {
            indicatorClass += ` ${styles["select-indicator-active"]}`;
          } else if (isLimitReached) {
            indicatorClass += ` ${styles["select-indicator-disabled"]}`;
          }

          return (
            <div
              key={course.code}
              className={cardClass}
              role="button"
              tabIndex={isLimitReached ? -1 : 0}
              aria-pressed={isSelected}
              aria-disabled={isLimitReached}
              onClick={() => {
                if (isLimitReached) return;
                onToggleCourse(course.code);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (isLimitReached) return;
                  onToggleCourse(course.code);
                }
              }}
            >
              <div className={styles["course-status-col"]}>
                <span className={styles["hours-tag"]}>
                  <span>{course.creditHours} ساعات معتمدة</span>
                </span>
                <span className={indicatorClass}>
                  {isSelected && <i className="fa-solid fa-check"></i>}
                </span>
              </div>

              <div className={styles["course-info-col"]}>
                <div className={styles["course-title-wrap"]}>
                  <span className={styles["category-tag"]}>{course.type}</span>
                  <span className={styles["course-code"]}>{course.code}</span>
                  <h3 className={styles["course-name"]}>{course.name}</h3>
                </div>
                {isLimitReached && (
                  <span className={styles["unavailable-note"]}>
                    يتجاوز الحد الأقصى للساعات المعتمدة
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LectureTimesStep({
  lectures,
  onSelectLectureOption,
  checkOptionConflict,
}) {
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const toggleExpand = (courseCode) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseCode)) {
        next.delete(courseCode);
      } else {
        next.add(courseCode);
      }
      return next;
    });
  };

  return (
    <div className={styles["step-card"]}>
      <div className={styles["step-header"]}>
        <div className={styles["step-title-wrap"]}>
          <h2>اختر مواعيد المحاضرات</h2>
          <p>اختر موعداً واحداً لكل مادة، وسننبهك فوراً عند وجود تعارض.</p>
        </div>
      </div>

      <div className={styles["items-grid-layout"]}>
        {lectures.map((lecture) => {
          const isOpen = expandedIds.has(lecture.courseCode);

          return (
            <div key={lecture.courseCode} className={styles["group-box"]}>
              <div
                className={styles["group-header"]}
                onClick={() => toggleExpand(lecture.courseCode)}
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleExpand(lecture.courseCode);
                  }
                }}
              >
                <div className={styles["group-meta"]}>
                  <span className={styles["status-badge"]}>
                    {lecture.selectedOptionId ? "تم الاختيار" : "اختر موعداً"}
                  </span>
                  <i
                    className={`${styles["accordion-arrow"]} ${isOpen ? "" : styles["accordion-arrow-collapsed"]
                      } fa-solid fa-chevron-up`}
                  ></i>
                </div>
                <div className={styles["group-title"]}>
                  <span className={styles["group-code"]}>
                    {lecture.courseCode}
                  </span>
                  <h3>{lecture.courseName}</h3>
                </div>
              </div>

              <div
                className={`${styles["accordion-content-wrap"]} ${isOpen ? styles["accordion-open"] : ""
                  }`}
              >
                <div className={styles["accordion-inner"]}>
                  <div className={styles["options-list"]}>
                    {lecture.options.map((opt) => {
                      const isSelected = lecture.selectedOptionId === opt.id;
                      const hasConflict =
                        !isSelected &&
                        checkOptionConflict(lecture.courseCode, opt);
                      const optClass = `${styles["option-card"]} ${isSelected ? styles["option-card-selected"] : ""} ${hasConflict ? styles["option-card-conflict"] : ""}`;

                      return (
                        <div
                          key={opt.id}
                          className={optClass}
                          role="button"
                          tabIndex={hasConflict ? -1 : 0}
                          aria-disabled={hasConflict}
                          aria-pressed={isSelected}
                          onClick={() => {
                            if (hasConflict) return;
                            onSelectLectureOption(lecture.courseCode, opt.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              if (hasConflict) return;
                              onSelectLectureOption(lecture.courseCode, opt.id);
                            }
                          }}
                        >
                          <div className={styles["option-main"]}>
                            <div className={styles["option-select-side"]}>
                              <span
                                className={`${styles["radio-circle"]} ${isSelected
                                  ? styles["radio-circle-active"]
                                  : ""
                                  } ${hasConflict
                                    ? styles["radio-circle-conflict"]
                                    : ""
                                  }`}
                              >
                                {isSelected && (
                                  <i className="fa-solid fa-check"></i>
                                )}
                              </span>
                            </div>
                            <div className={styles["instructor-info"]}>
                              <span className={styles["room-name"]}>
                                {opt.room}
                              </span>
                              <span className={styles["person-name"]}>
                                {opt.instructor}
                              </span>
                            </div>
                            <div className={styles["time-info"]}>
                              <span className={styles["day-name"]}>
                                {opt.day}
                              </span>
                              <span className={styles["time-badge"]}>
                                {opt.time}
                              </span>
                            </div>
                          </div>
                          {hasConflict && (
                            <div className={styles["conflict-warning"]}>
                              <i className="fa-solid fa-triangle-exclamation"></i>
                              <span>يوجد تعارض في هذا التوقيت</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SectionTimesStep({
  sections,
  onSelectSectionSlot,
  checkSlotConflict,
}) {
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const toggleExpand = (sectionId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  return (
    <div className={styles["step-card"]}>
      <div className={styles["step-header"]}>
        <div className={styles["step-title-wrap"]}>
          <h2>اختر مواعيد السكاشن والمعامل</h2>
          <p>أكمل جدولك بالمجموعات العملية المناسبة دون تداخل مع محاضراتك.</p>
        </div>
      </div>

      <div className={styles["items-grid-layout"]}>
        {sections.map((section) => {
          const isOpen = expandedIds.has(section.id);

          return (
            <div key={section.id} className={styles["group-box"]}>
              <div
                className={styles["group-header"]}
                onClick={() => toggleExpand(section.id)}
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleExpand(section.id);
                  }
                }}
              >
                <div className={styles["group-meta"]}>
                  <span className={styles["status-badge"]}>
                    {section.selectedSlotId ? "تم الاختيار" : "اختر موعداً"}
                  </span>
                  <i
                    className={`${styles["accordion-arrow"]} ${isOpen ? "" : styles["accordion-arrow-collapsed"]
                      } fa-solid fa-chevron-up`}
                  ></i>
                </div>
                <div className={styles["group-title"]}>
                  <span className={styles["group-code"]}>
                    {section.groupCode}
                  </span>
                  <h3>{section.name}</h3>
                </div>
              </div>

              <div
                className={`${styles["accordion-content-wrap"]} ${isOpen ? styles["accordion-open"] : ""
                  }`}
              >
                <div className={styles["accordion-inner"]}>
                  <div className={styles["slots-grid-layout"]}>
                    {section.slots.map((slot) => {
                      const isSelected = section.selectedSlotId === slot.id;
                      const hasConflict =
                        !isSelected && checkSlotConflict(section.id, slot);
                      const optClass = `${styles["option-card"]} ${isSelected ? styles["option-card-selected"] : ""} ${hasConflict ? styles["option-card-conflict"] : ""}`;

                      return (
                        <div
                          key={slot.id}
                          className={optClass}
                          role="button"
                          tabIndex={hasConflict ? -1 : 0}
                          aria-disabled={hasConflict}
                          aria-pressed={isSelected}
                          onClick={() => {
                            if (hasConflict) return;
                            onSelectSectionSlot(section.id, slot.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              if (hasConflict) return;
                              onSelectSectionSlot(section.id, slot.id);
                            }
                          }}
                        >
                          <div className={styles["option-main"]}>
                            <div className={styles["option-select-side"]}>
                              <span
                                className={`${styles["radio-circle"]} ${isSelected
                                  ? styles["radio-circle-active"]
                                  : ""
                                  } ${hasConflict
                                    ? styles["radio-circle-conflict"]
                                    : ""
                                  }`}
                              >
                                {isSelected && (
                                  <i className="fa-solid fa-check"></i>
                                )}
                              </span>
                            </div>
                            <div className={styles["instructor-info"]}>
                              <span className={styles["room-name"]}>
                                {slot.lab}
                              </span>
                              <span className={styles["person-name"]}>
                                {slot.instructor}
                              </span>
                            </div>
                            <div className={styles["time-info"]}>
                              <span className={styles["day-name"]}>
                                {slot.day}
                              </span>
                              <span className={styles["time-badge"]}>
                                {slot.time}
                              </span>
                            </div>
                          </div>
                          {hasConflict && (
                            <div className={styles["conflict-warning"]}>
                              <i className="fa-solid fa-triangle-exclamation"></i>
                              <span>يوجد تعارض في هذا التوقيت</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewStep() {
  return (
    <div className={styles["step-card"]}>
      <div className={styles["step-header"]}>
        <div className={styles["step-title-wrap"]}>
          <h2>راجع جدولك النهائي</h2>
          <p>تأكد من كل المواعيد قبل الحفظ. يمكنك الرجوع لتعديل أي اختيار.</p>
        </div>
      </div>

      <div className={styles["review-days-grid"]}>
        {REVIEW_DAYS.map((dayData, idx) => (
          <div key={idx} className={styles["day-summary-card"]}>
            <div className={styles["day-card-header"]}>
              <span className={styles["day-count-badge"]}>
                {dayData.sessionsCount}
              </span>
              <h3>{dayData.day}</h3>
            </div>
            <div className={styles["day-sessions-list"]}>
              {dayData.sessions.map((sess, sIdx) => (
                <div key={sIdx} className={styles["session-row"]}>
                  <div className={styles["session-details"]}>
                    <span className={styles["session-time"]}>{sess.time}</span>
                    <span className={styles["session-hall"]}>{sess.hall}</span>
                  </div>
                  <div className={styles["session-main-info"]}>
                    <span className={styles["session-course"]}>
                      {sess.course}
                    </span>
                    <span
                      className={`${styles["session-badge"]} ${styles[sess.typeClass]}`}
                    >
                      {sess.type}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BuildSchedule() {
  const [currentStep, setCurrentStep] = useState(1);
  const [previousStep, setPreviousStep] = useState(1);
  const [direction, setDirection] = useState(FORWARD_DIRECTION);
  const shouldReduceMotion = useReducedMotion();

  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [lectures, setLectures] = useState(INITIAL_LECTURES);
  const [sections, setSections] = useState(INITIAL_SECTIONS);

  const totalCreditHours = courses
    .filter((course) => course.selected)
    .map((course) => course.creditHours)
    .reduce((acc, curr) => acc + curr, 0);

  if (currentStep !== previousStep) {
    setPreviousStep(currentStep);
    setDirection(
      currentStep > previousStep ? FORWARD_DIRECTION : BACKWARD_DIRECTION,
    );
  }

  const handleToggleCourse = (courseCode) => {
    setCourses((prev) => {
      const target = prev.find((c) => c.code === courseCode);
      if (!target) return prev;

      if (!target.selected) {
        const currentTotal = prev
          .filter((c) => c.selected)
          .reduce((sum, c) => sum + c.creditHours, 0);
        if (currentTotal + target.creditHours > MAX_CREDIT_HOURS) return prev;
      }

      return prev.map((c) =>
        c.code === courseCode ? { ...c, selected: !c.selected } : c,
      );
    });
  };

  // ownerId lets a course ignore its own current choice when checking conflicts.
  const selectedLectures = lectures.flatMap((lec) =>
    lec.options
      .filter((opt) => opt.selected)
      .map((opt) => ({ ...opt, ownerId: lec.courseCode })),
  );
  const selectedSections = sections.flatMap((sec) =>
    sec.slots
      .filter((slot) => slot.selected)
      .map((slot) => ({ ...slot, ownerId: sec.id })),
  );

  const checkOptionConflict = (courseCode, opt) =>
    selectedLectures.some(
      (sel) => sel.ownerId !== courseCode && doTimesOverlap(opt, sel),
    ) || selectedSections.some((sel) => doTimesOverlap(opt, sel));

  const checkSlotConflict = (sectionId, slot) =>
    selectedSections.some(
      (sel) => sel.ownerId !== sectionId && doTimesOverlap(slot, sel),
    ) || selectedLectures.some((sel) => doTimesOverlap(slot, sel));

  const handleSelectLectureOption = (courseCode, optionId) => {
    const targetLecture = lectures.find((l) => l.courseCode === courseCode);
    const targetOpt = targetLecture?.options.find((o) => o.id === optionId);
    if (
      targetOpt &&
      targetLecture.selectedOptionId !== optionId &&
      checkOptionConflict(courseCode, targetOpt)
    ) {
      return;
    }

    setLectures((prev) =>
      prev.map((lec) => {
        if (lec.courseCode !== courseCode) return lec;
        const isDeselecting = lec.selectedOptionId === optionId;
        const nextOptionId = isDeselecting ? null : optionId;
        return {
          ...lec,
          selected: !isDeselecting,
          selectedOptionId: nextOptionId,
          options: lec.options.map((opt) => ({
            ...opt,
            selected: opt.id === nextOptionId,
          })),
        };
      }),
    );
  };

  const handleSelectSectionSlot = (sectionId, slotId) => {
    const targetSection = sections.find((s) => s.id === sectionId);
    const targetSlot = targetSection?.slots.find((s) => s.id === slotId);
    if (
      targetSlot &&
      targetSection.selectedSlotId !== slotId &&
      checkSlotConflict(sectionId, targetSlot)
    ) {
      return;
    }

    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const isDeselecting = sec.selectedSlotId === slotId;
        const nextSlotId = isDeselecting ? null : slotId;
        return {
          ...sec,
          selected: !isDeselecting,
          selectedSlotId: nextSlotId,
          slots: sec.slots.map((slot) => ({
            ...slot,
            selected: slot.id === nextSlotId,
          })),
        };
      }),
    );
  };

  const renderActiveStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <CoursesStep
            courses={courses}
            totalCreditHours={totalCreditHours}
            onToggleCourse={handleToggleCourse}
          />
        );
      case 2:
        return (
          <LectureTimesStep
            lectures={lectures}
            onSelectLectureOption={handleSelectLectureOption}
            checkOptionConflict={checkOptionConflict}
          />
        );
      case 3:
        return (
          <SectionTimesStep
            sections={sections}
            onSelectSectionSlot={handleSelectSectionSlot}
            checkSlotConflict={checkSlotConflict}
          />
        );
      case 4:
        return <ReviewStep />;
      default:
        return null;
    }
  };

  return (
    <>
      <div className={styles["page"]}>
        <div className={styles["container"]}>
          <header>
            <span className={styles["badge"]}>فصل الخريف 2026</span>
            <div className={styles["welcome-container"]}>
              <div className={styles["credit-hours"]}>
                <div className={styles["details"]}>
                  <p>الحد الأقصى للتسجيل</p>
                  <h3 className={styles["credit-limit"]}>
                    {MAX_CREDIT_HOURS} ساعة معتمدة
                  </h3>
                  <p className={styles["credit-current"]}>
                    المسجل حالياً:{" "}
                    <span className={styles["credit-current-value"]}>
                      {totalCreditHours} ساعة
                    </span>
                  </p>
                </div>
                <div className={styles["icon"]}>
                  <i className="fa-solid fa-graduation-cap"></i>
                </div>
              </div>
              <div className={styles["welcome-message"]}>
                <h1>أهلا بك يا عبدالله</h1>
                <p>
                  لنبدأ بتنظيم جدولك الدراسي المخصص لبدء استخدام المنصة - اختر
                  المواد التي سجلتها، ثم حدد مواعيد المحاضرات والسكاشن المناسبة
                  لك.
                </p>
                <p>
                  اتبع الخطوات الـ4 لإعداد جدول دراسي متكامل بمواعيد واضحة وبدون
                  تعارضات.
                </p>
              </div>
            </div>
            <div className={styles["steps"]}>
              <div
                className={`${styles["step"]} ${currentStep === 4 && styles["current-step"]} ${currentStep > 4 && styles["finished-step"]} ${currentStep < 4 && styles["remaining-step"]}`}
              >
                <div className={styles["step-description"]}>
                  {currentStep === 4 ? (
                    <p>الخطوة الحالية</p>
                  ) : (
                    <p>الخطوة الرابعة</p>
                  )}
                  <h4>مراجعة الجدول</h4>
                </div>
                <span className={styles["icon"]}>
                  <p>4</p>
                  <i className="fa-solid fa-check"></i>
                </span>
              </div>
              <div
                className={`${styles["step"]} ${currentStep === 3 && styles["current-step"]} ${currentStep > 3 && styles["finished-step"]} ${currentStep < 3 && styles["remaining-step"]}`}
              >
                <div className={styles["step-description"]}>
                  {currentStep === 3 ? (
                    <p>الخطوة الحالية</p>
                  ) : (
                    <p>الخطوة الثالثة</p>
                  )}
                  <h4>السكاشن والمعامل</h4>
                </div>
                <span className={styles["icon"]}>
                  <p>3</p>
                  <i className="fa-solid fa-check"></i>
                </span>
              </div>
              <div
                className={`${styles["step"]} ${currentStep === 2 && styles["current-step"]} ${currentStep > 2 && styles["finished-step"]} ${currentStep < 2 && styles["remaining-step"]}`}
              >
                <div className={styles["step-description"]}>
                  {currentStep === 2 ? (
                    <p>الخطوة الحالية</p>
                  ) : (
                    <p>الخطوة الثانية</p>
                  )}
                  <h4>مواعيد المحاضرات</h4>
                </div>
                <span className={styles["icon"]}>
                  <p>2</p>
                  <i className="fa-solid fa-check"></i>
                </span>
              </div>
              <div
                className={`${styles["step"]} ${currentStep === 1 && styles["current-step"]} ${currentStep > 1 && styles["finished-step"]}`}
              >
                <div className={styles["step-description"]}>
                  {currentStep === 1 ? (
                    <p>الخطوة الحالية</p>
                  ) : (
                    <p>الخطوة الأولى</p>
                  )}
                  <h4>اختيار المواد</h4>
                </div>
                <span className={styles["icon"]}>
                  <p>1</p>
                  <i className="fa-solid fa-check"></i>
                </span>
              </div>
            </div>
          </header>
          <main className={styles["wrapper"]}>
            <AnimatePresence
              mode="wait"
              custom={{ direction, shouldReduceMotion }}
            >
              <motion.div
                key={currentStep}
                className={styles["step-panel"]}
                custom={{ direction, shouldReduceMotion }}
                variants={stepVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                {renderActiveStep()}
              </motion.div>
            </AnimatePresence>
          </main>
          <footer className={styles["actions-bar"]}>
            <span className={styles["auto-save-note"]}>
              يتم حفظ اختياراتك تلقائياً
            </span>
            <div className={styles["nav-buttons-group"]}>
              <button
                type="button"
                className={styles["prev-btn"]}
                onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                disabled={currentStep === 1}
              >
                السابق
              </button>
              <button
                type="button"
                className={styles["next-btn"]}
                onClick={() => setCurrentStep((s) => Math.min(4, s + 1))}
              >
                {currentStep === 4 ? "حفظ الجدول" : "المتابعة"}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
