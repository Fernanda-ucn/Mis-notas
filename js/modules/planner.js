import { calendarEventId, createId, daysUntil, localDateISO, uniqueCourseNames } from "../services/academic-context.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

const priorities = { high: "Alta", medium: "Media", low: "Baja" };
const dateLabel = date => date ? date.split("-").reverse().join("/") : "Sin fecha";

function renderTask(task, state) {
  const linkedEvent = state.cal.find((event, index) => calendarEventId(event, index) === task.calendarEventId);
  const relation = linkedEvent
    ? `<small class="task-relation">Vinculada a ${esc(linkedEvent.t)} · ${dateLabel(linkedEvent.f)}</small>`
    : task.calendarEventTitle
      ? `<small class="task-relation">Evaluación relacionada: ${esc(task.calendarEventTitle)} · ${dateLabel(task.calendarEventDate)}</small>`
      : "";
  return `<article class="planner-task ${task.status === "completed" ? "is-complete" : ""}">
    <div class="planner-task-main"><span class="priority-dot ${esc(task.priority)}" aria-label="Prioridad ${esc(priorities[task.priority] || "Media")}"></span><div><strong>${esc(task.title)}</strong><span>${esc(task.course)} · Vence ${dateLabel(task.due)} · Prioridad ${esc(priorities[task.priority] || "Media")}</span>${relation}</div></div>
    <div class="planner-task-actions"><button type="button" data-a="task-toggle" data-id="${esc(task.id)}">${task.status === "completed" ? "Reabrir" : "Completar"}</button><button type="button" data-a="task-edit" data-id="${esc(task.id)}">Editar</button><button type="button" data-a="task-delete" data-id="${esc(task.id)}" aria-label="Eliminar tarea ${esc(task.title)}">×</button></div>
  </article>`;
}

function renderEvaluation(event, index) {
  const days = daysUntil(event.f);
  const relative = days === null ? "fecha no disponible" : days < 0 ? "ya pasó" : days === 0 ? "es hoy" : days === 1 ? "es mañana" : `faltan ${days} días`;
  return `<article class="planner-evaluation-row"><div><strong>${esc(event.t)}</strong><span>${esc(event.r || "Sin ramo asociado")} · ${dateLabel(event.f)} · ${relative}</span></div><button type="button" data-a="delCal" data-i="${index}" aria-label="Eliminar evaluación ${esc(event.t)}">Quitar</button></article>`;
}

