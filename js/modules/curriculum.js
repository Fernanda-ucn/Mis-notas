import { createId } from "../services/academic-context.js?v=20261209-3";
import { nuevo } from "../services/calculations.js?v=20261209-3";
import { curriculumPrerequisiteInfo, curriculumProgress, curriculumStatus } from "../services/curriculum.js?v=20261209-3";
import { esc } from "./html.js?v=20261209-3";

const statusLabels = { approved: "Aprobado", "in-progress": "En curso", pending: "Pendiente", failed: "Reprobado" };

function courseEditor(course = {}) {
  const id = course.id || "";
  return `<form class="curriculum-course-form" id="${id ? `curriculum-edit-${esc(id)}` : "curriculum-add-form"}">
    <input type="hidden" name="id" value="${esc(id)}">
    <label>Ramo<input name="name" value="${esc(course.name || "")}" placeholder="Nombre del ramo" required></label>
    <label>Semestre<input name="semester" type="number" min="1" max="30" value="${esc(course.semester || 1)}" required></label>
    <label>Prerrequisitos (opcional, separados por coma)<input name="prerequisites" value="${esc((course.prerequisites || []).join(", "))}" placeholder="Solo los de tu plan"></label>
    <button type="submit">${id ? "Guardar cambios" : "Agregar ramo a la malla"}</button>${id ? `<button type="button" data-a="cancel-curriculum-edit">Cancelar</button>` : ""}
  </form>`;
}

