export const attacksShortcut = {
  key: 'attacks',
  icon: '⚔',
  title: 'Attacchi',
  hint: 'Armi e danni',
  panelSelector: '.home-feature-panel--attacks'
};

export {
  bindAttackShortcut,
  buildAttackPlayCard,
  buildAttackRollOptions,
  buildWeaponDamageOverlayConfig,
  calculateUnarmedAttackBonuses,
  createAttackConfigurator,
  getWeaponDamageModes,
  weaponAttackVariants,
  weaponForAttackRange
} from './attacks.controller.js';
export { buildAttackSection } from './attacks.view.js';
