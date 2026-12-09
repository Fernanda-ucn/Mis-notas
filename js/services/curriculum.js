import { nuevo } from "./calculations.js?v=20261209-3";
import { createId } from "./academic-context.js?v=20261209-3";
import { getSemesterCourseOverview } from "./semester-grades.js?v=20261209-3";

const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();

function hasRecordedGrades(course) {
  return course.historicalFinalGrade !== undefined && course.historicalFinalGrade !== "" ||
    course.nex !== undefined && course.nex !== "" ||
    (course.ev || []).some(evaluation => evaluation.v !== undefined && evaluation.v !== "");
}

export function syncCurriculumCourses(state) {
  const curriculumCourses = state.curriculum?.courses || [];
  if (!curriculumCourses.length) return false;
  let changed = false;
  state.sems = state.sems || [];
  while (state.sems.length < 10) state.sems.push({ n: `Semestre ${state.sems.length + 1}`, r: [] });
  state.sems.forEach(semester => { if (!Array.isArray(semester.r)) { semester.r = []; changed = true; } });

  const missing = [];
  for (const curriculumCourse of curriculumCourses) {
    if (!curriculumCourse.id) { curriculumCourse.id = createId("curriculum"); changed = true; }
    const semesterIndex = Math.max(0, (Number(curriculumCourse.semester) || 1) - 1);
    while (state.sems.length <= semesterIndex) state.sems.push({ n: `Semestre ${state.sems.length + 1}`, r: [] });
    const attempts = state.sems.flatMap((semester, index) => semester.r.map(course => ({ course, index })));
    const linked = attempts.find(attempt => attempt.course.curriculumCourseId === curriculumCourse.id);
    if (linked) {
      for (const attempt of attempts.filter(attempt => attempt.course.curriculumCourseId === curriculumCourse.id)) {
        if (attempt.course.n !== curriculumCourse.name) {
          attempt.course.n = curriculumCourse.name;
          changed = true;
        }
      }
      if (linked.course.plannedFromCurriculum && !hasRecordedGrades(linked.course)) {
        const target = state.sems[semesterIndex];
        if (linked.index !== semesterIndex && !target.r.some(course => course.curriculumCourseId === curriculumCourse.id)) {
          state.sems[linked.index].r.splice(state.sems[linked.index].r.indexOf(linked.course), 1);
          target.r.push(linked.course);
          changed = true;
        }
      }
      continue;
    }

    const targetSemester = state.sems[semesterIndex];
    const existing = targetSemester.r.find(course => normalize(course.n) === normalize(curriculumCourse.name));
    if (existing) {
      existing.curriculumCourseId = curriculumCourse.id;
      changed = true;
      continue;
    }
    missing.push({ curriculumCourse, semesterIndex });
  }

  const activeIds = new Set(curriculumCourses.map(course => course.id));
  for (const semester of state.sems) {
    for (let courseIndex = (semester.r || []).length - 1; courseIndex >= 0; courseIndex--) {
      const semesterCourse = semester.r[courseIndex];
      if (semesterCourse.curriculumCourseId && !activeIds.has(semesterCourse.curriculumCourseId)) {
        if (!hasRecordedGrades(semesterCourse)) semester.r.splice(courseIndex, 1);
        else {
          semesterCourse.curriculumCourseId = null;
          semesterCourse.plannedFromCurriculum = false;
        }
        changed = true;
      }
    }
  }
  for (let semesterIndex = 0; semesterIndex < state.sems.length; semesterIndex++) {
    const unmatched = missing.filter(item => item.semesterIndex === semesterIndex);
    const candidates = state.sems[semesterIndex].r.filter(course =>
      hasRecordedGrades(course) && (!course.curriculumCourseId || !activeIds.has(course.curriculumCourseId))
    );
    if (unmatched.length === 1 && candidates.length === 1) {
      const { curriculumCourse } = unmatched[0];
      const semesterCourse = candidates[0];
      const curriculumSlotIsElective = /electiv/i.test(curriculumCourse.name);
      const notesNameIsElective = /electiv/i.test(semesterCourse.n);
      if (curriculumSlotIsElective && !notesNameIsElective) curriculumCourse.name = semesterCourse.n;
      else semesterCourse.n = curriculumCourse.name;
      semesterCourse.curriculumCourseId = curriculumCourse.id;
      missing.splice(missing.indexOf(unmatched[0]), 1);
      changed = true;
    }
  }

  for (const { curriculumCourse, semesterIndex } of missing) {
    const targetSemester = state.sems[semesterIndex];
    targetSemester.r.push({ ...nuevo(curriculumCourse.name), curriculumCourseId: curriculumCourse.id, plannedFromCurriculum: true });
    changed = true;
  }
  return changed;
}

export function curriculumStatus(courseName, state) {
  const normalized = String(courseName || "").trim().toLocaleLowerCase();
  const attempts = (state.sems || []).flatMap((semester, semesterIndex) => (semester.r || [])
    .filter(course => String(course.n || "").trim().toLocaleLowerCase() === normalized)
    .map(course => ({ course, semester, semesterIndex })));
  if (!attempts.length) return "pending";
  const latest = attempts.sort((a, b) => b.semesterIndex - a.semesterIndex)[0];
  if (!latest.semester.done) {
    if (latest.course.plannedFromCurriculum && latest.semesterIndex !== (state.enrollmentSem ?? state.sem)) return "pending";
    return "in-progress";
  }
  const result = getSemesterCourseOverview(latest.course, latest.semester);
  return result.status;
}

export function curriculumPrerequisiteInfo(curriculumCourse, curriculum, state) {
  const known = new Set((curriculum.courses || []).map(course => course.name.trim().toLocaleLowerCase()));
  const missing = (curriculumCourse.prerequisites || []).filter(name => !known.has(name.trim().toLocaleLowerCase()));
  const blockers = (curriculumCourse.prerequisites || [])
    .filter(name => known.has(name.trim().toLocaleLowerCase()))
    .filter(name => curriculumStatus(name, state) !== "approved");
  return { missing, blockers };
}

export function curriculumProgress(curriculum, state) {
  const courses = curriculum?.courses || [];
  const approved = courses.filter(course => curriculumStatus(course.name, state) === "approved").length;
  return { total: courses.length, approved, percent: courses.length ? Math.round(approved / courses.length * 100) : 0 };
}
