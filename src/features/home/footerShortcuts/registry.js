import { diceFooterShortcut } from './dice/index.js';
import { lootFooterShortcut } from './loot/index.js';
import { restFooterShortcuts } from './rest/index.js';
import { walletFooterShortcuts } from './wallet/index.js';

export const homeFooterShortcuts = Object.freeze([
  diceFooterShortcut,
  ...restFooterShortcuts,
  ...walletFooterShortcuts,
  lootFooterShortcut
]);
