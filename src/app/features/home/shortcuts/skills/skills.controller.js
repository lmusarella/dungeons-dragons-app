import {
  buildAbilityRollOptions,
  buildSkillRollOptions,
  buildSpecialSkillRollOptions
} from './skills.model.js';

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
  openRoller
}) {
  if (!container || !character) return;

  container.querySelectorAll('[data-skill-card]').forEach((card) => card.addEventListener('click', () => {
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
