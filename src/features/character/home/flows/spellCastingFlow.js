import { createToast, openFormModal } from '../../../../ui/components.js';
import { normalizeSpellPreparationState } from '../../spellPreparation.js';
import { getCastableSpellSlotLevels } from '../utils.js';

export function mapSharedSpellToCharacterSpell(sharedSpell, { prepState = 'prepared' } = {}) {
  if (!sharedSpell) return null;
  return {
    id: `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    shared_spell_id: sharedSpell.id,
    name: sharedSpell.name,
    level: sharedSpell.level,
    kind: Number(sharedSpell.level) === 0 ? 'cantrip' : 'spell',
    cast_time: sharedSpell.cast_time,
    duration: sharedSpell.duration,
    range: sharedSpell.range,
    components: sharedSpell.components,
    material: sharedSpell.material || null,
    concentration: Boolean(sharedSpell.concentration),
    attack_roll: Boolean(sharedSpell.attack_roll),
    saving_throw_ability: sharedSpell.saving_throw_ability || null,
    attack_range_type: sharedSpell.attack_range_type || null,
    is_ritual: Boolean(sharedSpell.ritual),
    damage_die: sharedSpell.damage_die,
    damage_modifier: sharedSpell.damage_modifier,
    damage_type: sharedSpell.damage_type || null,
    upcast_damage_die: sharedSpell.upcast_damage_die,
    upcast_damage_modifier: sharedSpell.upcast_damage_modifier,
    upcast_start_level: sharedSpell.upcast_start_level,
    upcast_description: sharedSpell.upcast_description || null,
    description: sharedSpell.description,
    source: sharedSpell.source || null,
    source_url: sharedSpell.source_url || null,
    source_key: sharedSpell.source_key || null,
    school: sharedSpell.school || null,
    caster_classes: sharedSpell.caster_classes || [],
    rules_version: sharedSpell.rules_version,
    prep_state: normalizeSpellPreparationState(prepState)
  };
}

export function mapCharacterSpellRowToSpell(row) {
  const sharedSpell = row?.shared_spell || {};
  const customSpell = row?.custom_spell || {};
  const source = row?.shared_spell_id ? sharedSpell : customSpell;
  if (!source?.name) return null;
  const level = Number(source.level) || 0;
  const prepState = normalizeSpellPreparationState(row.prep_state);
  return {
    id: row.id || `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    shared_spell_id: row.shared_spell_id || null,
    name: source.name,
    level,
    kind: source.kind || (level === 0 ? 'cantrip' : 'spell'),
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
    rules_version: source.rules_version || null,
    prep_state: prepState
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
  options.forEach((option) => {
    const choice = document.createElement('option');
    choice.value = String(option.level);
    choice.textContent = `${option.level}° livello (${option.available} slot)`;
    select.appendChild(choice);
  });
  field.appendChild(select);
  const content = document.createElement('div');
  content.className = 'modal-form-grid';
  content.appendChild(field);
  const formData = await openFormModal({
    title: spell?.name ? `Lancia ${spell.name}` : 'Scegli slot incantesimo',
    submitLabel: 'Conferma',
    cancelLabel: 'Annulla',
    content,
    cardClass: 'modal-card--form'
  });
  if (!formData) return null;
  return Math.max(baseLevel, Number(formData.get('cast_slot_level')) || baseLevel);
}
