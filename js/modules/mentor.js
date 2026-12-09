import { uniqueCourseNames } from "../services/academic-context.js?v=20261209-2";
import { esc } from "./html.js?v=20261209-2";

export function renderMentor(state, result) {
  const courses = uniqueCourseNames(state);
  return `<section class="mentor-view" aria-labelledby="mentor-title">
    <p class="eyebrow">ORIENTACIÓN CON TUS DATOS</p><h2 id="mentor-title">Mentor Arco</h2>
    <p class="mentor-disclaimer">Mentor local basado en reglas y cálculos de Arco. No es una IA externa y no modifica tus datos.</p>
    <form id="mentor-form" class="mentor-form"><label>¿Qué quieres revisar?<textarea name="question" rows="2" placeholder="Ej.: ¿Qué ramo debería priorizar? ¿Qué nota necesito? ¿Cómo organizo mi semana?" required>${esc(result?.question || "")}</textarea></label><label>Ramo (opcional)<select name="course"><option value="">Elige un ramo si preguntas por una nota</option>${courses.map(course => `<option value="${esc(course)}" ${result?.course === course ? "selected" : ""}>${esc(course)}</option>`).join("")}</select><small>Opciones del semestre activo elegido en Notas; los ramos aprobados se ocultan.</small></label><button type="submit" class="primary-action">Consultar</button></form>
    ${result ? `<article class="mentor-answer"><h3>Orientación</h3><p>${esc(result.answer)}</p><div><strong>Datos usados</strong><ul>${result.basedOn.map(item => `<li>${esc(item)}</li>`).join("")}</ul></div></article>` : `<p class="empty-state">Escribe una pregunta para recibir una orientación basada en tus notas, tareas y calendario disponibles.</p>`}
  </section>`;
}
