import { getAbilityModifier } from '../../../../shared/utils/character.js';

function getDefaultStatBlock() {
  return {
    image_url: '',
    proficiency_bonus: 2,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    saving_throws: {},
    armor_class: null,
    initiative: null,
    darkvision_range_m: null,
    hp: { current: 1, max: 1, temp: 0 },
    speeds: { walk: 9, swim: null, fly: null, climb: null, burrow: null },
    attacks: []
  };
}

export function normalizeStatBlock(raw) {
  const base = getDefaultStatBlock();
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    image_url: source.image_url || '',
    proficiency_bonus: Number(source.proficiency_bonus) || base.proficiency_bonus,
    abilities: { ...base.abilities, ...(source.abilities || {}) },
    saving_throws: { ...base.saving_throws, ...(source.saving_throws || {}) },
    armor_class: source.armor_class ?? base.armor_class,
    initiative: source.initiative ?? base.initiative,
    darkvision_range_m: source.darkvision_range_m ?? base.darkvision_range_m,
    hp: { ...base.hp, ...(source.hp || {}) },
    speeds: { ...base.speeds, ...(source.speeds || {}) },
    attacks: Array.isArray(source.attacks) ? source.attacks : []
  };
}

export function getSavingThrowModifier(statBlock, abilityKey) {
  const score = Number(statBlock.abilities?.[abilityKey]) || 10;
  const abilityModifier = getAbilityModifier(score) ?? 0;
  const proficiencyBonus = Number(statBlock.proficiency_bonus) || 0;
  return abilityModifier + (statBlock.saving_throws?.[abilityKey] ? proficiencyBonus : 0);
}
