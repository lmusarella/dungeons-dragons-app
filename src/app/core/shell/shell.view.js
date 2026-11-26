import { buildAppHeader } from './header.view.js';

export function buildAppShell(baseUrl) {
  return `
    <div class="app-shell">
      ${buildAppHeader(baseUrl)}
      <div class="offline-banner" data-offline-banner hidden>Offline (solo lettura)</div>
      <main class="app-main" data-route-outlet></main>
      <div class="drawer" data-drawer><div class="drawer-overlay" data-drawer-close></div><div class="drawer-panel"><div data-drawer-body></div></div></div>
      <div class="modal" data-confirm-modal hidden>
        <div class="modal-overlay" data-confirm-overlay></div>
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header"><div class="modal-header__top modal-header__top--confirm"><p class="modal-title" data-confirm-title>Conferma</p></div><div class="modal-divider" aria-hidden="true"></div></div>
          <div class="modal-body"><p data-confirm-message></p></div>
          <div class="modal-footer"><div class="modal-divider" aria-hidden="true"></div><div class="modal-actions"><div class="modal-actions__left"><button class="ghost-button" data-confirm-cancel>Annulla</button></div><div class="modal-actions__right"><button class="primary" data-confirm-ok>Conferma</button></div></div></div>
        </div>
      </div>
      <div class="modal" data-form-modal hidden>
        <div class="modal-overlay" data-form-overlay></div>
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header"><div class="modal-header__top"><p class="modal-title" data-form-title>Inserisci dati</p><div class="modal-header__actions" data-form-header-actions></div></div><div class="modal-divider" aria-hidden="true"></div></div>
          <form data-form-body class="modal-form"><div class="modal-body" data-form-fields></div><div class="modal-footer"><div class="modal-divider" aria-hidden="true"></div><div class="modal-actions"><div class="modal-actions__left"><button class="ghost-button" type="button" data-form-cancel>Annulla</button></div><div class="modal-actions__right"><button class="primary" type="submit" data-form-submit>Conferma</button></div></div></div></form>
        </div>
      </div>
      <div class="toast-container" data-toast-container></div>
      <div class="app-loading-overlay" data-app-loader hidden><div class="app-loading-spinner" aria-hidden="true"></div><p class="app-loading-text">Caricamento in corso...</p></div>
    </div>`;
}
