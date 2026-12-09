import { getSemesterCourseOverview } from "./semester-grades.js?v=20261209-1";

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
  const semester = state.sems?.[state.sem];
  if (!semester || semester.done) return [];
  return [...new Set((semester.r || [])
    .filter(course => {
      const overview = getSemesterCourseOverview(course, semester);
      return !(overview.status === "approved" && overview.finalGradeIsClosed);
    })
    .map(course => course.n)
    .filter(Boolean))];
}

export function calendarEventId(event, index = 0) {
  return event.id || `legacy-${event.f || ""}-${event.r || ""}-${event.t || ""}-${index}`;
}
