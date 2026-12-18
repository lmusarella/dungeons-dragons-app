import { bindAttackShortcut } from './attacks/attacks.controller.js';
import { bindHomeItemDetails } from './inventory/itemDetailActions.controller.js';
import { bindResourcesShortcut } from './resources/resources.controller.js';
import { bindSavingThrowsShortcut } from './savingThrows/savingThrows.controller.js';
import { bindSkillsShortcut } from './skills/skills.controller.js';
import { bindSpellShortcut } from './spells/spells.controller.js';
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
    openRoller,
    onRefresh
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
