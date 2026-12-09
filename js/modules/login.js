import { signInLocalProfile } from "../services/local-auth.js?v=20261209-10";

export function renderLoginForm() {
  return `
    <h2 id="access-title">Iniciar sesión</h2>
    <p class="auth-intro">Continúa tu camino con Arco.</p>
    <form id="auth-form">
      <label class="auth-field">Correo electrónico
        <span class="auth-input-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
          <input id="auth-email" name="email" type="email" autocomplete="email" placeholder="tu@correo.com" required>
        </span>
      </label>
      <label class="auth-field">Contraseña
        <span class="auth-input-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>
          <input id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="Ingresa tu contraseña" required>
        </span>
      </label>
      <button class="auth-submit" type="submit">Entrar <span aria-hidden="true">&#8594;</span></button>
    </form>
    <p class="auth-notice" id="auth-status" role="status">Modo de prueba local: el perfil y tus datos se guardan solo en este navegador. No hay conexión con Google ni sincronización entre dispositivos.</p>
  `;
}

export async function handleLoginSubmit(event) {
  if (event.target.id !== "auth-form") return null;
  event.preventDefault();
  const status = document.getElementById("auth-status");
  status.textContent = "Comprobando el perfil de prueba…";
  const form = new FormData(event.target);
  try {
    const profile = await signInLocalProfile(form.get("email"), form.get("password"));
    event.target.reset();
    return profile;
  } catch (error) {
    status.textContent = error.message || "No se pudo iniciar sesión.";
    return null;
  }
}
