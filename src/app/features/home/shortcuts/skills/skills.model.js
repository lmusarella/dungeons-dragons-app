import { abilityShortLabel, savingThrowList, skillList } from '../../../../shared/constants/character.js';
import {
  calculateSkillModifier,
  formatSigned,
  getAbilityModifier,
  isInitiativeSpecialSkill,
  normalizeNumber
} from '../../../../shared/utils/character.js';
import {
  getAutomaticSkillRollEffects,
  getAutomaticSpecialSkillRollEffects,
  getManualRollAdjustment,
  resolveRollModeEffects
} from '../../displayCharacter/rollAdjustments.controller.js';

export function buildSkillRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const skillStates = data.skills || {};
  const skillMasteryStates = data.skill_mastery || {};
  const generalBonus = Number(data.skill_check_bonus) || 0;
  const rollBonuses = data.skill_roll_bonuses || {};
  return skillList.map((skill) => {
    const proficient = Boolean(skillStates[skill.key]);
    const mastery = Boolean(skillMasteryStates[skill.key]);
    const baseTotal = calculateSkillModifier(abilities[skill.ability], proficiencyBonus, proficient ? (mastery ? 2 : 1) : 0);
    const total = baseTotal === null ? null : baseTotal + generalBonus + (Number(rollBonuses[skill.key]) || 0);
    const rollEffects = getAutomaticSkillRollEffects(character, items, skill);
    rollEffects.push(getManualRollAdjustment(character, 'skills', skill.key, skill.label));
    const rollMode = resolveRollModeEffects(rollEffects);
    return {
      value: skill.key,
      label: `${skill.label} (${formatSigned(total)})`,
      shortLabel: skill.label,
      modifier: total ?? 0,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}

export function buildAbilityRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const generalBonus = Number(data.skill_check_bonus) || 0;
  return savingThrowList.map((ability) => {
    const modifier = getAbilityModifier(abilities[ability.key]) ?? 0;
    const total = modifier + generalBonus;
    const effects = getAutomaticSpecialSkillRollEffects(character, items, ability.key, {
      id: `ability_${ability.key}`,
      name: ability.label,
      ability: ability.key
    });
    const rollMode = resolveRollModeEffects(effects);
    return {
      value: ability.key,
      label: `${ability.label} (${formatSigned(total)})`,
      shortLabel: ability.label,
      modifier: total,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}

export function buildSpecialSkillRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const generalBonus = Number(data.skill_check_bonus) || 0;
  const configuredSpecialSkills = Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [];
  const hasInitiative = configuredSpecialSkills.some(isInitiativeSpecialSkill);
  const specialSkills = hasInitiative
    ? configuredSpecialSkills
    : [{ id: 'default_initiative', name: 'Iniziativa', ability: 'dex', proficient: false, mastery: false, bonus: 0 }, ...configuredSpecialSkills];

  return specialSkills.map((skill, index) => {
    const abilityKey = abilityShortLabel[skill.ability] ? skill.ability : 'str';
    const proficient = Boolean(skill.proficient);
    const mastery = Boolean(skill.mastery) && proficient;
    const baseTotal = calculateSkillModifier(abilities[abilityKey], proficiencyBonus, proficient ? (mastery ? 2 : 1) : 0);
    const total = (baseTotal ?? 0) + (Number(skill.bonus) || 0) + generalBonus;
    const name = skill.name?.trim() || `Tiro speciale ${index + 1}`;
    const rollMode = resolveRollModeEffects(getAutomaticSpecialSkillRollEffects(character, items, abilityKey, skill));
    return {
      value: String(skill.id ?? index),
      label: `${name} (${formatSigned(total)})`,
      shortLabel: name,
      modifier: total,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}
