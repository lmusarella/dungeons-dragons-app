export const resourcesShortcut = {
  key: 'resources', icon: '◉', title: 'Abilità & Poteri', hint: 'Poteri e utilizzi',
  panelSelector: '.home-feature-panel--resources'
};

export { bindResourcesShortcut } from './resources.controller.js';
export { buildFeatureRollTables } from './resources.view.js';
export { buildResourceSections } from './resources.view.js';
export * from './characterResourceResolver.js';
export * from './catalogResourceSync.js';
export * from './modals.js';
