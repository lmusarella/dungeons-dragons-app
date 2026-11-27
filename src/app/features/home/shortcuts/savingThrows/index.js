export const savingThrowsShortcut = {
  key: 'saves', icon: '◈', title: 'Tiri salvezza', hint: 'Resisti agli effetti',
  panelSelector: '.home-feature-panel--saves'
};

export { bindSavingThrowsShortcut } from './savingThrows.controller.js';
export { buildSavingThrowRollOptions } from './savingThrows.model.js';
export { buildSavingThrowSection } from './savingThrows.view.js';
