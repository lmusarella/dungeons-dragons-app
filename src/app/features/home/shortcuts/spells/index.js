export const spellsShortcut = {
  key: 'spells',
  icon: '✦',
  title: 'Lista incantesimi',
  hint: 'Incantesimi e preparazione',
  panelSelector: '.home-feature-panel--spells'
};

export { bindSpellShortcut } from './spells.controller.js';
export { consumeSpellSlot, restoreSpellSlot } from './data.js';
export * from './spells.model.js';
export { openSpellDrawer } from './drawer/drawer.controller.js';
export { openSpellQuickDetailModal } from './quickDetail/quickDetail.controller.js';
export { openPreparedSpellsModal } from './preparation/preparation.controller.js';
export { openSharedSpellPicker } from './picker.js';
export { buildSpellPlayCard, buildSpellSection } from './spells.view.js';
export * from './preparation.js';
