import { nuevo } from "../services/calculations.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

export function renderCourseEntry(state) {
  const semester = state.sems[state.sem];
  const enrolled = new Set(semester.r.map(course => course.n.trim().toLocaleLowerCase()));
  const options = (state.curriculum?.courses || [])
    .filter(course => Number(course.semester) === state.sem + 1 && !enrolled.has(course.name.trim().toLocaleLowerCase()));
  const mappedCount = (state.curriculum?.courses || []).filter(course => Number(course.semester) === state.sem + 1 &&
    (enrolled.has(course.name.trim().toLocaleLowerCase()) || semester.r.some(enrolledCourse => enrolledCourse.curriculumCourseId === course.id))).length;
  return `<div class="course-entry-panel"><strong>Ramos de la malla · ${esc(semester.n)}</strong>
    <div class="fila">${options.length ? `<select id="malla-course-to-add" aria-label="Ramo de la malla que falta"><option value="">Selecciona un ramo</option>${options.map(course => `<option value="${esc(course.id)}">${esc(course.name)}</option>`).join("")}</select><button type="button" data-a="add-malla-course" disabled>Agregar ramo</button>` : `<p class="empty-filter">${mappedCount ? `La malla ya conectó ${mappedCount} ramo${mappedCount === 1 ? "" : "s"} a este semestre.` : state.curriculum?.courses?.length ? "No hay ramos asignados a este semestre de la malla." : "No hay una malla configurada para esta carrera."}</p>`}</div>
    <details class="manual-course-entry"><summary>Agregar un ramo que no aparece en la malla</summary><div class="fila"><input id="nuevo" placeholder="Nombre del ramo" aria-label="Nombre del ramo"><button type="button" data-a="add">Agregar ramo</button></div></details>
    <small>La malla conecta automaticamente los ramos con cada semestre. Puedes agregar manualmente los que falten.</small></div>`;
}

export function handleCourseAction(button, state) {
  const action = button.dataset.a;
  if (!["add", "add-malla-course", "ev", "delEv"].includes(action)) return null;

  const courses = state.sems[state.sem].r;
  const details = button.closest("details[data-i]");
  const index = details ? +details.dataset.i : -1;

  if (action === "add") {
    const name = document.getElementById("nuevo").value.trim();
    if (!name) return { save: false };
    courses.push(nuevo(name));
    state.abierto = courses.length - 1;
    return { save: true };
  }
  if (action === "add-malla-course") {
    const courseId = document.getElementById("malla-course-to-add")?.value;
    const fromCurriculum = state.curriculum?.courses.find(course => course.id === courseId);
    if (!fromCurriculum) return { save: false };
    if (courses.some(course => course.n.trim().toLocaleLowerCase() === fromCurriculum.name.trim().toLocaleLowerCase())) return { save: false };
    courses.push(nuevo(fromCurriculum.name));
    state.abierto = courses.length - 1;
    return { save: true };
  }
  if (action === "ev") {
    courses[index].ev.push({ n: "Evaluación", p: 0, v: "" });
    return { save: true };
  }
  if (action === "delEv") {
    courses[index].ev.splice(+button.dataset.j, 1);
    return { save: true };
  }

}
