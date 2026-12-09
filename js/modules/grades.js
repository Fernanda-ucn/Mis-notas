import { calc, num, f } from "../services/calculations.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";
import { getSemesterCourseOverview } from "../services/semester-grades.js?v=20261209-10";

const input = (id, value, label, extra = "") =>
  `<input id="${id}" value="${esc(value)}" aria-label="${label}" ${extra}>`;

export function renderGradeDetails(state, semester, results) {
  if (semester.done) {
    return `<section class="course-details historical-grades" aria-labelledby="details-title">
      <div class="section-heading"><p class="eyebrow">SEMESTRE TERMINADO</p><h2 id="details-title">Notas finales</h2><p>Ingresa la nota final de cada ramo. Si no la recuerdas, déjala vacía: no se completará con un valor estimado.</p></div>
      ${semester.r.map((course, index) => {
        const finalGrade = num(course.historicalFinalGrade);
        const overview = getSemesterCourseOverview(course, semester);
        return `<article class="historical-grade-row"><div><strong>${esc(course.n)}</strong><span class="course-status ${overview.status}">${overview.statusLabel}${overview.finalGrade === null ? "" : ` · ${f(overview.finalGrade)}`}</span></div><label>Nota final<input type="text" inputmode="decimal" value="${finalGrade === null ? "" : esc(finalGrade)}" aria-label="Nota final de ${esc(course.n)}" data-i="${index}" data-k="historicalFinalGrade" placeholder="1,0 a 7,0"></label>${overview.recoveryEligible ? `<label class="recovery-grade-field">Examen recuperativo (con 4,0 apruebas)<input type="text" inputmode="decimal" value="${course.recoveryGrade == null ? "" : esc(course.recoveryGrade)}" aria-label="Nota de examen recuperativo de ${esc(course.n)}" data-i="${index}" data-k="historicalRecoveryGrade" placeholder="1,0 a 7,0"></label>` : ""}</article>`;
      }).join("") || `<p class="empty-state">Este semestre no tiene ramos registrados. Agrégalos desde Notas para ingresar sus notas finales.</p>`}
    </section>`;
  }
  return `<section class="course-details" aria-labelledby="details-title">
    <div class="section-heading"><p class="eyebrow">A TU RITMO</p><h2 id="details-title">Detalle de evaluaciones</h2><p>Abre un ramo para actualizar sus notas. El nombre y la inscripción se administran en Malla.</p></div>
    ${semester.r.map((course, index) => {
      const result = results[index];
      const overview = getSemesterCourseOverview(course, semester);
      const evaluationWeight = course.ev.reduce((total, evaluation) => total + (num(evaluation.p) || 0), 0);
      const examRule = course.examRule || "weighted";
      const examName = course.examName || "Prueba 3";
      const expectedEvaluationWeight = examRule === "weighted" ? 100 - (num(course.ex) ?? 30) : 100;
      const legacyEvaluationWeights = examRule === "weighted" && Math.abs(evaluationWeight - 100) < .01 && Math.abs(expectedEvaluationWeight - 100) > .01;
      const weightsAreComplete = Math.abs(evaluationWeight - expectedEvaluationWeight) < .01 || legacyEvaluationWeights;
      return `<details data-i="${index}" ${index === state.abierto ? "open" : ""}>
        <summary><span><b>${esc(course.n)}</b><br><small>${overview.result.msg}</small></span><span class="big ${overview.result.prom === null ? "" : overview.result.num.replace(",", ".") < 4 ? "mal" : "ok"}">${overview.result.num}</span></summary>
        <div class="grade-editor">
          <section class="grade-editor-block"><div class="grade-editor-heading"><div><strong>Pruebas y trabajos</strong><span>Configura los porcentajes oficiales de este ramo. Arco no reutiliza una ponderación fija para todos.</span></div><span class="weight-total ${weightsAreComplete ? "is-complete" : ""}">${f(evaluationWeight)}% / ${f(expectedEvaluationWeight)}%${legacyEvaluationWeights ? " · anterior" : ""}</span></div>
            <div class="ev grade-columns"><small>Evaluación</small><small>Ponderación</small><small>Nota</small><span></span></div>
            ${course.ev.map((evaluation, evaluationIndex) => `<div class="ev">${input(`en-${index}-${evaluationIndex}`, evaluation.n, "Evaluación", `data-j="${evaluationIndex}" data-k="n"`)}${input(`ep-${index}-${evaluationIndex}`, evaluation.p, "Porcentaje", `data-j="${evaluationIndex}" data-k="p" inputmode="decimal"`)}${input(`ev-${index}-${evaluationIndex}`, evaluation.v, "Nota", `data-j="${evaluationIndex}" data-k="v" inputmode="decimal"`)}<button id="x-${index}-${evaluationIndex}" data-a="delEv" data-j="${evaluationIndex}" aria-label="Quitar evaluación">×</button></div>`).join("")}
            <button id="me-${index}" data-a="ev">+ Agregar evaluación</button>
          </section>
          <section class="grade-editor-block"><div class="grade-editor-heading"><div><strong>Examen y nota final</strong><span>Al ingresar la nota del examen, la nota final de este ramo se guardará en Historial.</span></div></div>
            <div class="grade-field-grid exam-fields"><label>Nombre del examen ${input(`exam-name-${index}`, examName, "Nombre del examen", 'data-k="examName" placeholder="Ej.: Prueba 3"')}</label><label>${esc(examName)} pondera ${input(`w-${index}`, course.ex, "Peso del examen", 'data-k="ex" inputmode="decimal"')} %</label><label>Nota de ${esc(examName)} ${input(`z-${index}`, course.nex, `Nota de ${examName}`, 'data-k="nex" inputmode="decimal" placeholder="1,0 a 7,0"')}</label></div>
          </section>
          <details class="grade-settings"><summary>Configuración de cálculo</summary><div class="grade-field-grid">
            <label>Aprobación ${input(`ma-${index}`, course.minApproval ?? 3.95, "Nota mínima de aprobación", 'data-k="minApproval" inputmode="decimal"')}</label>
            <label>Objetivo ${input(`tg-${index}`, course.targetGrade ?? 4.5, "Nota objetivo", 'data-k="targetGrade" inputmode="decimal"')}</label>
            <label>Nota mínima ${input(`mn-${index}`, course.minGrade ?? 1, "Nota mínima", 'data-k="minGrade" inputmode="decimal"')}</label><label>Nota máxima ${input(`mx-${index}`, course.maxGrade ?? 7, "Nota máxima", 'data-k="maxGrade" inputmode="decimal"')}</label>
            <label>Regla del examen <select id="er-${index}" data-k="examRule" aria-label="Regla de cálculo de examen"><option value="weighted" ${course.examRule !== "replace" && course.examRule !== "presentationOnly" ? "selected" : ""}>Ponderado</option><option value="replace" ${course.examRule === "replace" ? "selected" : ""}>Reemplaza presentación</option><option value="presentationOnly" ${course.examRule === "presentationOnly" ? "selected" : ""}>Solo presentación</option></select></label>
            <label>Simular examen ${input(`se-${index}`, course.simExam ?? "", "Nota simulada de examen", 'data-k="simExam" inputmode="decimal"')}</label>
          </div><label class="manual-course-closed"><input id="closed-${index}" type="checkbox" data-k="closed" ${course.closed ? "checked" : ""}> Marcar ramo cerrado manualmente</label></details>
          ${overview.recoveryEligible ? `<section class="grade-editor-block recovery-grade-field"><div class="grade-editor-heading"><div><strong>Examen recuperativo disponible</strong><span>Este ramo quedó reprobado con una nota entre 3,45 y 3,94. Con nota 4,0 o superior en el recuperativo, se aprueba con 4,0 y se actualiza el Historial.</span></div></div><label>Nota del examen recuperativo ${input(`recovery-${index}`, course.recoveryGrade ?? "", `Nota de examen recuperativo de ${course.n}`, 'data-k="recoveryGrade" inputmode="decimal" placeholder="1,0 a 7,0"')}</label></section>` : ""}
        </div>
      </details>`;
    }).join("")}
  </section>`;
}

