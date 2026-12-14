import { attackRollEffects, conditionLabels, savingThrowEffects, rollAdjustmentSourceOptions } from '../home.constants.js';
import { getEquipSlots, isInitiativeSpecialSkill, normalizeNumber } from '../../../shared/utils/character.js';
import { savingThrowList, skillList } from '../../../shared/constants/character.js';

export { rollAdjustmentSourceOptions };

export function getConditionState(character) {
  const data = character?.data || {};
  if (Array.isArray(data.conditions)) return data.conditions;
  return data.condition ? [data.condition] : [];
}

function formatConditionList(keys) {
  return keys.map((key) => conditionLabels[key] || key).filter(Boolean);
}

function hasEquippedArmor(items, predicate) {
  return items.some((item) => item.category === 'armor'
    && item.equipable
    && getEquipSlots(item).length
    && predicate(item));
}

export function getAttackRollAdjustmentEntries(character, items = []) {
  const data = character?.data || {};
  const weaponEntries = items
    .filter((item) => item.category === 'weapon' && item.equipable && getEquipSlots(item).length)
    .map((weapon) => ({ key: `weapon:${weapon.id ?? weapon.name}`, label: weapon.name || 'Arma' }));
  const spellEntries = (Array.isArray(data.spells) ? data.spells : [])
    .filter((spell) => (spell.kind === 'cantrip' || Number(spell.level) === 0) && spell.attack_roll && spell.damage_die)
    .map((spell) => ({ key: `spell:${spell.id}`, label: spell.name || 'Incantesimo' }));
  const genericSpellEntry = data.spellcasting?.ability && normalizeNumber(data.proficiency_bonus) !== null
    ? [{ key: 'spell-attack', label: 'Incantesimi' }]
    : [];
  return [...weaponEntries, ...spellEntries, ...genericSpellEntry];
}

export function getAutomaticAttackRollEffects(character) {
  const conditions = getConditionState(character);
  const advantage = attackRollEffects.advantage.filter((key) => conditions.includes(key));
  const disadvantage = attackRollEffects.disadvantage.filter((key) => conditions.includes(key));
  const effects = [];
  if (advantage.length) {
    effects.push({ mode: 'advantage', source: 'condition', reason: `Vantaggio: condizioni ${formatConditionList(advantage).join(', ')}.` });
  }
  if (disadvantage.length) {
    effects.push({ mode: 'disadvantage', source: 'condition', reason: `Svantaggio: condizioni ${formatConditionList(disadvantage).join(', ')}.` });
  }
  return effects;
}

export function getAutomaticSkillRollEffects(character, items, skill) {
  const poisoned = getConditionState(character).includes('avvelenato');
  const stealthDisadvantage = hasEquippedArmor(items, (item) => item.stealth_disadvantage ?? item.armor_type === 'heavy');
  const effects = [];
  if (poisoned) {
    effects.push({ mode: 'disadvantage', source: 'condition', reason: 'Svantaggio: condizioni Avvelenato.' });
  }
  if (skill.key === 'stealth' && stealthDisadvantage) {
    effects.push({ mode: 'disadvantage', source: 'armor', reason: 'Svantaggio automatico: l’armatura equipaggiata penalizza le prove di Furtività.' });
  }
  return effects;
}

export function getAutomaticSpecialSkillRollEffects(character, items, abilityKey, skill = null) {
  const poisoned = getConditionState(character).includes('avvelenato');
  const heavyArmor = hasEquippedArmor(items, (item) => item.armor_type === 'heavy');
  const effects = [];
  if (poisoned) {
    effects.push({ mode: 'disadvantage', source: 'condition', reason: 'Svantaggio: condizioni Avvelenato.' });
  }
  if (abilityKey === 'dex' && heavyArmor && !isInitiativeSpecialSkill(skill)) {
    effects.push({ mode: 'disadvantage', source: 'armor', reason: 'Svantaggio automatico: armatura pesante su tiri speciali basati su DES.' });
  }
  return effects;
}

export function getSavingThrowEffects(conditionState, saveKey) {
  const autoFailConditions = (savingThrowEffects.autoFail[saveKey] || []).filter((key) => conditionState.includes(key));
  if (autoFailConditions.length) {
    return { disabled: true, disabledReason: `Condizioni: ${formatConditionList(autoFailConditions).join(', ')}` };
  }
  const disadvantageConditions = (savingThrowEffects.disadvantage[saveKey] || []).filter((key) => conditionState.includes(key));
  if (disadvantageConditions.length) {
    return {
      rollMode: 'disadvantage',
      rollModeReason: `Svantaggio: condizioni ${formatConditionList(disadvantageConditions).join(', ')}.`
    };
  }
  return {};
}

