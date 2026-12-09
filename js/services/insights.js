import { f } from "./calculations.js?v=20261209-10";
import { getSemesterCourseOverview } from "./semester-grades.js?v=20261209-10";
import { calendarEventId, daysUntil, localDateISO } from "./academic-context.js?v=20261209-10";

export function academicAlerts(state) {
  const alerts = [];

  (state.sems[state.sem]?.r || []).forEach(course => {
    if (state.sems[state.sem].done) return;
    const overview = getSemesterCourseOverview(course, state.sems[state.sem]);
    const required = overview.neededForApproval;
    if (!overview.hasGrades || required === null || (overview.approvalReachable !== false && required < overview.result.config.targetGrade)) return;
    const neededText = overview.approvalReachable
      ? `necesitas promedio ${f(required)} en el porcentaje pendiente para llegar a la nota mínima de aprobación (${f(overview.result.config.minApproval)}).`
      : `la nota mínima de aprobación (${f(overview.result.config.minApproval)}) no es alcanzable con las evaluaciones y ponderaciones ingresadas.`;
    const id = `course:${course.n}:${f(required)}:${overview.result.completedWeight}`;
    alerts.push({
      id,
      kind: "course",
      title: `${course.n} requiere atención`,
      message: `Según tus notas y ponderaciones, ${neededText}`
    });
  });

  const overdue = (state.tasks || []).filter(task => task.status !== "completed" && daysUntil(task.due) < 0);
  overdue.forEach(task => alerts.push({
    id: `task-overdue:${task.id}:${task.due}`,
    kind: "task",
    title: `Revisa la fecha de “${task.title}”`,
    message: `La tarea de ${task.course} tenía fecha límite ${task.due.split("-").reverse().join("/")}. Confirma si sigue pendiente o actualiza su fecha.`
  }));

  const upcoming = (state.cal || [])
    .map((event, index) => ({ event, id: calendarEventId(event, index), days: daysUntil(event.f) }))
    .filter(item => item.days !== null && item.days >= 0 && item.days <= 7)
    .sort((a, b) => a.days - b.days);
  let cluster = [];
  for (let start = 0; start < upcoming.length; start++) {
    const group = upcoming.filter(item => item.days >= upcoming[start].days && item.days <= upcoming[start].days + 2);
    if (group.length > cluster.length) cluster = group;
  }
  if (cluster.length >= 2) {
    const dates = [...new Set(cluster.map(item => item.event.f))];
    const ids = cluster.map(item => item.id).sort().join(",");
    alerts.push({
      id: `cluster:${ids}`,
      kind: "calendar",
      title: `${cluster.length} evaluaciones o entregas en pocos días`,
      message: `Tus fechas se concentran entre ${dates[0].split("-").reverse().join("/")} y ${dates.at(-1).split("-").reverse().join("/")}. Puedes repartir la preparación en el Planificador.`
    });
  }

  const reviewed = new Set(state.reviewedAlerts || []);
  return alerts.filter(alert => !reviewed.has(alert.id));
}

export function homeRecommendations(state) {
  const pendingTasks = (state.tasks || []).filter(task => task.status !== "completed");
  const datedEvents = (state.cal || [])
    .map((event, index) => ({ event, index, days: daysUntil(event.f) }))
    .filter(item => item.days !== null && item.days >= 0)
    .sort((a, b) => a.days - b.days);
  const recommendations = [];
  const nextEvent = datedEvents[0];
  if (nextEvent && nextEvent.days <= 7) {
    recommendations.push({
      title: nextEvent.days === 0 ? "Evaluación hoy" : `Próxima evaluación: ${nextEvent.event.t}`,
      message: `${nextEvent.event.r || "Sin ramo asociado"} · ${nextEvent.days === 0 ? "hoy" : nextEvent.days === 1 ? "mañana" : `en ${nextEvent.days} días`}.`,
      tab: "calendar"
    });
  }

  const current = state.sems[state.sem];
  const attention = (current?.done ? [] : (current?.r || [])).map(course => ({ course, overview: getSemesterCourseOverview(course, current) }))
    .filter(item => item.overview.hasGrades && item.overview.neededForApproval !== null &&
      (item.overview.approvalReachable === false || item.overview.neededForApproval >= item.overview.result.config.targetGrade))
    .sort((a, b) => (b.overview.neededForApproval ?? -Infinity) - (a.overview.neededForApproval ?? -Infinity))[0];
  if (attention) {
    const { course, overview } = attention;
    recommendations.push({
      title: `Revisa ${course.n}`,
      message: overview.approvalReachable === false
        ? `La aprobación no es alcanzable según las ponderaciones y notas ingresadas.`
        : `Necesitas promedio ${f(overview.neededForApproval)} en el porcentaje pendiente para alcanzar ${f(overview.result.config.minApproval)}.`,
      tab: "grades"
    });
  }

  const nearestTask = pendingTasks.slice().sort((a, b) => (daysUntil(a.due) ?? Infinity) - (daysUntil(b.due) ?? Infinity))[0];
  if (nearestTask) {
    recommendations.push({
      title: nearestTask.due === localDateISO() ? "Tarea para hoy" : `Tarea pendiente: ${nearestTask.title}`,
      message: `${nearestTask.course} · vence ${nearestTask.due.split("-").reverse().join("/")} · prioridad ${nearestTask.priority === "high" ? "alta" : nearestTask.priority === "low" ? "baja" : "media"}.`,
      tab: "planner"
    });
  }

  if (recommendations.length < 3 && !(state.sems || []).some(semester => semester.r?.length)) {
    recommendations.push({ title: "Agrega tus ramos", message: "Aún no hay ramos registrados para calcular promedios ni organizar tareas.", tab: "grades" });
  }
  if (recommendations.length < 3 && !(state.cal || []).length) {
    recommendations.push({ title: "Agrega tus próximas fechas", message: "El calendario está vacío; así Arco podrá mostrarte las evaluaciones próximas.", tab: "calendar" });
  }
  if (recommendations.length < 3 && !state.curriculum?.courses?.length) {
    recommendations.push({ title: "Configura tu malla", message: "No hay una malla oficial cargada. Puedes ingresar la de tu plan para consultar avance y prerrequisitos.", tab: "curriculum" });
  }
  return recommendations.slice(0, 3);
}
