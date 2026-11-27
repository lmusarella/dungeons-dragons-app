import { COMPANIONS_TABLE } from '../familiars.constants.js';
import { supabase } from '../../../../../core/database/supabase.js';


export async function fetchCompanions(characterId, client = supabase) {
  const { data, error } = await client
    .from(COMPANIONS_TABLE)
    .select('*')
    .eq('character_id', characterId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCompanion(payload, client = supabase) {
  const { data, error } = await client
    .from(COMPANIONS_TABLE)
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateCompanion(id, payload, client = supabase) {
  const { data, error } = await client
    .from(COMPANIONS_TABLE)
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCompanion(id, client = supabase) {
  const { error } = await client
    .from(COMPANIONS_TABLE)
    .delete()
    .eq('id', id);
  if (error) throw error;
}
