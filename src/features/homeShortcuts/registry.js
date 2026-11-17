import { attacksShortcut } from './attacks/index.js';
import { equipmentShortcut } from './equipment/index.js';
import { familiarsShortcut } from './familiars/index.js';
import { inventoryShortcut } from './inventory/index.js';
import { journalShortcut } from './journal/index.js';
import { resourcesShortcut } from './resources/index.js';
import { savingThrowsShortcut } from './savingThrows/index.js';
import { skillsShortcut } from './skills/index.js';
import { spellsShortcut } from './spells/index.js';

export const embeddedHomePanelShortcuts = Object.freeze([
  attacksShortcut,
  spellsShortcut,
  skillsShortcut,
  savingThrowsShortcut,
  resourcesShortcut,
  equipmentShortcut
]);

export const homeShortcuts = Object.freeze([
  ...embeddedHomePanelShortcuts,
  inventoryShortcut,
  familiarsShortcut,
  journalShortcut
]);
