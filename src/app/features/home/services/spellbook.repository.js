import { supabase } from '../../../core/database/supabase.js';

const SHARED_SPELLS_TABLE = 'shared_spells';
const CHARACTER_SPELLS_TABLE = 'character_spells';

export async function searchSharedSpells({
  query = '',
  rulesVersion = null,
  level = null,
  school = '',
  source = '',
  sources = [],
  casterClasses = [],
  concentration = '',
  ritual = '',
  page = 1,
  pageSize = 20
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 20));
  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;
  let request = supabase
    .from(SHARED_SPELLS_TABLE)
    .select('*', { count: 'exact' })
    .order('name', { ascending: true })
    .range(from, to);

  if (rulesVersion) {
    request = request.eq('rules_version', rulesVersion);
  }

  if (query?.trim()) {
    request = request.ilike('name', `%${query.trim()}%`);
  }
  if (level !== null && level !== '') {
    request = request.eq('level', Number(level));
  }
  if (school?.trim()) {
    request = request.ilike('school', `%${school.trim()}%`);
  }
  const normalizedSources = Array.isArray(sources)
    ? [...new Set(sources.map((entry) => String(entry).trim()).filter(Boolean))]
    : [];
  if (normalizedSources.length) {
    request = request.in('source', normalizedSources);
  } else if (source?.trim()) {
    request = request.eq('source', source.trim());
  }
  if (concentration !== null && concentration !== '') {
    request = request.eq('concentration', concentration === true || concentration === 'true');
  }
  if (ritual !== null && ritual !== '') {
    request = request.eq('ritual', ritual === true || ritual === 'true');
  }
  const normalizedClasses = Array.isArray(casterClasses)
    ? casterClasses.map((entry) => String(entry).trim().toLowerCase()).filter(Boolean)
    : [];
  if (normalizedClasses.length) {
    request = request.overlaps('caster_classes', normalizedClasses);
  }

  const { data, error, count } = await request;
  if (error) throw error;
  return {
    items: data ?? [],
    total: count ?? 0,
    page: safePage,
    pageSize: safePageSize
  };
}

export async function fetchSharedSpellSources({ rulesVersion = null } = {}) {
  let request = supabase
    .from(SHARED_SPELLS_TABLE)
    .select('source')
    .not('source', 'is', null)
    .order('source', { ascending: true })
    .range(0, 999);
  if (rulesVersion) request = request.eq('rules_version', rulesVersion);
  const { data, error } = await request;
  if (error) throw error;
  return [...new Set((data || []).map((row) => String(row.source || '').trim()).filter(Boolean))];
}

export async function createSharedSpell(payload) {
  const { data, error } = await supabase
    .from(SHARED_SPELLS_TABLE)
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function createSharedSpells(payloads = []) {
  if (!Array.isArray(payloads) || !payloads.length) return [];
  const { data, error } = await supabase
    .from(SHARED_SPELLS_TABLE)
    .insert(payloads)
    .select('*');
  if (error) throw error;
  return data ?? [];
}

export async function updateSharedSpell(id, payload) {
  const { data, error } = await supabase
    .from(SHARED_SPELLS_TABLE)
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function fetchCharacterSpells(characterId) {
  const { data, error } = await supabase
    .from(CHARACTER_SPELLS_TABLE)
    .select('*, shared_spell:shared_spells(*)')
    .eq('character_id', characterId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function assignSharedSpellToCharacter(payload) {
  if (payload?.character_id && payload?.shared_spell_id) {
    const { data: existing, error: lookupError } = await supabase
      .from(CHARACTER_SPELLS_TABLE)
      .select('*')
      .eq('character_id', payload.character_id)
      .eq('shared_spell_id', payload.shared_spell_id)
      .limit(1)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) return existing;
  }
  const { data, error } = await supabase
    .from(CHARACTER_SPELLS_TABLE)
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateCharacterSpellAssignment(characterId, sharedSpellId, payload) {
  const { data, error } = await supabase
    .from(CHARACTER_SPELLS_TABLE)
    .update(payload)
    .eq('character_id', characterId)
    .eq('shared_spell_id', sharedSpellId)
    .select('*');
  if (error) throw error;
  return data ?? [];
}

export async function removeCharacterSpell(id) {
  const { error } = await supabase
    .from(CHARACTER_SPELLS_TABLE)
    .delete()
    .eq('id', id);
  if (error) throw error;
}

export async function removeSharedSpellAndAssignments(sharedSpellId) {
  const { error: linksError } = await supabase
    .from(CHARACTER_SPELLS_TABLE)
    .delete()
    .eq('shared_spell_id', sharedSpellId);
  if (linksError) throw linksError;

  const { error } = await supabase
    .from(SHARED_SPELLS_TABLE)
    .delete()
    .eq('id', sharedSpellId);
  if (error) throw error;
}
