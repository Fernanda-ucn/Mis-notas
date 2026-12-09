import { esc } from "./html.js?v=20261209-10";
import { orcaIllustration } from "./mascot.js?v=20261209-10";

export function renderProfileWelcome(profile, semesterName, journey, semesters, enrollmentSem) {
  return `<section class="welcome-card" aria-label="Tu camino a la meta">
    <div class="welcome-copy">
      <p class="welcome-kicker"><span aria-hidden="true">&#10024;</span> TU CAMINO A LA META</p>
      <p class="welcome-greeting">¡Hola, <b>${esc(String(profile.n).trim().split(/\s+/)[0])}</b>!</p>
      <h2>${esc(semesterName)}</h2>
      <p class="welcome-message">${esc(profile.c)} · Paso a paso, cada semestre cuenta.</p>
      <label class="welcome-semester-control">Semestre que estás cursando<select id="enrollment-sem" aria-label="Semestre que estás cursando">${semesters.map((semester, index) => `<option value="${index}" ${index === enrollmentSem ? "selected" : ""}>${esc(semester.n)}</option>`).join("")}</select></label>
      ${journey}
      <div class="profile-local-tools">
        <p>Modo de prueba local: tus datos se guardan en este navegador y no se sincronizan entre dispositivos. No es autenticación real.</p>
        <div class="profile-actions">
          <button type="button" data-a="logout">Cerrar sesión</button>
          <button type="button" data-a="delete-local-profile">Eliminar perfil de prueba</button>
        </div>
      </div>
    </div>
    <div class="mascot-card">
      <span class="mascot-glow" aria-hidden="true"></span>
      <span class="mascot-bubbles" aria-hidden="true"></span>
      <span class="pet orca-dashboard" aria-hidden="true">${orcaIllustration}</span>
      <span class="mascot-name">Arco</span>
      <span class="mascot-caption">Tu compañera de estudio</span>
    </div>
  </section>`;
}