export function updateGradeInput(target, state) {
  if (target.dataset.k === "historicalFinalGrade" || target.dataset.k === "historicalRecoveryGrade") {
    const semester = state.sems[state.sem];
    if (!semester?.done) return false;
    const key = target.dataset.k === "historicalFinalGrade" ? "historicalFinalGrade" : "recoveryGrade";
    const value = target.value === "" ? "" : num(target.value);
    if (value !== "" && (value === null || value < 1 || value > 7)) {
      target.value = "";
      target.placeholder = "1,0 a 7,0";
      semester.r[target.dataset.i][key] = "";
      return true;
    }
    const course = semester.r[target.dataset.i];
    if (key === "recoveryGrade" && !getSemesterCourseOverview(course, semester).recoveryEligible) return false;
    course[key] = value;
    if (key === "historicalFinalGrade" && !getSemesterCourseOverview(course, semester).recoveryEligible) delete course.recoveryGrade;
    return true;
  }
  const details = target.closest("details[data-i]");
  if (!details) return false;
  const course = state.sems[state.sem].r[details.dataset.i];
  const key = target.dataset.k;
  let value = target.type === "checkbox" ? target.checked : target.value;
  if (target.type !== "checkbox" && key !== "n" && key !== "examName" && key !== "closed" && key !== "examRule" && value !== "") {
    const parsed = num(value), isGrade = key === "v" || key === "nex" || key === "recoveryGrade";
    if (parsed === null || parsed < (isGrade ? 1 : 0) || parsed > (isGrade ? 7 : 100)) {
      target.value = "";
      target.placeholder = isGrade ? "1 a 7" : "0 a 100";
      value = "";
    }
  }
  (target.dataset.j !== undefined ? course.ev[target.dataset.j] : course)[key] = value;
  if (key === "recoveryGrade" && !getSemesterCourseOverview(course, state.sems[state.sem]).recoveryEligible) {
    target.value = "";
    delete course.recoveryGrade;
    return true;
  }
  if (key === "nex") {
    if (value !== "") {
      course.closed = true;
      course.closedByExam = true;
    } else if (course.closedByExam) {
      course.closed = false;
      course.closedByExam = false;
    }
  } else if (key === "closed") {
    course.closedByExam = false;
  } else if (key === "exam" && value) {
    const wasClosedBySeparateExam = course.closedByExam;
    course.ev.forEach((evaluation, index) => {
      evaluation.exam = index === Number(target.dataset.j);
    });
    if (wasClosedBySeparateExam) {
      course.closed = false;
      course.closedByExam = false;
    }
  }
  if (["nex", "closed", "v", "p", "ex", "examRule", "minApproval"].includes(key) && !getSemesterCourseOverview(course, state.sems[state.sem]).recoveryEligible) delete course.recoveryGrade;
  return true;
}

export function calculateSemesterGrades(semester) {
  return semester.r.map(calc);
}
