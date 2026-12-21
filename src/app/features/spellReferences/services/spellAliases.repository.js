import { supabase } from '../../../core/database/supabase.js';
import { queryCatalogRows } from '../../../core/catalogCache/catalogBootEngine.js';

export function createSpellAliasesRepository(client = supabase, { pageSize = 1000, maxPages = 30 } = {}) {
  return {
    async fetchAll(table) {
      if (client === supabase) {
        const local = queryCatalogRows(table, { orderBy: 'id' });
        if (local) return local.rows;
      }
      const rows = [];
      for (let page = 0; page < maxPages; page += 1) {
        const from = page * pageSize;
        const { data, error } = await client.from(table).select('*')
          .order('id', { ascending: true }).range(from, from + pageSize - 1);
        if (error) throw error;
        rows.push(...(data || []));
        if ((data || []).length < pageSize) break;
      }
      return rows;
    },
    async callRpc(name, args) {
      const { data, error } = await client.rpc(name, args);
      if (error) throw error;
      return data;
    },
    async fetchSharedSpellsByIds(ids) {
      if (client === supabase) {
        const local = queryCatalogRows('shared_spells', { includes: { id: ids } });
        if (local) return local.rows;
      }
      const { data, error } = await client.from('shared_spells').select('*').in('id', ids);
      if (error) throw error;
      return data || [];
    }
  };
}

export const spellAliasesRepository = createSpellAliasesRepository();
