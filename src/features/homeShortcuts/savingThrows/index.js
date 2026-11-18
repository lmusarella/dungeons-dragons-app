export const savingThrowsShortcut = {
  key: 'saves', icon: '◈', title: 'Tiri salvezza', hint: 'Resisti agli effetti',
  panelSelector: '.home-feature-panel--saves'
};

export { bindSavingThrowsShortcut } from './controller.js';
export { buildSavingThrowRollOptions } from './model.js';
export { buildSavingThrowSection } from './view.js';