export function getAutomaticSavingThrowRollEffects(character, save) {
  const effects = getSavingThrowEffects(getConditionState(character), save.key);
  return effects.rollMode
    ? [{ mode: effects.rollMode, source: 'condition', reason: effects.rollModeReason }]
    : [];
}

export function getAutomaticRollEffects(character, items, scope, entry) {
  if (scope === 'attack_rolls') return getAutomaticAttackRollEffects(character);
  if (scope === 'skills') return getAutomaticSkillRollEffects(character, items, entry);
  if (scope === 'saving_throws') return getAutomaticSavingThrowRollEffects(character, entry);
  return [];
}

export function getManualRollAdjustment(character, scope, key, label) {
  const entry = character?.data?.roll_adjustments?.[scope]?.[key];
  if (!entry || !['advantage', 'disadvantage'].includes(entry.mode)) return null;
  const modeLabel = entry.mode === 'advantage' ? 'Vantaggio' : 'Svantaggio';
  const source = entry.source?.toString().trim();
  const sourceLabel = rollAdjustmentSourceOptions.find((option) => option.value === source)?.label || source || 'Situazionale';
  return { mode: entry.mode, reason: `${modeLabel}: ${label} (${sourceLabel}).` };
}

export function getSituationalSavingThrowAdjustments(character, saveKey) {
  const entries = character?.data?.roll_adjustments?.saving_throw_situations?.[saveKey];
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => entry && ['advantage', 'disadvantage'].includes(entry.mode) && String(entry.label || '').trim())
    .map((entry, index) => ({
      id: entry.id || `${saveKey}-${index}`,
      label: String(entry.label).trim(),
      mode: entry.mode,
      source: String(entry.source || 'situational').trim() || 'situational'
    }));
}

export function resolveRollModeEffects(effects) {
  const validEffects = effects.filter(Boolean);
  const advantage = validEffects.filter((effect) => effect.mode === 'advantage').map((effect) => effect.reason).filter(Boolean);
  const disadvantage = validEffects.filter((effect) => effect.mode === 'disadvantage').map((effect) => effect.reason).filter(Boolean);
  if (advantage.length && disadvantage.length) {
    return {
      rollMode: null,
      rollModeReason: `Vantaggio e svantaggio si annullano. ${[...advantage, ...disadvantage].join(' ')}`
    };
  }
  if (advantage.length) return { rollMode: 'advantage', rollModeReason: advantage.join(' ') };
  if (disadvantage.length) return { rollMode: 'disadvantage', rollModeReason: disadvantage.join(' ') };
  return { rollMode: null, rollModeReason: null };
}

export function getRollAdjustmentGroups(character, items) {
  return [
    { title: 'Tiri per colpire', scope: 'attack_rolls', entries: getAttackRollAdjustmentEntries(character, items) },
    { title: 'Tiri salvezza', scope: 'saving_throws', entries: savingThrowList },
    { title: 'Abilità', scope: 'skills', entries: skillList }
  ];
}

export function getAutomaticRollAdjustment(character, items, scope, entry) {
  const effects = getAutomaticRollEffects(character, items, scope, entry);
  return {
    effects,
    mode: resolveRollModeEffects(effects).rollMode || '',
    source: effects.length === 1 ? (effects[0].source || '') : ''
  };
}

export function parseRollAdjustmentsForm(formData, character, items = []) {
  const next = { attack_rolls: {}, saving_throws: {}, skills: {}, saving_throw_situations: {} };
  getRollAdjustmentGroups(character, items).forEach(({ scope, entries }) => {
    entries.forEach((entry) => {
      const mode = formData.get(`roll_${scope}_${entry.key}_mode`)?.toString() || '';
      const source = formData.get(`roll_${scope}_${entry.key}_source`)?.toString().trim() || '';
      const automatic = getAutomaticRollAdjustment(character, items, scope, entry);
      const matchesAutomatic = mode === automatic.mode && source === automatic.source;
      if ((mode === 'advantage' || mode === 'disadvantage') && !matchesAutomatic) {
        next[scope][entry.key] = { mode, source };
      }
    });
  });
  savingThrowList.forEach((save) => {
    const labels = formData.getAll(`save_situation_${save.key}_label`);
    const modes = formData.getAll(`save_situation_${save.key}_mode`);
    const sources = formData.getAll(`save_situation_${save.key}_source`);
    const situations = labels.map((label, index) => ({
      id: `${save.key}-${index}-${Date.now()}`,
      label: String(label || '').trim(),
      mode: String(modes[index] || ''),
      source: String(sources[index] || 'situational').trim() || 'situational'
    })).filter((entry) => entry.label && ['advantage', 'disadvantage'].includes(entry.mode));
    if (situations.length) next.saving_throw_situations[save.key] = situations;
  });
  if (!Object.keys(next.saving_throw_situations).length) delete next.saving_throw_situations;
  return next;
}
