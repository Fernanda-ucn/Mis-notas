import { UCN_CAREERS } from "../services/careers.js?v=20261209-10";
import { createLocalProfile } from "../services/local-auth.js?v=20261209-10";
import { esc } from "./html.js?v=20261209-10";

export function renderRegistrationForm() {
  return `
    <h2 id="access-title">Crea tu perfil de prueba</h2>
    <p class="auth-intro">Tus datos quedarán guardados en este navegador.</p>
    <form id="auth-form">
      <label class="auth-field">Tu nombre
        <span class="auth-input-wrap"><input id="auth-name" name="name" type="text" autocomplete="name" placeholder="¿Cómo te llamamos?" required></span>
      </label>
      <label class="auth-field">Correo electrónico
        <span class="auth-input-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
          <input id="auth-email" name="email" type="email" autocomplete="email" placeholder="tu@correo.com" required>
        </span>
      </label>
      <label class="auth-field">Contraseña
        <span class="auth-input-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>
          <input id="auth-password" name="password" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" minlength="8" required>
        </span>
      </label>
      <label class="auth-field">Sede
        <select id="auth-campus" name="campus" required>
          <option value="">Selecciona tu sede</option>
          <option value="antofagasta">Antofagasta</option>
          <option value="coquimbo">Coquimbo</option>
          <option value="sin-especificar">La fuente no indica sede</option>
        </select>
      </label>
      <label class="auth-field">Carrera
        <select id="auth-career" name="career" required disabled>
          <option value="">Primero selecciona una sede</option>
        </select>
      </label>
      <small class="career-source">Modo de prueba local: no es autenticación real y no sincroniza entre dispositivos. La contraseña no se guarda en texto plano.</small>
      <button class="auth-submit" type="submit">Crear perfil <span aria-hidden="true">&#8594;</span></button>
    </form>
    <p class="auth-notice" id="auth-status" role="status">Este perfil sirve para probar Arco en este navegador. No hay conexión con Google.</p>
  `;
}

export function handleCampusChange(event) {
  if (event.target.id !== "auth-campus") return false;
  const campus = event.target.value;
  const careerSelect = document.getElementById("auth-career");
  const careers = UCN_CAREERS.filter(career => career.campuses.includes(campus));
  careerSelect.innerHTML = `<option value="">Selecciona tu carrera</option>${careers.map(career =>
    `<option value="${esc(career.name)}">${esc(career.name)}</option>`
  ).join("")}`;
  careerSelect.disabled = !campus;
  return true;
}

export async function handleRegistrationSubmit(event) {
  if (event.target.id !== "auth-form") return null;
  event.preventDefault();
  const status = document.getElementById("auth-status");
  const form = new FormData(event.target);
  try {
    const profile = await createLocalProfile({
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
      campus: form.get("campus"),
      career: form.get("career")
    });
    event.target.reset();
    return profile;
  } catch (error) {
    status.textContent = error.message || "No se pudo crear el perfil de prueba.";
    return null;
  }
}