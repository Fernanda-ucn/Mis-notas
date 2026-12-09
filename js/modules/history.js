import { f, num } from "../services/calculations.js?v=20261209-10";
import { getSemesterCourseOverview } from "../services/semester-grades.js?v=20261209-10";
import { curriculumCourseAttempts } from "../services/curriculum.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

const labels = { approved: "Aprobado", failed: "Reprobado", pending: "Pendiente", "in-progress": "En curso" };

export function renderHistory(state) {
  const visibleSemesters = (state.sems || []).map((semester, index) => ({ semester, index })).filter(({ semester, index }) =>
    index <= (state.enrollmentSem ?? state.sem) || semester.done || (semester.r || []).some(course => !course.plannedFromCurriculum || course.closed || num(course.nex) !== null || (course.ev || []).some(evaluation => evaluation.exam === true && num(evaluation.v) !== null))
  );
  const semesters = visibleSemesters.map(({ semester, index: semesterIndex }) => {
    const courses = (semester.r || []).map(course => {
      const overview = getSemesterCourseOverview(course, semester);
      const status = semester.done || overview.finalGradeIsClosed ? overview.status : course.plannedFromCurriculum && semesterIndex !== (state.enrollmentSem ?? state.sem) ? "pending" : "in-progress";
      const attempts = curriculumCourseAttempts({ id: course.curriculumCourseId, name: course.n }, state);
      const attemptIndex = attempts.findIndex(item => item.course === course && item.semesterIndex === semesterIndex);
      const laterAttempt = (state.sems || []).slice(semesterIndex + 1).findIndex(item =>
        (item.r || []).some(entry => entry.n.trim().toLocaleLowerCase() === course.n.trim().toLocaleLowerCase())
      );
      return { course, overview, status, attemptNumber: attemptIndex < 0 ? 0 : attemptIndex + 1, retakenAt: laterAttempt < 0 ? -1 : semesterIndex + 1 + laterAttempt };
    });
    const averageGrades = courses.map(item => semester.done ? item.overview.finalGrade : item.overview.finalGrade ?? item.overview.result.prom).filter(value => value !== null);
    const average = averageGrades.length ? f(averageGrades.reduce((sum, grade) => sum + grade, 0) / averageGrades.length) : "–";
    const counts = courses.reduce((result, item) => {
      result[item.status] += 1;
      return result;
    }, { approved: 0, failed: 0, pending: 0, "in-progress": 0 });
    return `<details class="history-semester"><summary class="history-semester-summary"><div class="history-heading"><div><p class="eyebrow">${semester.done ? "SEMESTRE CERRADO" : semesterIndex === (state.enrollmentSem ?? state.sem) ? "SEMESTRE ACTUAL" : "SEMESTRE REGISTRADO"}</p><h3>${esc(semester.n)}</h3></div><div class="history-average"><span>Promedio aproximado de notas disponibles</span><strong>${average}</strong></div></div><span class="history-summary-meta">${courses.length} ramos · ${counts.approved} aprobados · ${counts.failed} reprobados · ${counts.pending} pendientes · Ver desglose</span></summary>
      <div class="history-semester-content"><div class="history-counts"><span>Aprobados <b>${counts.approved}</b></span><span>Reprobados <b>${counts.failed}</b></span><span>Pendientes <b>${counts.pending}</b></span><span>En curso <b>${counts["in-progress"]}</b></span></div>
      ${courses.length ? `<ul class="history-course-list">${courses.map(({ course, overview, status, attemptNumber, retakenAt }) => `<li><span><strong>${esc(course.n)}</strong><small class="course-status ${status}">${attemptNumber ? `Intento ${attemptNumber} · ` : ""}${labels[status]}${overview.finalGrade !== null ? ` · ${f(overview.finalGrade)}${overview.result.pendingWeight > .01 ? " · ponderaciones parciales" : ""}` : ""}${retakenAt >= 0 ? ` · reinscrito en ${esc(state.sems[retakenAt].n)}` : ""}</small></span>${status === "failed" && retakenAt < 0 ? `<button type="button" data-a="retake-course" data-name="${esc(course.n)}" data-semester="${semesterIndex}">Volver a cursar</button>` : ""}</li>`).join("")}</ul>` : `<p class="empty-state">No hay ramos registrados en este semestre.</p>`}</div>
    </details>`;
  });
  const completedSemesters = state.sems.filter(semester => semester.done).length;
  return `<section class="history-view" aria-labelledby="history-title"><p class="eyebrow">TU REGISTRO</p><h2 id="history-title">Historial académico</h2><p class="history-note">Se muestran los semestres y notas guardados. El avance total de la carrera solo puede calcularse cuando configures tu malla.</p><div class="history-progress"><strong>${completedSemesters}</strong><span>semestres marcados como terminados</span></div>${semesters.join("")}</section>`;
}
