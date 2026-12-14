import { buildAppFooter } from './footer.view.js';
import { buildAppHeader } from './header.view.js';

export function buildAppShell(baseUrl) {
  return `
    <div class="app-shell">
      ${buildAppHeader(baseUrl)}
      <div class="offline-banner" data-offline-banner hidden>Offline (solo lettura)</div>
      <main class="app-main" data-route-outlet></main>
      <section class="app-dungeon" data-dungeon-stage aria-label="Dungeon" aria-hidden="true" inert></section>
      <section class="app-compendium" data-compendium-stage aria-label="Compendio" aria-hidden="true" inert></section>
      <section class="app-journal" data-journal-stage aria-label="Diario" aria-hidden="true" inert></section>
      ${buildAppFooter(baseUrl)}
      <div class="drawer" data-drawer><div class="drawer-overlay" data-drawer-close></div><div class="drawer-panel"><div data-drawer-body></div></div></div>
      <div class="modal ui-modal-host" data-confirm-modal hidden>
        <div class="modal-overlay ui-modal__backdrop" data-confirm-overlay></div>
        <div class="modal-card ui-modal ui-modal--sm" role="dialog" aria-modal="true">
          <div class="modal-header ui-modal__header"><div class="modal-header__top modal-header__top--confirm"><p class="modal-title ui-modal__title" data-confirm-title>Conferma</p></div><div class="modal-divider" aria-hidden="true"></div></div>
          <div class="modal-body ui-modal__body"><p data-confirm-message></p></div>
          <div class="modal-footer ui-modal__footer"><div class="modal-divider" aria-hidden="true"></div><div class="modal-actions ui-cluster"><div class="modal-actions__left"><button class="cb__ghost ui-button" data-confirm-cancel>Annulla</button></div><div class="modal-actions__right"><button class="cb__primary ui-button" data-confirm-ok>Conferma</button></div></div></div>
        </div>
      </div>
      <div class="modal ui-modal-host" data-form-modal hidden>
        <div class="modal-overlay ui-modal__backdrop" data-form-overlay></div>
        <div class="modal-card ui-modal" role="dialog" aria-modal="true">
          <div class="modal-header ui-modal__header"><div class="modal-header__top"><p class="modal-title ui-modal__title" data-form-title>Inserisci dati</p><div class="modal-header__actions" data-form-header-actions></div></div><div class="modal-divider" aria-hidden="true"></div></div>
          <form data-form-body class="modal-form ui-stack"><div class="modal-body ui-modal__body" data-form-fields></div><div class="modal-footer ui-modal__footer"><div class="modal-divider" aria-hidden="true"></div><div class="modal-actions ui-cluster"><div class="modal-actions__left"><button class="cb__ghost ui-button" type="button" data-form-cancel>Annulla</button></div><div class="modal-actions__right"><button class="cb__primary ui-button" type="submit" data-form-submit>Conferma</button></div></div></div></form>
        </div>
      </div>
      <div class="toast-container" data-toast-container></div>
      <div class="app-loading-overlay is-visible is-page" data-app-loader><div class="app-loading-spinner" aria-hidden="true"></div><p class="app-loading-text">Caricamento in corso...</p></div>
    </div>`;
}
