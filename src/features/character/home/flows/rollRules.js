import { getEquipSlots, normalizeNumber } from '../utils.js';
import { conditionList } from '../constants.js';

const conditionLabels = Object.fromEntries(conditionList.map(({ key, label }) => [key, label]));

const attackRollEffects = {
  advantage: ['invisibile'],
  disadvantage: ['accecato', 'avvelenato', 'intralciato', 'prono', 'spaventato']
};

const savingThrowEffects = {
  disadvantage: { dex: ['intralciato'] },
  autoFail: {
    str: ['paralizzato', 'privo_di_sensi', 'stordito'],
    dex: ['paralizzato', 'privo_di_sensi', 'stordito']
  }
};

export const rollAdjustmentSourceOptions = [
  { value: '', label: 'Seleziona fonte' },
  { value: 'situational', label: 'Situazionale' },
  { value: 'effect', label: 'Effetto temporaneo' },
  { value: 'condition', label: 'Condizione' },
  { value: 'armor', label: 'Armatura' },
  { value: 'racial', label: 'Abilità razziale' },
  { value: 'class', label: 'Privilegio di classe' },
  { value: 'spell', label: 'Incantesimo' },
  { value: 'item', label: 'Oggetto magico/equipaggiamento' },
  { value: 'other', label: 'Altro' }
];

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

function isInitiativeSpecialSkill(skill) {
  const id = String(skill?.id ?? '').toLowerCase();
  const name = String(skill?.name ?? '').trim().toLowerCase();
  return id === 'initiative' || id === 'default_initiative' || name === 'iniziativa';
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
