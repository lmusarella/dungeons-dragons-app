import { FOOTER_ACTIONS, FOOTER_SELECTION_ACTIONS, FOOTER_WIZARD_ACTIONS } from './footer.constants.js';

const toDataAttributes = (dataset = {}) => Object.entries(dataset)
  .map(([key, value]) => `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${value}"`)
  .join(' ');

const icon = (baseUrl, { artwork, glyph }) => (artwork
  ? `<span class="app-footer__icon" aria-hidden="true"><img src="${baseUrl}${artwork}" alt="" /></span>`
  : `<span class="app-footer__icon app-footer__icon--glyph" aria-hidden="true">${glyph}</span>`);

const button = (baseUrl, action, group, extra = '') => `
  <button class="app-footer__button app-footer__button--${action.key}" type="button" data-footer-group="${group}" ${extra} ${toDataAttributes(action.dataset)}>
    ${icon(baseUrl, action)}
    <strong>${action.label}</strong>
  </button>`;

export function buildAppFooter(baseUrl) {
  return `
    <footer class="app-footer fantasy-footer" data-app-footer data-mode="game" data-loading="true" data-has-character="true" data-has-dungeon="false" aria-label="Azioni rapide" aria-busy="true" inert>
      <span class="app-footer__backdrop" aria-hidden="true"></span>
      ${FOOTER_ACTIONS.map((action) => button(baseUrl, action, 'game', `data-game-action ${action.requiresCharacter ? 'data-requires-character' : ''}`)).join('')}
      ${FOOTER_SELECTION_ACTIONS.map((action) => button(baseUrl, action, 'selection', `data-footer-selection="${action.selection}"`)).join('')}
      ${FOOTER_WIZARD_ACTIONS.map((action) => button(baseUrl, action, 'wizard', `data-footer-wizard="${action.wizard}"`)).join('')}
      <a class="app-footer__button app-footer__button--catalog" href="#/dnd-catalog" data-footer-group="compendium" data-footer-catalog hidden><span class="app-footer__icon app-footer__icon--glyph" aria-hidden="true">⚙</span><strong>Gestione catalogo</strong></a>
      <div class="app-footer__tools" data-footer-group="dungeon" data-footer-room-tools></div>
      <div class="app-footer__tools app-footer__tools--journal" data-footer-group="journal" data-footer-journal-tools></div>
    </footer>`;
}