export function renderCurriculum(state) {
  const curriculum = state.curriculum;
  const courses = curriculum.courses || [];
  const progress = curriculumProgress(curriculum, state);
  const enrollmentIndex = state.enrollmentSem ?? state.sem;
  const enrollmentSemester = state.sems[enrollmentIndex];
  const semesters = [...new Set(courses.map(course => Number(course.semester) || 1))].sort((a, b) => a - b);
  return `<section class="curriculum-view" aria-labelledby="curriculum-title">
    <p class="eyebrow">PLAN DE ESTUDIOS</p><h2 id="curriculum-title">Malla curricular</h2>
    <p class="curriculum-disclaimer">${curriculum.source === "user-image" ? "Malla transcrita de la imagen que compartiste para Antofagasta. Puedes editarla; la imagen no indica prerrequisitos, por eso no se han agregado." : "No hay una malla cargada para esta carrera. Esta sección usa únicamente la malla que configures; Arco no inventa ramos ni prerrequisitos."}</p>
    <form id="curriculum-program-form" class="curriculum-program-form"><label>Nombre de tu plan o carrera<input name="program" value="${esc(curriculum.program || "")}" placeholder="Opcional"></label><button type="submit">Guardar nombre</button></form>
    <p class="curriculum-enrollment-hint">Selecciona el semestre que cursas en el encabezado. Puedes llevar ramos pendientes de otros semestres sin cambiar su ubicación oficial en la malla.</p>
    ${courses.length ? `<div class="curriculum-progress"><span>Ramos aprobados de tu malla</span><strong>${progress.approved} / ${progress.total}</strong><progress max="${progress.total}" value="${progress.approved}"></progress></div>` : `<p class="empty-state">Tu malla está por configurar. Agrega los ramos y prerrequisitos tal como aparecen en tu plan oficial.</p>`}
    ${semesters.map(semester => `<section class="curriculum-semester"><h3>Semestre ${semester}</h3>${courses.filter(course => Number(course.semester) === semester).map(course => {
      const status = curriculumStatus(course.name, state);
      const prerequisiteInfo = curriculumPrerequisiteInfo(course, curriculum, state);
      const normalize = value => String(value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
      const alreadyEnrolled = (enrollmentSemester?.r || []).some(entry => entry.curriculumCourseId === course.id || normalize(entry.n) === normalize(course.name));
      const latestAttempt = [...state.sems].map((semester, index) => ({ semester, index })).reverse().find(({ semester }) => (semester.r || []).some(entry => entry.n.trim().toLocaleLowerCase() === course.name.trim().toLocaleLowerCase()));
      return `<article class="curriculum-course"><div class="curriculum-course-heading"><strong>${esc(course.name)}</strong><span class="course-status ${status === "in-progress" ? "in-progress" : status}">${statusLabels[status]}</span></div>
        ${course.prerequisites?.length ? `<p class="curriculum-prerequisites">Prerrequisitos: ${course.prerequisites.map(esc).join(", ")}</p>` : `<p class="curriculum-prerequisites">Sin prerrequisitos ingresados.</p>`}
        ${prerequisiteInfo.blockers.length ? `<p class="curriculum-blocked">Podría estar bloqueado hasta aprobar: ${prerequisiteInfo.blockers.map(esc).join(", ")}.</p>` : ""}
        ${prerequisiteInfo.missing.length ? `<p class="curriculum-unknown">No se puede comprobar este prerrequisito porque no está en tu malla: ${prerequisiteInfo.missing.map(esc).join(", ")}.</p>` : ""}
        ${!enrollmentSemester?.done && !alreadyEnrolled && status !== "approved" && status !== "failed" ? `<button type="button" class="curriculum-enroll-action" data-a="enroll-curriculum-course" data-id="${esc(course.id)}">Cursar en ${esc(enrollmentSemester?.n || `Semestre ${enrollmentIndex + 1}`)}</button>` : ""}
        ${!enrollmentSemester?.done && status === "failed" && latestAttempt && !alreadyEnrolled ? `<p class="curriculum-blocked">Este ramo reprobado sigue pendiente para volver a cursar.</p><button type="button" data-a="retake-course" data-name="${esc(course.name)}" data-semester="${latestAttempt.index}">Volver a cursar en ${esc(enrollmentSemester?.n || `Semestre ${enrollmentIndex + 1}`)}</button>` : ""}
        ${state.curriculumEditId === course.id ? courseEditor(course) : `<div class="curriculum-course-actions"><button type="button" data-a="edit-curriculum-course" data-id="${esc(course.id)}">Editar</button><button type="button" data-a="delete-curriculum-course" data-id="${esc(course.id)}">Quitar de la malla</button></div>`}
      </article>`;
    }).join("")}</section>`).join("")}
    <section class="curriculum-add"><h3>${courses.length ? "Agregar otro ramo" : "Configura tu primer ramo"}</h3>${courseEditor()}<p id="curriculum-status" class="form-status" role="status"></p></section>
  </section>`;
}

export function handleCurriculumSubmit(event, state) {
  const formId = event.target.getAttribute("id");
  if (formId === "curriculum-program-form") {
    event.preventDefault();
    state.curriculum.program = String(new FormData(event.target).get("program") || "").trim();
    return { handled: true, save: true };
  }
  if (formId !== "curriculum-add-form" && !formId.startsWith("curriculum-edit-")) return null;
  event.preventDefault();
  const fields = new FormData(event.target);
  const id = String(fields.get("id") || "");
  const name = String(fields.get("name") || "").trim();
  const semester = Number(fields.get("semester"));
  const prerequisites = [...new Set(String(fields.get("prerequisites") || "").split(",").map(value => value.trim()).filter(Boolean))];
  if (!name || !Number.isInteger(semester) || semester < 1 || semester > 30) {
    const status = document.getElementById("curriculum-status");
    if (status) status.textContent = "Ingresa un ramo y un número de semestre válido.";
    return { handled: true, save: false };
  }
  const duplicate = state.curriculum.courses.some(course => course.id !== id && course.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase());
  if (duplicate) {
    const status = document.getElementById("curriculum-status");
    if (status) status.textContent = "Ese ramo ya está en tu malla.";
    return { handled: true, save: false };
  }
  const course = { id: id || createId("curriculum"), name, semester, prerequisites };
  const existing = state.curriculum.courses.find(item => item.id === id);
  if (existing) Object.assign(existing, course);
  else state.curriculum.courses.push(course);
  state.curriculum.courses.sort((a, b) => a.semester - b.semester || a.name.localeCompare(b.name, "es"));
  state.curriculumEditId = null;
  return { handled: true, save: true };
}

export function handleCurriculumAction(button, state) {
  const course = state.curriculum.courses.find(item => item.id === button.dataset.id);
  if (button.dataset.a === "enroll-curriculum-course" && course) {
    const semesterIndex = state.enrollmentSem ?? state.sem;
    const semester = state.sems[semesterIndex];
    const normalize = value => String(value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
    if (!semester || semester.done || semester.r.some(item => item.curriculumCourseId === course.id || normalize(item.n) === normalize(course.name))) {
      return { handled: true, render: true };
    }
    semester.r.push({ ...nuevo(course.name), curriculumCourseId: course.id, curriculumEnrollment: true });
    return { handled: true, save: true };
  }
  if (button.dataset.a === "edit-curriculum-course" && course) {
    state.curriculumEditId = course.id;
    return { handled: true, render: true };
  }
  if (button.dataset.a === "cancel-curriculum-edit") {
    state.curriculumEditId = null;
    return { handled: true, render: true };
  }
  if (button.dataset.a === "delete-curriculum-course" && course) {
    state.curriculum.courses = state.curriculum.courses.filter(item => item.id !== course.id);
    state.curriculumEditId = null;
    return { handled: true, save: true };
  }
  return { handled: false };
}
