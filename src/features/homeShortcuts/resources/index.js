export const resourcesShortcut = {
  key: 'resources', icon: '◉', title: 'Abilità & Poteri', hint: 'Poteri e utilizzi',
  panelSelector: '.home-feature-panel--resources'
};

export { bindResourcesShortcut } from './controller.js';
export { buildFeatureRollTables } from './view.js';
export { buildResourceSections } from './view.js';
export * from './characterResourceResolver.js';
export * from './catalogResourceSync.js';
export * from './modals.js';
