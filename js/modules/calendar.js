import { esc } from "./html.js?v=20261209-6";
import { calendarEventId, createId, daysUntil, uniqueCourseNames } from "../services/academic-context.js?v=20261209-6";

let displayedMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
const monthLabel = date => new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(date);
const dateKey = (year, month, day) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export function renderCalendar(state, downloads) {
  const courses = uniqueCourseNames(state);
  const year = displayedMonth.getFullYear(), month = displayedMonth.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const eventsByDate = new Map();
  const addToDate = (date, item) => {
    if (!date) return;
    if (!eventsByDate.has(date)) eventsByDate.set(date, []);
    eventsByDate.get(date).push(item);
  };
  state.cal.forEach((event, index) => addToDate(event.f, { type: "evaluation", title: event.t, course: event.r, index }));
  (state.tasks || []).forEach(task => addToDate(task.due, { type: "task", title: task.title, course: task.course, completed: task.status === "completed" }));
  const calendarCells = Array.from({ length: firstWeekday + daysInMonth }, (_, index) => {
    if (index < firstWeekday) return `<div class="calendar-day is-empty" aria-hidden="true"></div>`;
    const day = index - firstWeekday + 1, key = dateKey(year, month, day);
    const items = eventsByDate.get(key) || [];
    return `<div class="calendar-day"><span class="calendar-day-number">${day}</span>${items.map(item => item.type === "evaluation"
      ? `<div class="calendar-marker evaluation" title="${esc(item.title)}${item.course ? ` · ${esc(item.course)}` : ""}"><span>Prueba/entrega</span><strong>${esc(item.title)}</strong></div>`
      : `<div class="calendar-marker task ${item.completed ? "is-complete" : ""}" title="${esc(item.title)} · ${esc(item.course)}"><span>Tarea${item.completed ? " completada" : ""}</span><strong>${esc(item.title)}</strong></div>`).join("")}</div>`;
  }).join("");
  return `<section class="calendar-view" aria-labelledby="calendar-title">
    <p class="eyebrow">EVALUACIONES Y ENTREGAS</p><h2 id="calendar-title">Calendario</h2>
    <section class="calendar-month" aria-label="Calendario mensual">
      <header class="calendar-month-header"><button type="button" data-a="calendar-month-prev" aria-label="Mes anterior">‹</button><h3>${esc(monthLabel(displayedMonth))}</h3><button type="button" data-a="calendar-month-next" aria-label="Mes siguiente">›</button></header>
      <div class="calendar-grid calendar-weekdays" aria-hidden="true">${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(day => `<span>${day}</span>`).join("")}</div>
      <div class="calendar-grid calendar-days">${calendarCells}</div>
      <p class="calendar-legend"><span class="evaluation-key">Pruebas y entregas</span><span class="task-key">Tareas</span></p>
    </section>
    <div class="calendar-event-list">${state.cal.map((event, index) => {
      const days = daysUntil(event.f);
      const linkedTasks = (state.tasks || []).filter(task => task.calendarEventId === calendarEventId(event, index));
      const relative = days === null ? "fecha no disponible" : days < 0 ? "ya pasó" : days === 0 ? "es hoy" : days === 1 ? "es mañana" : `faltan ${days} días`;
      return `<article class="calendar-event-row"><div><strong>${esc(event.t)}</strong><span>${esc(event.r || "Sin ramo asociado")} · ${esc(event.f.split("-").reverse().join("/"))} · ${relative}</span>${linkedTasks.length ? `<small>Planificador: ${linkedTasks.map(task => esc(task.title)).join(", ")}</small>` : ""}</div><div class="calendar-event-actions">${downloads ? `<button type="button" data-a="ics" data-i="${index}">Avisarme</button>` : ""}<button type="button" data-a="delCal" data-i="${index}" aria-label="Quitar fecha">×</button></div></article>`;
    }).join("") || `<p class="empty-state">Aún no hay pruebas ni entregas. Agrega fechas para verlas aquí.</p>`}</div>
    <form id="calendar-form" class="calendar-add-form"><label>Evaluación o entrega<input id="ct" name="title" placeholder="Ej.: Prueba 1" required></label><label>Ramo<select id="cr" name="course"><option value="">Sin ramo asociado</option>${courses.map(course => `<option value="${esc(course)}">${esc(course)}</option>`).join("")}</select></label><label>Fecha<input id="cf" name="date" type="date" required></label><button type="submit" data-a="addCal">Agregar fecha</button></form>
  </section>`;
}

export function handleCalendarAction(button, state, downloads) {
  const action = button.dataset.a;
  const index = +button.dataset.i;
  if (action === "calendar-month-prev" || action === "calendar-month-next") {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + (action === "calendar-month-next" ? 1 : -1), 1);
    return { handled: true, render: true, save: false };
  }
  if (action === "addCal") {
    const title = document.getElementById("ct").value.trim();
    const date = document.getElementById("cf").value;
    if (!title || !date) return { handled: true, save: false };
    state.cal.push({ id: createId("event"), t: title, f: date, r: document.getElementById("cr").value });
    state.cal.sort((left, right) => left.f.localeCompare(right.f));
    return { handled: true, save: true };
  }
  if (action === "delCal") {
    state.cal.splice(index, 1);
    return { handled: true, save: true };
  }
  if (action === "ics") {
    const event = state.cal[index], date = event.f.replace(/-/g, "");
    const text = (event.t + " - " + event.r).replace(/([\\;,])/g, "\\$1");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Arco//ES",
      "BEGIN:VEVENT", "UID:" + (event.id || date + "-" + Date.now()) + "@arco",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""),
      "DTSTART;VALUE=DATE:" + date, "SUMMARY:" + text, "BEGIN:VALARM",
      "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + text,
      "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    downloads.save({ filename: "evaluacion.ics", data: ics }).catch(() => {});
    return { handled: true, save: false };
  }
  return { handled: false };
}
