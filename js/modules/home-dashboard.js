import { f } from "../services/calculations.js?v=20261209-10";
import { getSemesterCourseOverview } from "../services/semester-grades.js?v=20261209-10";
import { academicAlerts, homeRecommendations } from "../services/insights.js?v=20261209-10";
import { daysUntil, localDateISO } from "../services/academic-context.js?v=20261209-10";
import { curriculumProgress } from "../services/curriculum.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

export function renderHomeDashboard(state) {
  const semester = state.sems[state.enrollmentSem ?? state.sem];
  const grades = semester.r.map(course => getSemesterCourseOverview(course, semester))
    .map(course => semester.done ? course.finalGrade : course.finalGrade ?? course.result.prom)
    .filter(grade => grade !== null);
  const average = grades.length ? f(grades.reduce((sum, grade) => sum + grade, 0) / grades.length) : "–";
  const today = localDateISO();
  const weekTasks = (state.tasks || []).filter(task => task.status !== "completed" && daysUntil(task.due) !== null && daysUntil(task.due) >= 0 && daysUntil(task.due) <= 7);
  const events = (state.cal || []).filter(event => daysUntil(event.f) !== null && daysUntil(event.f) >= 0).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 3);
  const configuredCourses = state.curriculum?.courses || [];
  const curriculum = curriculumProgress(state.curriculum, state);
  const progress = configuredCourses.length
    ? `${curriculum.approved} de ${curriculum.total} ramos de tu malla`
    : `${(state.sems || []).filter(item => item.done).length} semestres marcados como completados`;
  const recommendations = homeRecommendations(state);
  const alerts = academicAlerts(state).slice(0, 3);

  return `<section class="home-dashboard" aria-label="Resumen de Arco">
    <section class="home-now" aria-labelledby="home-now-title"><div class="home-section-heading"><div><p class="eyebrow">TU SIGUIENTE PASO</p><h2 id="home-now-title">Qué hacer ahora</h2></div><span class="home-current-term">${esc(semester.n)}</span></div>
      <div class="recommendation-list">${recommendations.map(item => `<article class="recommendation"><div><strong>${esc(item.title)}</strong><p>${esc(item.message)}</p></div><button type="button" data-a="section" data-section="${esc(item.tab)}">Ver</button></article>`).join("") || `<p class="empty-state">No hay recomendaciones urgentes con los datos actuales.</p>`}</div>
    </section>
    ${alerts.length ? `<section class="academic-alerts" aria-labelledby="alerts-title"><div class="home-section-heading"><div><p class="eyebrow">BASADO EN TUS DATOS</p><h2 id="alerts-title">Alertas académicas</h2></div></div>${alerts.map(alert => `<article class="academic-alert"><div><strong>${esc(alert.title)}</strong><p>${esc(alert.message)}</p></div><button type="button" data-a="review-alert" data-id="${esc(alert.id)}">Marcar revisada</button></article>`).join("")}</section>` : ""}
    <section class="home-summary" aria-label="Resumen de avance y semana">
      <article><span>Promedio del semestre actual</span><strong>${average}</strong><small>${grades.length ? `${grades.length} ramo${grades.length === 1 ? "" : "s"} con notas` : "Se mostrará al registrar notas"}</small></article>
      <article><span>Avance registrado</span><strong>${esc(progress)}</strong><small>${configuredCourses.length ? "Según la malla que configuraste" : "No hay malla configurada"}</small></article>
      <article><span>Tareas de esta semana</span><strong>${weekTasks.length}</strong><small>${weekTasks.filter(task => task.due === today).length} vencen hoy · ${events.length} próximas evaluaciones</small></article>
    </section>
    <section class="home-upcoming"><div class="home-section-heading"><div><p class="eyebrow">PRÓXIMAS FECHAS</p><h2>Calendario y tareas</h2></div><button type="button" data-a="section" data-section="calendar">Abrir calendario</button></div>
      <div class="home-upcoming-list">${events.map(event => `<div><span><strong>${esc(event.t)}</strong><small>${esc(event.r || "Sin ramo")}</small></span><time>${event.f.split("-").reverse().join("/")}</time></div>`).join("")}${weekTasks.slice(0, 3).map(task => `<div><span><strong>${esc(task.title)}</strong><small>${esc(task.course)} · tarea ${task.priority === "high" ? "prioridad alta" : "pendiente"}</small></span><time>${task.due.split("-").reverse().join("/")}</time></div>`).join("")}${!events.length && !weekTasks.length ? `<p class="empty-state">No hay fechas próximas ni tareas para esta semana.</p>` : ""}</div>
    </section>
  </section>`;
}
