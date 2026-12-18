import { abilityShortLabel, savingThrowList } from '../../../../shared/constants/character.js';
import {
  getAutomaticSavingThrowRollEffects,
  getConditionState,
  getManualRollAdjustment,
  getSavingThrowEffects,
  resolveRollModeEffects
} from '../../displayCharacter/rollAdjustments.controller.js';
import { calculateSkillModifier, formatSigned, normalizeNumber } from '../../../../shared/utils/character.js';

export function buildSavingThrowRollOptions(character) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const savingStates = data.saving_throws || {};
  const generalBonus = Number(data.saving_throw_bonus) || 0;
  const rollBonuses = data.saving_throw_roll_bonuses || {};
  const conditionState = getConditionState(character);
  return savingThrowList.map((save) => {
    const proficient = Boolean(savingStates[save.key]);
    const baseTotal = calculateSkillModifier(abilities[save.key], proficiencyBonus, proficient ? 1 : 0);
    const total = baseTotal === null ? null : baseTotal + generalBonus + (Number(rollBonuses[save.key]) || 0);
    const modifierValue = total ?? 0;
    const effects = getSavingThrowEffects(conditionState, save.key);
    const manualEffect = getManualRollAdjustment(character, 'saving_throws', save.key, save.label);
    const rollMode = effects.disabled
      ? { rollMode: null, rollModeReason: null }
      : resolveRollModeEffects([
        ...getAutomaticSavingThrowRollEffects(character, save),
        manualEffect
      ]);
    const autoFailLabel = effects.disabled ? ' · fallimento diretto' : '';
    return {
      value: save.key,
      label: `${save.label} (${formatSigned(total)})${autoFailLabel}`,
      shortLabel: abilityShortLabel[save.key] || save.label,
      modifier: modifierValue,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason,
      disabled: effects.disabled || false,
      disabledReason: effects.disabledReason || null
    };
  });
}

