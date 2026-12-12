import { getState } from '../state/state.js';

// Wizard-like and tooling routes own their screen: the footer stays blank there.
const EMPTY_FOOTER_ROUTES = new Set(['character-builder', 'ui-kit']);

export function setFooterLoading(isLoading) {
  const footer = document.querySelector('[data-app-footer]');
  if (!footer) return;
  footer.dataset.loading = String(isLoading);
  updateFooter();
}

export function updateFooter() {
  const footer = document.querySelector('[data-app-footer]');
  if (!footer) return;
  const shell = footer.closest('.app-shell');
  const route = shell?.dataset.route || '';
  const { activeCharacterId, characters, activeDungeon } = getState();
  const characterKnown = !characters.length || characters.some((character) => String(character.id) === String(activeCharacterId));
  footer.dataset.mode = footer.dataset.loading !== 'false' ? 'loading' : EMPTY_FOOTER_ROUTES.has(route) ? 'empty' : route === 'characters' ? 'selection' : (route === 'home' && shell?.dataset.view === 'dungeon' ? 'dungeon' : 'game');
  footer.dataset.hasCharacter = String(Boolean(activeCharacterId) && characterKnown);
  footer.dataset.hasDungeon = String(Boolean(activeDungeon));
}
