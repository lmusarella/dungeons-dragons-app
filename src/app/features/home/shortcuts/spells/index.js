export const spellsShortcut = {
  key: 'spells',
  icon: '✦',
  title: 'Lista incantesimi',
  hint: 'Incantesimi e preparazione',
  panelSelector: '.home-feature-panel--spells'
};

export { bindSpellShortcut } from './spells.controller.js';
export { consumeSpellSlot, restoreSpellSlot } from './data.js';
export { buildSpellAttackRollOptions, chooseSpellSlotLevel, mapCharacterSpellRowToSpell, mapSharedSpellToCharacterSpell } from './model.js';
export { openPreparedSpellsModal, openSpellDrawer, openSpellQuickDetailModal } from './modals.js';
export { openSharedSpellPicker } from './picker.js';
export { buildSpellDamageOverlayConfig } from './utils.js';
export { buildSpellSection } from './spells.view.js';
export * from './preparation.js';
export * from './schools.js';
export * from './sources.js';
