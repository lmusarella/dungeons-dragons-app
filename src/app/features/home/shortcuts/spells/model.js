import { createToast, openFormModal } from '../../../../shared/ui/components.js';
import { normalizeSpellPreparationState } from './preparation.js';
import {
  formatSigned,
  getAbilityModifier,
  getCastableSpellSlotLevels,
  normalizeNumber
} from '../../../../shared/utils/character.js';
import {
  getAutomaticAttackRollEffects,
  getManualRollAdjustment,
  resolveRollModeEffects
} from '../../displayCharacter/rollAdjustments.controller.js';

function baseSpell(source, level) {
  return {
    name: source.name,
    level,
    kind: source.kind || (Number(level) === 0 ? 'cantrip' : 'spell'),
    cast_time: source.cast_time || null,
    duration: source.duration || null,
    range: source.range || null,
    components: source.components || null,
    material: source.material || null,
    concentration: Boolean(source.concentration),
    attack_roll: Boolean(source.attack_roll),
    saving_throw_ability: source.saving_throw_ability || null,
    attack_range_type: source.attack_range_type || null,
    is_ritual: Boolean(source.ritual ?? source.is_ritual),
    damage_die: source.damage_die || null,
    damage_modifier: source.damage_modifier ?? null,
    damage_type: source.damage_type || null,
    upcast_damage_die: source.upcast_damage_die || null,
    upcast_damage_modifier: source.upcast_damage_modifier ?? null,
    upcast_start_level: source.upcast_start_level ?? null,
    upcast_description: source.upcast_description || null,
    description: source.description || null,
    source: source.source || null,
    source_url: source.source_url || null,
    source_key: source.source_key || null,
    school: source.school || null,
    caster_classes: source.caster_classes || [],
    rules_version: source.rules_version || null
  };
}

export function mapSharedSpellToCharacterSpell(sharedSpell, { prepState = 'prepared' } = {}) {
  if (!sharedSpell) return null;
  return {
    id: `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    shared_spell_id: sharedSpell.id,
    ...baseSpell(sharedSpell, sharedSpell.level),
    prep_state: normalizeSpellPreparationState(prepState)
  };
}

export function mapCharacterSpellRowToSpell(row) {
  const source = row?.shared_spell_id ? row.shared_spell : row?.custom_spell;
  if (!source?.name) return null;
  const level = Number(source.level) || 0;
  return {
    id: row.id || `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    shared_spell_id: row.shared_spell_id || null,
    ...baseSpell(source, level),
    prep_state: normalizeSpellPreparationState(row.prep_state)
  };
}

export async function chooseSpellSlotLevel(character, spell) {
  const baseLevel = Math.max(1, Number(spell?.level) || 1);
  const options = getCastableSpellSlotLevels(character?.data?.spellcasting?.slots, baseLevel);
  if (!options.length) {
    createToast('Slot incantesimo esauriti', 'error');
    return null;
  }
  const hasHigherLevelOption = options.some((option) => option.level > baseLevel);
  if (options.length === 1 && !hasHigherLevelOption) return options[0].level;
  const field = document.createElement('label');
  field.className = 'field';
  field.innerHTML = '<span>Seleziona slot da consumare</span>';
  const select = document.createElement('select');
  select.name = 'cast_slot_level';
  select.className = 'input';
  options.forEach((option) => select.add(new Option(`${option.level}° livello (${option.available} slot)`, String(option.level))));
  field.append(select);
  const content = document.createElement('div');
  content.className = 'modal-form-grid';
  content.append(field);
  const formData = await openFormModal({
    title: spell?.name ? `Lancia ${spell.name}` : 'Scegli slot incantesimo',
    submitLabel: 'Conferma', cancelLabel: 'Annulla', content, cardClass: 'modal-card--form'
  });
  return formData ? Math.max(baseLevel, Number(formData.get('cast_slot_level')) || baseLevel) : null;
}

export function buildSpellAttackRollOptions(character) {
  const data = character.data || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const spellAbilityKey = data.spellcasting?.ability;
  const spellAbilityMod = getAbilityModifier(spellAbilityKey ? data.abilities?.[spellAbilityKey] : null);
  if (!spellAbilityKey || spellAbilityMod === null || proficiencyBonus === null) return [];

  const attackBonus = spellAbilityMod + proficiencyBonus;
  const value = 'spell-attack';
  const rollMode = resolveRollModeEffects([
    ...getAutomaticAttackRollEffects(character),
    getManualRollAdjustment(character, 'attack_rolls', value, 'Incantesimi')
  ]);
  return [{
    value,
    label: `Incantesimi (${formatSigned(attackBonus)})`,
    shortLabel: 'Incantesimi',
    modifier: attackBonus,
    rollMode: rollMode.rollMode,
    rollModeReason: rollMode.rollModeReason
  }];
}
