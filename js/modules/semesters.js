import { esc } from "./html.js?v=20261209-3";
import { f } from "../services/calculations.js?v=20261209-3";

export function renderSemesterToolbar(state, semester) {
  return `<section class="semester-toolbar"><label class="semester-picker"><span>Semestre para editar notas</span><select id="sem" aria-label="Semestre para editar notas">${state.sems.map((item, index) =>
    `<option value="${index}" ${index == state.sem ? "selected" : ""}>${esc(item.n)}</option>`
  ).join("")}</select></label><small>Puedes elegir cualquier semestre y completarlos de forma independiente.</small><button id="fin" data-a="fin">${semester.done ? "Semestre terminado ✓ (deshacer)" : "Marcar semestre como terminado"}</button></section>`;
}

export function renderSemesterNudge(state, results) {
  const averages = results.filter(result => result.prom !== null).map(result => result.prom);
  const focus = results.map((result, index) => [result, state.sems[state.sem].r[index]])
    .filter(([result]) => result.urg > 4)
    .sort((a, b) => b[0].urg - a[0].urg);
  return `<p class="semester-nudge">${averages.length ? `<span>Promedio actual <b>${f(averages.reduce((a, b) => a + b) / averages.length)}</b></span>` : ""}${focus.length ? `<span class="mal">Enfócate en: ${focus.slice(0, 3).map(item => esc(item[1].n)).join(", ")}</span>` : averages.length ? `<span class="nudge-calm">Ningún ramo en alerta por ahora.</span>` : `<span class="nudge-calm">Agrega tus ramos y anota tus notas.</span>`}</p>`;
}

export function renderSemesterJourney(state) {
  const currentSemester = state.enrollmentSem ?? state.sem;
  const completed = state.sems.filter(semester => semester.done).length;
  const journey = state.sems.slice(0, 10).map((semester, index) => {
    const stepState = semester.done ? "complete" : index === currentSemester ? "current" : "future";
    return `<span class="journey-step ${stepState}" aria-label="${esc(semester.n)}${semester.done ? ", terminado" : index === currentSemester ? ", actual" : ""}"><i>${semester.done ? "✓" : index + 1}</i><small>${index === currentSemester ? "Actual" : "Sem " + (index + 1)}</small></span>`;
  }).join("");
  return `<div class="journey-progress"><span>${completed} de 10 semestres completados</span><strong>${Math.round(completed / 10 * 100)}%</strong></div>
    <progress max="10" value="${completed}" aria-label="${completed} de 10 semestres completados"></progress>
    <div class="journey-track" aria-label="Recorrido de 10 semestres hasta la meta">${journey}<span class="journey-goal"><i aria-hidden="true">✦</i><small>Meta</small></span></div>`;
}