export function renderPlanner(state) {
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const editing = tasks.find(task => task.id === state.taskEditId);
  const courses = uniqueCourseNames(state);
  const today = localDateISO();
  const pending = tasks.filter(task => task.status !== "completed");
  const dueToday = pending.filter(task => task.due === today);
  const dueWeek = pending.filter(task => {
    const days = daysUntil(task.due);
    return days > 0 && days <= 7;
  });
  const later = pending.filter(task => daysUntil(task.due) > 7 || daysUntil(task.due) < 0 || !task.due);
  const completed = tasks.filter(task => task.status === "completed");
  const sort = list => list.slice().sort((a, b) => a.due.localeCompare(b.due) || ({ high: 0, medium: 1, low: 2 }[a.priority] - ({ high: 0, medium: 1, low: 2 }[b.priority])));
  const eventOptions = state.cal.map((event, index) => `<option value="${esc(calendarEventId(event, index))}" ${editing?.calendarEventId === calendarEventId(event, index) ? "selected" : ""}>${esc(event.t)} · ${dateLabel(event.f)}</option>`).join("");
  const eventRows = state.cal.map((event, index) => ({ event, index })).sort((a, b) => a.event.f.localeCompare(b.event.f));
  return `<section class="planner-view" aria-labelledby="planner-title">
    <p class="eyebrow">ORGANIZA TU ESTUDIO</p><h2 id="planner-title">Planificador</h2>
    <p class="planner-summary">${dueToday.length} tarea${dueToday.length === 1 ? "" : "s"} para hoy · ${dueWeek.length} para el resto de la semana.</p>
    <section class="planner-evaluations" aria-labelledby="planner-evaluations-title">
      <div class="planner-section-heading"><div><p class="eyebrow">FECHAS IMPORTANTES</p><h3 id="planner-evaluations-title">Pruebas y entregas</h3><p>Agrega aquí tus evaluaciones; aparecerán ordenadas por mes en Calendario.</p></div></div>
      <form id="calendar-form" class="calendar-add-form planner-calendar-form"><label>Evaluación o entrega<input id="ct" name="title" placeholder="Ej.: Prueba 1" required></label><label>Ramo<select id="cr" name="course"><option value="">Sin ramo asociado</option>${courses.map(course => `<option value="${esc(course)}">${esc(course)}</option>`).join("")}</select></label><label>Fecha<input id="cf" name="date" type="date" required></label><button type="submit" data-a="addCal">Agregar fecha</button></form>
      <div class="planner-evaluation-list">${eventRows.map(({ event, index }) => renderEvaluation(event, index)).join("") || `<p class="empty-state">Aún no hay pruebas ni entregas. Agrégalas aquí para verlas en Calendario.</p>`}</div>
    </section>
    <form id="task-form" class="planner-form">
      <h3>${editing ? "Editar tarea" : "Crear tarea"}</h3>
      <input type="hidden" name="id" value="${esc(editing?.id || "")}">
      <label>Título<input name="title" maxlength="120" placeholder="Ej.: Repasar unidad 3" value="${esc(editing?.title || "")}" required></label>
      <label>Ramo<select name="course" required><option value="">Selecciona un ramo</option>${courses.map(course => `<option value="${esc(course)}" ${editing?.course === course ? "selected" : ""}>${esc(course)}</option>`).join("")}</select></label>
      <label>Fecha límite<input name="due" type="date" value="${esc(editing?.due || today)}" required></label>
      <label>Prioridad<select name="priority"><option value="high" ${editing?.priority === "high" ? "selected" : ""}>Alta</option><option value="medium" ${!editing || editing.priority === "medium" ? "selected" : ""}>Media</option><option value="low" ${editing?.priority === "low" ? "selected" : ""}>Baja</option></select></label>
      <label>Evaluación del calendario (opcional)<select name="calendarEventId"><option value="">Sin relación</option>${eventOptions}</select></label>
      <div class="planner-form-actions"><button type="submit" class="primary-action">${editing ? "Guardar cambios" : "Agregar tarea"}</button>${editing ? `<button type="button" data-a="task-cancel-edit">Cancelar</button>` : ""}</div>
    </form>
    ${courses.length ? "" : `<p class="empty-state">Inscríbete en los ramos que cursas desde Malla para poder asignarles tareas.</p>`}
    <section class="planner-task-group"><h3>Hoy</h3>${sort(dueToday).map(task => renderTask(task, state)).join("") || `<p class="empty-state">No tienes tareas pendientes para hoy.</p>`}</section>
    <section class="planner-task-group"><h3>Resto de la semana</h3>${sort(dueWeek).map(task => renderTask(task, state)).join("") || `<p class="empty-state">No hay tareas con fecha límite en los próximos siete días.</p>`}</section>
    ${later.length ? `<section class="planner-task-group"><h3>Otras tareas pendientes</h3>${sort(later).map(task => renderTask(task, state)).join("")}</section>` : ""}
    ${completed.length ? `<details class="completed-tasks"><summary>Tareas completadas (${completed.length})</summary>${sort(completed).map(task => renderTask(task, state)).join("")}</details>` : ""}
  </section>`;
}

export function handlePlannerSubmit(event, state) {
  if (event.target.getAttribute("id") !== "task-form") return false;
  event.preventDefault();
  const form = new FormData(event.target);
  const id = form.get("id");
  const previous = state.tasks.find(task => task.id === id);
  const linked = state.cal.find((calendarEvent, index) => calendarEventId(calendarEvent, index) === form.get("calendarEventId"));
  const task = {
    id: previous?.id || createId("task"),
    title: String(form.get("title") || "").trim(),
    course: String(form.get("course") || "").trim(),
    due: String(form.get("due") || ""),
    priority: ["high", "medium", "low"].includes(form.get("priority")) ? form.get("priority") : "medium",
    status: previous?.status || "pending",
    calendarEventId: linked ? calendarEventId(linked, state.cal.indexOf(linked)) : "",
    calendarEventTitle: linked?.t || "",
    calendarEventDate: linked?.f || ""
  };
  if (!task.title || !task.course || !task.due) return false;
  if (previous) Object.assign(previous, task);
  else state.tasks.push(task);
  state.taskEditId = null;
  return true;
}

export function handlePlannerAction(button, state) {
  const task = state.tasks.find(item => item.id === button.dataset.id);
  if (button.dataset.a === "task-cancel-edit") {
    state.taskEditId = null;
    return { handled: true, render: true };
  }
  if (!task) return { handled: false };
  if (button.dataset.a === "task-edit") {
    state.taskEditId = task.id;
    return { handled: true, render: true };
  }
  if (button.dataset.a === "task-toggle") {
    task.status = task.status === "completed" ? "pending" : "completed";
    return { handled: true, save: true };
  }
  if (button.dataset.a === "task-delete") {
    state.tasks = state.tasks.filter(item => item.id !== task.id);
    if (state.taskEditId === task.id) state.taskEditId = null;
    return { handled: true, save: true };
  }
  return { handled: false };
}
