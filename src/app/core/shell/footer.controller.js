import { getState } from '../state/state.js';

// Wizard-like and tooling routes own their screen: the footer stays blank there.
const EMPTY_FOOTER_ROUTES = new Set(['ui-kit', 'dnd-catalog', 'library', 'item-aliases', 'spell-aliases']);

export function setFooterLoading(isLoading) {
  const footer = document.querySelector('[data-app-footer]');
  if (!footer) return;
  footer.setAttribute('aria-busy', String(isLoading));
  // Route data may still be loading after the shared header/footer context is
  // ready. Keep both pieces of chrome in sync instead of blanking the footer.
  if (!isLoading) updateFooter();
}

export function updateFooter() {
  const footer = document.querySelector('[data-app-footer]');
  if (!footer) return;
  const shell = footer.closest('.app-shell');
  const route = shell?.dataset.route || '';
  const { user, activeCharacterId, characters, activeDungeon } = getState();
  const activeCharacter = characters.find((character) => String(character.id) === String(activeCharacterId));
  const characterKnown = !characters.length || characters.some((character) => String(character.id) === String(activeCharacterId));
  const hasIndependentFooter = route === 'characters' || route === 'character-builder';
  footer.dataset.loading = String(!hasIndependentFooter && !(user && activeCharacter));
  footer.dataset.mode = EMPTY_FOOTER_ROUTES.has(route) ? 'empty' : route === 'character-builder' ? 'wizard' : route === 'characters' ? 'selection' : (route === 'home' && shell?.dataset.view === 'dungeon' ? 'dungeon' : route === 'home' && shell?.dataset.view === 'compendium' ? 'compendium' : route === 'home' && shell?.dataset.view === 'journal' ? 'journal' : 'game');
  if (footer.dataset.mode === 'dungeon' && !footer.querySelector('[data-footer-room-tools]')?.childElementCount) renderRoomTools();
  footer.dataset.hasCharacter = String(Boolean(activeCharacterId) && characterKnown);
  footer.dataset.hasDungeon = String(Boolean(activeDungeon && activeCharacterId));
}

let roomTools = [];
let journalTools = [];

function buildRoomTool(tool) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `app-footer__button app-footer__button--tool${tool.active ? ' is-active' : ''}${tool.danger ? ' is-danger' : ''}`;
  button.setAttribute('aria-pressed', String(Boolean(tool.active)));
  button.disabled = Boolean(tool.disabled);
  if (tool.key) button.dataset.tool = tool.key;
  const icon = document.createElement('span');
  icon.className = 'app-footer__icon app-footer__icon--glyph';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = tool.glyph || '•';
  const label = document.createElement('strong');
  label.textContent = tool.label;
  button.append(icon, label);
  button.addEventListener('click', tool.onClick);
  return button;
}

function renderRoomTools() {
  const host = document.querySelector('[data-footer-room-tools]');
  if (!host) return;
  const group = (className, list) => {
    const element = document.createElement('div');
    element.className = className;
    element.append(...list.map(buildRoomTool));
    return element;
  };
  host.classList.toggle('has-active', roomTools.some((tool) => tool.active));
  host.replaceChildren(
    group('app-footer__tools-start', roomTools.filter((tool) => tool.side === 'start')),
    group('app-footer__tools-main', roomTools.filter((tool) => !tool.side)),
    group('app-footer__tools-end', roomTools.filter((tool) => tool.side === 'end'))
  );
}

/** Room tools (DM and player actions) shown in the footer while the dungeon is visible. They survive leaving and re-entering the view. */
export function setFooterRoomTools(tools = []) {
  roomTools = tools;
  renderRoomTools();
}

function renderJournalTools() {
  const host = document.querySelector('[data-footer-journal-tools]');
  if (!host) return;
  host.replaceChildren(...journalTools.map(buildRoomTool));
}

/** Contextual actions shown only while the journal pane is active. */
export function setFooterJournalTools(tools = []) {
  journalTools = tools;
  renderJournalTools();
}
