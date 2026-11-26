import { DEFAULT_PAGE_SIZE, DEFAULT_MAX_PAGES } from '../itemAliases.constants.js';
import { supabase } from '../../../core/database/supabase.js';


export function createItemAliasesRepository(client = supabase, {
  pageSize = DEFAULT_PAGE_SIZE,
  maxPages = DEFAULT_MAX_PAGES
} = {}) {
  const fetchAllRows = async (table) => {
    const rows = [];
    for (let page = 0; page < maxPages; page += 1) {
      const from = page * pageSize;
      const { data, error } = await client.from(table).select('*').range(from, from + pageSize - 1);
      if (error) throw error;
      rows.push(...(data || []));
      if ((data || []).length < pageSize) break;
    }
    return rows;
  };

  const callRpc = async (name, args) => {
    const { data, error } = await client.rpc(name, args);
    if (error) throw error;
    return data;
  };

  return {
    fetchStartingEquipmentRows: () => fetchAllRows('shared_starting_equipment_catalog'),
    fetchBundleRows: () => fetchAllRows('shared_item_bundle_catalog'),
    fetchAliases: () => fetchAllRows('shared_item_aliases'),
    saveAlias: ({ system, sourceKey, itemId }) => callRpc('admin_save_item_alias', {
      p_source_system: system, p_source_key: sourceKey, p_shared_item_id: itemId
    }),
    deleteAlias: ({ system, sourceKey }) => callRpc('admin_delete_item_alias', {
      p_source_system: system, p_source_key: sourceKey
    }),
    setEntryItem: ({ entryId, itemId }) => callRpc('admin_set_entry_item', {
      p_entry_id: entryId, p_shared_item_id: itemId
    }),
    clearEntryItem: ({ entryId }) => callRpc('admin_clear_entry_item', { p_entry_id: entryId })
  };
}

export const itemAliasesRepository = createItemAliasesRepository();
