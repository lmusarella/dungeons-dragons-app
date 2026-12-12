import { FOOTER_ACTIONS, FOOTER_DUNGEON_ACTIONS, FOOTER_SELECTION_ACTIONS } from './footer.constants.js';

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
    <footer class="app-footer" data-app-footer data-mode="loading" data-loading="true" data-has-character="false" data-has-dungeon="false" aria-label="Azioni rapide">
      ${FOOTER_ACTIONS.map((action) => button(baseUrl, action, 'game', `data-game-action ${action.requiresCharacter ? 'data-requires-character' : ''}`)).join('')}
      ${FOOTER_SELECTION_ACTIONS.map((action) => button(baseUrl, action, 'selection', `data-footer-selection="${action.selection}"`)).join('')}
      ${FOOTER_DUNGEON_ACTIONS.map((action) => button(baseUrl, action, 'dungeon', 'data-game-action')).join('')}
    </footer>`;
}
