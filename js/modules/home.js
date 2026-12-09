export function renderHome(mode, authForm) {
  return `
    <section class="access-hero" aria-label="Portada de Arco">
      <div class="access-copy">
        <div class="access-brand-row"><span class="access-brand-mark" aria-hidden="true"><span></span></span><span class="access-brand">Arco</span></div>
        <p class="access-kicker">ORGANIZACIÓN ACADÉMICA</p>
        <h1 class="access-tagline">Tu vida universitaria,<br>organizada.</h1>
        <p class="access-description">Organiza tus ramos, registra tus notas y planifica tu avance académico.</p>
        <div class="orca-scene" role="img" aria-label="Símbolo minimalista inspirado en la mancha blanca de una orca">
          <span class="orca-mark" aria-hidden="true"></span>
          <span class="orca-caption">SEGUIMIENTO ACADÉMICO</span>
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
