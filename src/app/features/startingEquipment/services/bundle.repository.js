import { BUNDLE_CATALOG_VIEW } from '../startingEquipment.constants.js';
import { supabase } from '../../../core/database/supabase.js';
import { firstPresent } from '../../../shared/utils/objects.js';

const cache = new Map();

/** Una riga della vista: un oggetto contenuto in una dotazione, collegato (o no) a shared_items tramite UUID. */
export function normalizeBundleRow(row) {
  const itemId = firstPresent(row, 'shared_item_id', 'resolved_item_id', 'content_item_id', 'item_id');
  const matchStatus = String(firstPresent(row, 'match_status') || '').toLowerCase();
  const sourceRef = String(firstPresent(row, 'source_key', 'alias_key', 'content_source_id', 'source_ref', 'source_id', 'original_name') || '');
  // `source_id` nella vista può identificare la dotazione padre. L'identità del
  // riferimento deve invece essere la stessa chiave usata dal JOIN degli alias.
  const sourceId = String(firstPresent(row, 'source_key', 'alias_key', 'content_source_id', 'source_ref', 'source_id', 'original_name') || '').trim().toLowerCase();
  return {
    bundleId: String(firstPresent(row, 'bundle_id', 'bundle_item_id')),
    index: Number(firstPresent(row, 'entry_index', 'content_index', 'position', 'sort_order')) || 0,
    quantity: Math.max(1, Number(firstPresent(row, 'quantity', 'qty')) || 1),
    itemId: itemId ? String(itemId) : null,
    name: String(firstPresent(row, 'item_name_it', 'content_name_it', 'name_it', 'item_name') || ''),
    category: firstPresent(row, 'item_category') || null,
    matchStatus,
    sourceId,
    sourceRef,
    linked: matchStatus === 'matched' || (Boolean(itemId) && matchStatus !== 'missing')
  };
}

/**
 * Contenuti delle dotazioni, per `bundle_id`. Restituisce una Map bundleId -> voci ordinate
 * (comprese quelle non collegate, che non vanno perse). Nessun filtro su rules_version.
 * @returns {Promise<Map<string, ReturnType<typeof normalizeBundleRow>[]>>}
 */
export async function fetchBundleContents(bundleIds = [], client = supabase) {
  const ids = [...new Set(bundleIds.filter(Boolean).map(String))];
  const pending = ids.filter((id) => !cache.has(id));
  for (let index = 0; index < pending.length; index += 80) {
    const chunk = pending.slice(index, index + 80);
    const { data, error } = await client.from(BUNDLE_CATALOG_VIEW).select('*').in('bundle_id', chunk);
    if (error) throw error;
    const grouped = new Map(chunk.map((id) => [id, []]));
    (data || []).map(normalizeBundleRow).forEach((entry) => grouped.get(entry.bundleId)?.push(entry));
    grouped.forEach((entries, id) => cache.set(id, entries.sort((a, b) => a.index - b.index)));
  }
  return new Map(ids.map((id) => [id, cache.get(id) || []]));
}

export const clearBundleCache = () => cache.clear();
