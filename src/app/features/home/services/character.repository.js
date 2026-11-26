import { supabase } from '../../../core/database/supabase.js';

export async function fetchCharacters(userId) {
  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCharacter(payload) {
  const { data, error } = await supabase
    .from('characters')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateCharacter(id, payload) {
  const { data, error } = await supabase
    .from('characters')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateResourcesReset(characterId, resetOn) {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('character_id', characterId);
  if (error) throw error;
  const resources = data ?? [];
  const updates = resources
    .map((resource) => {
      const maxUses = Number(resource.max_uses) || 0;
      const used = Number(resource.used) || 0;
      if (maxUses === 0 || used === 0) return null;
      if (resource.reset_on === 'none' || resource.reset_on === null) return null;
      if (resource.catalog_key) {
        const catalogRecovery = Math.max(0, Number(resetOn === 'short_rest' ? resource.recovery_short : resource.recovery_long) || 0);
        const catalogNextUsed = Math.max(used - catalogRecovery, 0);
        return catalogRecovery && catalogNextUsed !== used ? { id: resource.id, used: catalogNextUsed } : null;
      }
      const recoveryShort = resource.recovery_short === null || resource.recovery_short === ''
        ? NaN
        : Number(resource.recovery_short);
      const recoveryLong = resource.recovery_long === null || resource.recovery_long === ''
        ? NaN
        : Number(resource.recovery_long);
      const defaultShort = resource.reset_on === 'short_rest' ? maxUses : 0;
      const defaultLong = resource.reset_on === 'long_rest' ? maxUses : 0;
      const shortRecovery = Number.isNaN(recoveryShort) ? defaultShort : recoveryShort;
      const longRecovery = Number.isNaN(recoveryLong) ? defaultLong : recoveryLong;
      if (resetOn === 'short_rest' && resource.reset_on !== 'short_rest') return null;
      const useShortRecovery = resetOn === 'short_rest'
        || (resetOn === 'long_rest' && resource.reset_on === 'short_rest');
      const recovery = useShortRecovery ? shortRecovery : longRecovery;
      if (!recovery) return null;
      const nextUsed = Math.max(used - recovery, 0);
      if (nextUsed === used) return null;
      return { id: resource.id, used: nextUsed };
    })
    .filter(Boolean);
  if (!updates.length) return;
  const results = await Promise.all(
    updates.map((update) => supabase
      .from('resources')
      .update({ used: update.used })
      .eq('id', update.id)),
  );
  const updateError = results.find((result) => result.error)?.error;
  if (updateError) throw updateError;
}

export async function fetchResources(characterId) {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('character_id', characterId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createResource(payload) {
  const { data, error } = await supabase
    .from('resources')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateResource(id, payload) {
  const { data, error } = await supabase
    .from('resources')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteResource(id) {
  const { error } = await supabase
    .from('resources')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

const CHARACTER_CHILD_TABLES = ['character_spells', 'character_companions', 'resources', 'items', 'money_transactions', 'wallets', 'journal_session_files'];
const IGNORABLE_CODES = ['42P01', 'PGRST205', '42703', 'PGRST204'];

/**
 * Elimina il personaggio e tutti i dati collegati (risorse, inventario, portafoglio, incantesimi, forme, diario).
 * I dati figli vengono rimossi per primi in modo tollerante (tabelle assenti ignorate), poi il personaggio:
 * se l'ultima eliminazione fallisce l'errore viene propagato.
 */
export async function deleteCharacterCascade(characterId) {
  const entries = await supabase.from('journal_entries').select('id').eq('character_id', characterId);
  const entryIds = (entries.data || []).map((row) => row.id);
  if (entryIds.length) await supabase.from('journal_entry_tags').delete().in('entry_id', entryIds);
  const children = ['journal_entries', ...CHARACTER_CHILD_TABLES];
  for (const table of children) {
    const { error } = await supabase.from(table).delete().eq('character_id', characterId);
    if (error && !IGNORABLE_CODES.includes(error.code)) console.warn(`Eliminazione dati collegati (${table}) non riuscita`, error);
  }
  const { error } = await supabase.from('characters').delete().eq('id', characterId);
  if (error) throw error;
}
