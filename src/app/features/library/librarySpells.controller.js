import { getState } from '../../core/state/state.js';
import { saveCharacterData } from '../home/displayCharacter/characterPersistence.controller.js';
import { normalizeSpellPreparationState } from '../home/shortcuts/spells/preparation.js';
import { normalizeSpellSource } from '../home/shortcuts/spells/spells.model.js';

export function activeLibraryCharacter() {
  const state = getState();
  return state.characters.find(character => String(character.id) === String(state.activeCharacterId)) || null;
}

export function buildLibrarySpellPayload(spell = {}) {
  return {
    name: spell.name, rules_version: spell.rules_version || '2024', level: Number(spell.level) || 0,
    school: spell.school || null, cast_time: spell.cast_time || null, duration: spell.duration || null,
    range: spell.range || null, components: spell.components || null, material: spell.material || null,
    caster_classes: Array.isArray(spell.caster_classes) ? spell.caster_classes : [],
    damage_die: spell.damage_die || null, damage_modifier: spell.damage_modifier ?? null,
    damage_type: spell.damage_type || null, upcast_damage_die: spell.upcast_damage_die || null,
    upcast_damage_modifier: spell.upcast_damage_modifier ?? null, upcast_start_level: spell.upcast_start_level ?? null,
    upcast_description: spell.upcast_description || null, concentration: Boolean(spell.concentration),
    attack_roll: Boolean(spell.attack_roll), saving_throw_ability: spell.saving_throw_ability || null,
    attack_range_type: spell.attack_range_type || null, ritual: Boolean(spell.is_ritual || spell.ritual),
    description: spell.description || null, source: normalizeSpellSource(spell.source) || null,
    source_url: spell.source_url || null, source_key: spell.source_key || null
  };
}

export function buildCharacterSpellFromShared(spell, existing = {}, fallbackPrepState = 'prepared') {
  return {
    ...existing,
    id: existing.id || `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    shared_spell_id: spell.id,
    ...buildLibrarySpellPayload(spell),
    kind: Number(spell.level) === 0 ? 'cantrip' : 'spell',
    is_ritual: Boolean(spell.ritual),
    prep_state: normalizeSpellPreparationState(existing.prep_state, fallbackPrepState)
  };
}

export async function syncUpdatedLibrarySpell(spellId, spell) {
  const character = activeLibraryCharacter();
  if (!character) return;
  const current = Array.isArray(character.data?.spells) ? character.data.spells : [];
  if (!current.some(entry => entry.shared_spell_id === spellId)) return;
  await saveCharacterData(character, {
    ...(character.data || {}),
    spells: current.map(entry => entry.shared_spell_id === spellId ? buildCharacterSpellFromShared(spell, entry) : entry)
  });
}

export async function syncDeletedLibrarySpell(spellId) {
  const character = activeLibraryCharacter();
  if (!character) return;
  const current = Array.isArray(character.data?.spells) ? character.data.spells : [];
  if (!current.some(entry => entry.shared_spell_id === spellId)) return;
  await saveCharacterData(character, {
    ...(character.data || {}),
    spells: current.filter(entry => entry.shared_spell_id !== spellId)
  });
}
