import { supabase } from '../../../../../core/database/supabase.js';

export async function fetchItems(characterId, client = supabase) {
  const { data, error } = await client
    .from('items')
    .select('*')
    .eq('character_id', characterId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createItem(payload, client = supabase) {
  const { data, error } = await client
    .from('items')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Inserimento multiplo. PostgREST usa l'unione delle colonne di tutte le righe e imposta NULL dove una riga non
 * ha la chiave (ignorando i default del database): per questo le righe con insiemi di colonne diversi
 * vengono inserite in richieste separate, mantenendo l'ordine originale nel risultato.
 */
export async function createItems(payloads = [], client = supabase) {
  if (!Array.isArray(payloads) || !payloads.length) return [];
  const groups = new Map();
  payloads.forEach((payload, index) => {
    const signature = Object.keys(payload).sort().join('|');
    if (!groups.has(signature)) groups.set(signature, []);
    groups.get(signature).push({ payload, index });
  });
  const results = [];
  for (const entries of groups.values()) {
    const { data, error } = await client
      .from('items')
      .insert(entries.map((entry) => entry.payload))
      .select('*');
    if (error) throw error;
    (data ?? []).forEach((row, position) => results.push({ row, index: entries[position]?.index ?? Number.MAX_SAFE_INTEGER }));
  }
  return results.sort((a, b) => a.index - b.index).map((entry) => entry.row);
}

export async function updateItem(id, payload, client = supabase) {
  const { data, error } = await client
    .from('items')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteItem(id, client = supabase) {
  const { error } = await client
    .from('items')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

