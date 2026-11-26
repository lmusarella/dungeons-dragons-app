import { bindAttackShortcut } from './attacks/controller.js';
import { bindHomeItemDetails } from './inventory/itemDetailController.js';
import { bindResourcesShortcut } from './resources/controller.js';
import { bindSavingThrowsShortcut } from './savingThrows/controller.js';
import { bindSkillsShortcut } from './skills/controller.js';
import { bindSpellShortcut } from './spells/controller.js';
import { bindGeneralModifierEditors } from './shared/generalModifiers.js';

export function bindHomeShortcuts({
  container,
  character,
  sheetCharacter,
  items = [],
  companions = [],
  resources = [],
  featureMechanics = [],
  canEditCharacter,
  canManageResources,
  openRoller,
  openSpellPicker,
  onRefresh
}) {
  const attackShortcut = bindAttackShortcut({
    container,
    character,
    sheetCharacter,
    items,
    companions,
    canEditCharacter,
    openRoller,
    onRefresh
  });

  bindSpellShortcut({
    container,
    character,
    canEditCharacter,
    openPicker: openSpellPicker,
    onRefresh
  });

  bindSavingThrowsShortcut({
    container,
    character,
    canEditCharacter,
    openRoller,
    onRefresh
  });

  bindSkillsShortcut({
    container,
    character,
    sheetCharacter,
    items,
    canEditCharacter,
    openRoller
  });

  bindResourcesShortcut({
    container,
    character,
    resources,
    canManageResources,
    featureMechanics,
    onRefresh
  });

  bindGeneralModifierEditors({
    container,
    character,
    canEditCharacter,
    onRefresh
  });

  bindHomeItemDetails({
    container,
    character,
    items,
    canEditCharacter,
    onRefresh
  });

  return attackShortcut;
}
