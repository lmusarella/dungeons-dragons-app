import { derivedSlotProgression } from '../dndCatalog/dndCatalog.model.js';
import { mapSharedSpellForPreparation } from '../home/shortcuts/spells/preparation.js';
import { SPELLCASTER_CLASS_OPTIONS } from '../home/shortcuts/spells/spells.constants.js';
import { abilityModifier } from '../../shared/utils/resourceFormula.js';

const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const ENGLISH_CLASSES = { wizard: 'mago', sorcerer: 'stregone', cleric: 'chierico', druid: 'druido', bard: 'bardo', paladin: 'paladino', ranger: 'ranger', artificer: 'artefice', warlock: 'warlock' };

const ABILITY_ALIASES = { int: 'int', intelligenza: 'int', intelligence: 'int', wis: 'wis', sag: 'wis', saggezza: 'wis', wisdom: 'wis', cha: 'cha', car: 'cha', carisma: 'cha', charisma: 'cha', str: 'str', for: 'str', forza: 'str', dex: 'dex', des: 'dex', destrezza: 'dex', con: 'con', cos: 'con', costituzione: 'con' };

export function casterClassKey(classRecord) {
  const names = [classRecord?.name_it, classRecord?.name].map(normalize);
  return names.map((name) => (SPELLCASTER_CLASS_OPTIONS.includes(name) ? name : ENGLISH_CLASSES[name])).find(Boolean) || null;
}

const progressionAt = (progression, level) => {
  if (Array.isArray(progression)) return progression[level - 1];
  if (progression && typeof progression === 'object') return progression[level] ?? progression[String(level)];
  return undefined;
};

const progressionHasSlots = (progression) => {
  if (Array.isArray(progression)) return progression.some((row) => progressionHasSlots(row));
  if (progression && typeof progression === 'object') return Object.values(progression).some((row) => progressionHasSlots(row));
  return Number(progression) > 0;
};

function resolveCount(value, { level, modifier }) {
  if (value === undefined || value === null || value === '') return null;
  if (Number.isFinite(Number(value))) return Number(value);
  const expression = String(value).replace(/<\$level\$>/gi, level).replace(/<\$\w+_mod\$>/gi, modifier).replace(/\blevel\b/gi, level).replace(/\bmod(ifier)?\b/gi, modifier);
  if (!/^[\d\s+\-*()]+$/.test(expression)) return null;
  try { return Math.max(0, Math.floor(Function(`"use strict"; return (${expression});`)())); } catch { return null; }
}

/** Spellcasting facts of a class at a given level (slots, cantrips and how many spells are chosen at creation). */
export function getSpellcastingProfile(classRecord, level, scores = {}) {
  const spellcasting = classRecord?.spellcasting_data || classRecord?.class_data?.spellcasting || {};
  const ability = ABILITY_ALIASES[normalize(spellcasting.spellcasting_ability || spellcasting.spellcastingAbility || spellcasting.ability)] || null;
  const modifier = ability ? abilityModifier(Number(scores[ability]) || 10) : 0;
  const explicitSlotRows = spellcasting.spell_slots || spellcasting.spellSlots || spellcasting.slots || null;
  const derivedSlots = derivedSlotProgression(spellcasting);
  const slotRows = progressionHasSlots(explicitSlotRows) ? explicitSlotRows : (derivedSlots || explicitSlotRows);
  const rawSlots = progressionAt(slotRows, level);
  const slots = {};
  for (let slot = 1; slot <= 9; slot += 1) {
    const amount = Array.isArray(rawSlots) ? rawSlots[slot - 1] : rawSlots?.[slot] ?? rawSlots?.[String(slot)];
    if (Number(amount) > 0) slots[slot] = Number(amount);
  }
  const context = { level, modifier };
  const cantrips = resolveCount(progressionAt(spellcasting.cantrip_progression || spellcasting.cantripProgression, level), context) || 0;
  const prepared = resolveCount(progressionAt(spellcasting.prepared_spells_progression || spellcasting.preparedSpellsProgression, level), context);
  const known = resolveCount(progressionAt(spellcasting.spells_known_progression || spellcasting.spellsKnownProgression, level), context);
  const maxLevel = Math.max(0, ...Object.keys(slots).map(Number));
  const canPrepare = prepared !== null;
  return {
    isCaster: Boolean(ability || maxLevel || cantrips || prepared || known),
    ability, slots, maxLevel, cantrips, canPrepare,
    knownLimit: known,
    preparedLimit: prepared,
    pickCount: canPrepare ? prepared : (known ?? 0),
    casterKey: casterClassKey(classRecord)
  };
}

export const isSpellGroup = (group) => (group?.options || []).some((option) => option.shared_spell_id);

export function spellEntry(row, prepState) {
  const entry = { ...mapSharedSpellForPreparation(row), id: globalThis.crypto?.randomUUID?.() || `spell-${row.id}-${Math.random().toString(36).slice(2, 8)}`, prep_state: prepState };
  delete entry.catalog_only;
  return entry;
}

/** Spells the character gets from automatic grants (class, archetype, species, feats...), up to the level. */
export function grantedSpells(progression, level) {
  return (progression?.automaticGrants || []).filter((grant) => grant.target_type === 'spell' && grant.entity && (Number(grant.unlock_level) || 1) <= level);
}

export function spellsComplete({ profile, picks, groups, choices, level, choiceCount }) {
  if (!profile?.isCaster) return groups.every((group) => (choices[group.id] || []).length >= choiceCount(group, level));
  const enough = (picked, wanted, available) => picked.length >= Math.min(wanted, available);
  return groups.every((group) => (choices[group.id] || []).length >= choiceCount(group, level))
    && enough(picks.cantrips, profile.cantrips, picks.available.cantrips)
    && enough(picks.prepared, profile.pickCount, picks.available.prepared);
}
