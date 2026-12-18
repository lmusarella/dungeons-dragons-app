import {
  buildAbilityRollOptions,
  buildSkillRollOptions,
  buildSpecialSkillRollOptions
} from './skills.model.js';
import { openSingleRollBonusEditor } from '../shared/generalModifiers.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';

function bindCardActivation(card, activate) {
  card.addEventListener('click', (event) => {
    if (event.target.closest('[data-edit-roll-bonus]')) return;
    activate();
  });
  card.addEventListener('keydown', (event) => {
    if (!['Enter', ' '].includes(event.key) || event.target.closest('button')) return;
    event.preventDefault();
    activate();
  });
}

function openSelectedRoll({
  options,
  selectedValue,
  title,
  selectionLabel,
  character,
  canEditCharacter,
  openRoller
}) {
  const selected = options.find((entry) => entry.value === selectedValue);
  if (!selected) return;
  openRoller({
    title: `${title} • ${selected.shortLabel || selected.label}`,
    mode: 'd20',
    rollType: 'TA',
    selection: { label: selectionLabel, options, value: selected.value },
    allowInspiration: Boolean(character?.data?.inspiration) && canEditCharacter,
    weakPoints: Number(character?.data?.hp?.weak_points) || 0,
    characterId: character.id
  });
}

export function bindSkillsShortcut({
  container,
  character,
  sheetCharacter = character,
  items = [],
  canEditCharacter,
  openRoller,
  onRefresh
}) {
  if (!container || !character) return;

  container.querySelectorAll('[data-skill-card]').forEach((card) => bindCardActivation(card, () => {
    if (!card.dataset.skillCard) return;
    openSelectedRoll({
      options: buildSkillRollOptions(character, items),
      selectedValue: card.dataset.skillCard,
      title: 'Tiro abilità',
      selectionLabel: 'Abilità',
      character,
      canEditCharacter,
      openRoller
    });
  }));

  container.querySelectorAll('[data-edit-roll-bonus="skills"]').forEach((button) => button.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!canEditCharacter) return;
    const dialog = button.closest('dialog.sheet-detail');
    const present = dialog?.open ? (options) => presentSheetDetail(dialog, options) : undefined;
    await openSingleRollBonusEditor(character, 'skills', button.dataset.rollKey, button.dataset.rollLabel, onRefresh, { present });
  }));

  container.querySelectorAll('[data-ability-card]').forEach((card) => card.addEventListener('click', () => {
    openSelectedRoll({
      options: buildAbilityRollOptions(sheetCharacter, items),
      selectedValue: card.dataset.abilityCard,
      title: 'Prova di caratteristica',
      selectionLabel: 'Caratteristica',
      character,
      canEditCharacter,
      openRoller
    });
  }));

  container.querySelectorAll('[data-special-skill-card]').forEach((card) => card.addEventListener('click', () => {
    if (!card.dataset.specialSkillCard) return;
    openSelectedRoll({
      options: buildSpecialSkillRollOptions(character, items),
      selectedValue: card.dataset.specialSkillCard,
      title: 'Tiro abilità speciale',
      selectionLabel: 'Abilità speciale',
      character,
      canEditCharacter,
      openRoller
    });
  }));
}
