import { VIEW } from './startingEquipment.constants.js';
import { supabase } from '../../../core/database/supabase.js';


export async function fetchStartingEquipmentRows(column, id, client = supabase) {
  const { data, error } = await client.from(VIEW).select('*').eq(column, id);
  if (error) throw error;
  return data || [];
}
