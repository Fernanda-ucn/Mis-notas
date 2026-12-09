import { getSemesterCourseOverview } from "./semester-grades.js?v=20261209-3";

export function localDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function daysUntil(date) {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return null;
  const target = Date.UTC(year, month - 1, day);
  const today = new Date();
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - start) / 864e5);
}

export function createId(prefix = "item") {
  const random = globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
}

export function allCourseAttempts(state) {
  return (state.sems || []).flatMap((semester, semesterIndex) =>
    (semester.r || []).map((course, courseIndex) => ({
      semester,
      semesterIndex,
      course,
      courseIndex
    }))
  );
}

export function uniqueCourseNames(state) {
  const activeSemesterIndex = state.enrollmentSem ?? state.sem;
  const semester = state.sems?.[activeSemesterIndex];
  if (!semester) return [];
  const normalize = value => String(value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  const curriculumCourses = (state.curriculum?.courses || [])
    .filter(course => Number(course.semester) === Number(activeSemesterIndex) + 1)
    .map(curriculumCourse => {
      const enrolledCourse = (semester.r || []).find(course =>
        course.curriculumCourseId === curriculumCourse.id || normalize(course.n) === normalize(curriculumCourse.name)
      );
      return { name: enrolledCourse?.n || curriculumCourse.name, curriculumCourse, enrolledCourse };
    });
  const enrolledNames = new Set(curriculumCourses.map(item => normalize(item.name)));
  const manualCourses = (semester.r || [])
    .filter(course => !enrolledNames.has(normalize(course.n)))
    .map(course => ({ name: course.n, enrolledCourse: course }));
  const candidates = [...curriculumCourses, ...manualCourses];

  return [...new Set(candidates.filter(candidate => {
    const attempt = candidate.enrolledCourse;
    if (attempt) {
      const overview = getSemesterCourseOverview(attempt, semester);
      return !(overview.status === "approved" && overview.finalGradeIsClosed);
    }
    const attempts = allCourseAttempts(state).filter(item =>
      candidate.curriculumCourse?.id
        ? item.course.curriculumCourseId === candidate.curriculumCourse.id
        : normalize(item.course.n) === normalize(candidate.name)
    ).sort((a, b) => b.semesterIndex - a.semesterIndex);
    if (!attempts.length) return true;
    const latest = attempts[0];
    const overview = getSemesterCourseOverview(latest.course, latest.semester);
    return !(overview.status === "approved" && overview.finalGradeIsClosed);
  }).map(candidate => candidate.name).filter(Boolean))];
}

export function calendarEventId(event, index = 0) {
  return event.id || `legacy-${event.f || ""}-${event.r || ""}-${event.t || ""}-${index}`;
}
