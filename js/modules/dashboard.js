import { f } from "../services/calculations.js?v=20261209-10";
import { getSemesterCourseOverview } from "../services/semester-grades.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

export function renderDashboard(semester, courseFilter) {
  const overview = semester.r.map(course => getSemesterCourseOverview(course, semester));
  const grades = overview
    .map(course => semester.done ? course.finalGrade : course.finalGrade ?? course.result.prom)
    .filter(grade => grade !== null);
  const statusCounts = overview.reduce((counts, course) => {
    counts[course.status] += 1;
    return counts;
  }, { "in-progress": 0, approved: 0, failed: 0, pending: 0 });
  const visibleCourses = overview
    .map((course, index) => ({ ...course, index }))
    .filter(course => courseFilter === "all" || course.status === courseFilter);

  const html = `
    <section class="overview ${semester.done ? "closed-semester" : ""}" aria-labelledby="overview-title">
      <div class="overview-heading"><div><p class="eyebrow">TU TABLERO</p><h2 id="overview-title">${semester.done ? "Resumen del semestre" : "Vista general de notas"}</h2><p class="overview-subtitle">${semester.done ? "Notas finales ingresadas para este semestre." : "Todo tu semestre, de un vistazo."}</p></div>
        <label class="overview-filter">Filtrar <select id="course-filter" aria-label="Filtrar ramos">
          <option value="all" ${courseFilter === "all" ? "selected" : ""}>Todos</option>
          <option value="in-progress" ${courseFilter === "in-progress" ? "selected" : ""}>En curso</option>
          <option value="approved" ${courseFilter === "approved" ? "selected" : ""}>Aprobados</option>
          <option value="failed" ${courseFilter === "failed" ? "selected" : ""}>Reprobados</option>
          <option value="pending" ${courseFilter === "pending" ? "selected" : ""}>Pendientes</option>
        </select></label>
      </div>
      <div class="overview-summary">
        <div class="overview-average"><span>${semester.done ? "Promedio de notas finales ingresadas" : "Promedio de ramos con notas"}</span><strong>${grades.length ? f(grades.reduce((sum, grade) => sum + grade, 0) / grades.length) : "–"}</strong></div>
        <div class="status-counts">
          <span><i class="status-dot in-progress"></i>En curso <b>${statusCounts["in-progress"]}</b></span>
          <span><i class="status-dot approved"></i>Aprobados <b>${statusCounts.approved}</b></span>
          <span><i class="status-dot failed"></i>Reprobados <b>${statusCounts.failed}</b></span>
          <span><i class="status-dot pending"></i>Pendientes <b>${statusCounts.pending}</b></span>
        </div>
      </div>
      <div class="course-overview-list">${visibleCourses.length ? visibleCourses.map(course => `
        <article class="course-overview-card">
          <div class="course-overview-title"><h3>${esc(course.name)}</h3><span class="course-status ${course.status}">${course.statusLabel}</span></div>
          <div class="course-metrics">
            <div class="metric"><span>Acumulada</span><strong class="grade-chip official">${course.accumulatedGrade === null ? "–" : f(course.accumulatedGrade)}</strong></div>
            <div class="metric"><span>Evaluaciones</span><strong>${f(course.completionPercent)}%</strong></div>
            <div class="metric"><span>Necesaria aprobar</span><strong class="${course.approvalReachable === false ? "unreachable" : ""}">${course.neededForApproval === null ? "–" : course.approvalReachable ? f(course.neededForApproval) : "No alcanzable"}</strong></div>
            <div class="metric"><span>Objetivo ${f(course.result.config.targetGrade)}</span><strong class="${course.targetReachable === false ? "unreachable" : ""}">${course.neededForTarget === null ? "–" : course.targetReachable ? f(course.neededForTarget) : "No alcanzable"}</strong></div>
            ${course.finalGrade !== null ? `<div class="metric final-grade"><span>${course.finalGradeIsClosed ? "Final del ramo" : "Nota final"}</span><strong class="grade-chip ${course.finalGradeIsClosed ? "closed-grade" : "official"}">${f(course.finalGrade)}</strong></div>` : ""}
            ${course.simulation?.projectedFinal !== null && course.simulation?.projectedFinal !== undefined ? `<div class="metric"><span>Simulación</span><strong class="grade-chip simulated">${f(course.simulation.projectedFinal)}</strong></div>` : ""}
          </div>
          <button type="button" class="course-detail-link" data-open-detail="${course.index}">${semester.done ? "Ver nota final " : "Ver evaluaciones "}→</button>
        </article>`).join("") : `<p class="empty-filter">No hay ramos en este filtro.</p>`}</div>
    </section>`;
  return html;
}
