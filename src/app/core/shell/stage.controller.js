import { updateFooter } from './footer.controller.js';

// The stage hosts two panes side by side: the route (character sheet) and the active dungeon.
export function getStageView() {
  return document.querySelector('.app-shell')?.dataset.view === 'dungeon' ? 'dungeon' : 'sheet';
}

export function setStageView(view) {
  const shell = document.querySelector('.app-shell');
  if (!shell) return;
  const next = view === 'dungeon' ? 'dungeon' : 'sheet';
  shell.dataset.view = next;
  const pane = shell.querySelector('[data-dungeon-stage]');
  if (pane) {
    pane.setAttribute('aria-hidden', String(next !== 'dungeon'));
    pane.toggleAttribute('inert', next !== 'dungeon');
  }
  shell.querySelector('[data-route-outlet]')?.toggleAttribute('inert', next === 'dungeon');
  updateFooter();
}
