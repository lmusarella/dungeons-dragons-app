import { updateFooter } from './footer.controller.js';

// The stage hosts the route (character sheet) plus slide-in panes: the active dungeon and the compendium.
const PANES = { dungeon: '[data-dungeon-stage]', compendium: '[data-compendium-stage]', journal: '[data-journal-stage]' };

export function getStageView() {
  const view = document.querySelector('.app-shell')?.dataset.view;
  return PANES[view] ? view : 'sheet';
}

export function setStageView(view) {
  const shell = document.querySelector('.app-shell');
  if (!shell) return;
  const next = PANES[view] ? view : 'sheet';
  shell.dataset.view = next;
  Object.entries(PANES).forEach(([name, selector]) => {
    const pane = shell.querySelector(selector);
    if (!pane) return;
    pane.setAttribute('aria-hidden', String(next !== name));
    pane.toggleAttribute('inert', next !== name);
  });
  shell.querySelector('[data-route-outlet]')?.toggleAttribute('inert', next !== 'sheet');
  const selectedCards = {
    sheet: '[data-character-row]', dungeon: '[data-dungeon-row]', compendium: '[data-compendium-row]', journal: '[data-journal-row]'
  };
  const compendiumRoutes = new Set(['dnd-catalog', 'item-aliases', 'spell-aliases']);
  const selectedView = next === 'sheet' && compendiumRoutes.has(shell.dataset.route) ? 'compendium' : next;
  Object.entries(selectedCards).forEach(([name, selector]) => {
    const card = shell.querySelector(selector);
    if (!card) return;
    card.classList.toggle('is-selected', selectedView === name);
    card.setAttribute('aria-current', selectedView === name ? 'page' : 'false');
  });
  updateFooter();
}
