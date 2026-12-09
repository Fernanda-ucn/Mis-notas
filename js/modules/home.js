import { orcaIllustration } from "./mascot.js?v=20261209-1";

export function renderHome(mode, authForm) {
  return `
    <section class="access-hero" aria-label="Portada de Arco">
      <svg class="ocean-waves" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 130C170 210 265 80 450 140s260 155 450 70 340-80 540 15v95H0z" fill="#1481d2" opacity=".3"/>
        <path d="M0 205c180-95 325 80 520 45s290-110 470-45 285 110 450 20v95H0z" fill="#59b9ef" opacity=".24"/>
        <path d="M0 248c220-75 310 95 520 40s320-80 490-20 280 90 430 25v27H0z" fill="#9adfff" opacity=".18"/>
      </svg>
      <div class="access-copy">
        <p class="access-kicker"><span aria-hidden="true">✦</span> TU UNIVERSIDAD, A TU RITMO</p>
        <h1 class="access-brand">Arco<span aria-hidden="true">&#10024;</span></h1>
        <p class="access-tagline">Haz que cada nota<br><span>te acerque a tu meta</span> <i aria-hidden="true">&#9825;</i></p>
        <p class="access-description">Tus ramos, evaluaciones y avances, en un solo lugar.</p>
        <div class="orca-scene" aria-label="Arco, tu orca guía">
          <span class="orca-bubble bubble-one" aria-hidden="true"></span>
          <span class="orca-bubble bubble-two" aria-hidden="true"></span>
          <div class="orca-art">${orcaIllustration}</div>
          <span class="orca-caption"><i aria-hidden="true">✦</i> Tu compañera de estudio</span>
        </div>
      </div>
      <section class="access-card" id="auth-card" aria-labelledby="access-title">
        <div class="auth-tabs" role="tablist" aria-label="Acceso a Arco">
          <button type="button" role="tab" aria-controls="auth-form" aria-selected="${mode === "login"}" class="${mode === "login" ? "active" : ""}" data-a="auth-mode" data-mode="login">Iniciar sesión</button>
          <button type="button" role="tab" aria-controls="auth-form" aria-selected="${mode === "register"}" class="${mode === "register" ? "active" : ""}" data-a="auth-mode" data-mode="register">Registrarse</button>
        </div>
        ${authForm}
      </section>
    </section>
  `;
}
