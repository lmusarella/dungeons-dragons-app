export const attacksShortcut = {
  key: 'attacks',
  icon: '⚔',
  title: 'Attacchi',
  hint: 'Armi e danni',
  panelSelector: '.home-feature-panel--attacks'
};

export { bindAttackShortcut, buildAttackRollOptions, createAttackConfigurator } from './attacks.controller.js';
export { buildAttackSection } from './attacks.view.js';
export {
  buildWeaponDamageOverlayConfig,
  calculateUnarmedAttackBonuses,
  formatSigned,
  getAbilityModifier,
  getWeaponDamageModes,
  normalizeNumber
} from './utils.js';
