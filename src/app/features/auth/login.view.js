

export function buildLoginView(baseUrl) {
  return `
    <section class="login-view auth-screen">
      <div class="login-experience">
        <aside class="login-story" aria-label="Gestionale schede personaggi">
          <div class="login-story__brand">
            <span class="login-story__mark" aria-hidden="true">D20</span>
            <span>Compendio dell’avventuriero</span>
          </div>
          <div class="login-story__copy">
            <p class="login-story__eyebrow">La tua campagna, sempre pronta</p>
            <h1>Ogni tiro.<br />Ogni scelta.<br /><em>Un’unica scheda.</em></h1>
            <p>Accedi al personaggio, ritrova le risorse e torna subito al tavolo.</p>
            <div class="login-story__features" aria-label="Funzionalità principali">
              <span>Sessione rapida</span><span>Tablet friendly</span><span>Dati sincronizzati</span>
            </div>
          </div>
          <p class="login-story__footer">Pensato per lasciare più spazio al gioco.</p>
        </aside>
        <div class="login-panel">
          <div class="card login-card login-card--refined">
            <div class="login-header">
              <img class="login-logo" src="${baseUrl}icons/logo_dd.png" alt="Dungeon & Dragon" />
              <div>
                <p class="eyebrow">Bentornato</p>
                <p class="login-title">Accedi alla campagna</p>
              </div>
            </div>
            <p class="login-subtitle">Inserisci le credenziali oppure crea un nuovo profilo.</p>
            <form class="login-form" data-login-form>
              <label class="ui-field">
                <span class="ui-field__label">Email</span>
                <input class="ui-control" type="email" name="email" required autocomplete="email" placeholder="nome@email.it" />
              </label>
              <label class="ui-field">
                <span class="ui-field__label">Password</span>
                <input class="ui-control" type="password" name="password" required minlength="6" autocomplete="current-password" placeholder="Almeno 6 caratteri" />
              </label>
              <div class="login-form__toggle-row">
                <label class="ui-choice-card ui-choice-card--wide">
                  <input class="ui-choice-card__input" type="checkbox" name="signup" />
                  <span class="ui-choice-card__check" aria-hidden="true">✓</span>
                  <span class="ui-choice-card__text"><strong>Nuovo account</strong><small>Seleziona per registrarti</small></span>
                </label>
              </div>
              <div class="login-form__actions">
                <button class="cb__primary" type="submit" data-login-submit>Accedi</button>
              </div>
            </form>
            <div class="login-security-note"><span aria-hidden="true">✓</span><span>I dati del personaggio restano associati al tuo profilo.</span></div>
          </div>
        </div>
      </div>
    </section>
  `;
}
