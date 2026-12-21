import { SHARED_ITEMS_TABLE } from '../library.constants.js';
import { supabase } from '../../../core/database/supabase.js';
import { queryCatalogRows, removeCatalogRows, upsertCatalogRows } from '../../../core/catalogCache/catalogBootEngine.js';


export function createItemLibraryRepository(client = supabase) {
  return {
    async search({ query = '', category = '', categories = [], rulesVersion = '', from = 0, to = 49 } = {}) {
      if (client === supabase) {
        const local = queryCatalogRows(SHARED_ITEMS_TABLE, {
          query, queryFields: ['name', 'name_it', 'description'],
          equals: { category: categories.length ? '' : category, rules_version: rulesVersion },
          includes: { category: categories }, orderBy: 'name', from, to
        });
        if (local) return { rows: local.rows, count: local.total };
      }
      let request = client.from(SHARED_ITEMS_TABLE).select('*', { count: 'exact' })
        .order('name', { ascending: true }).range(from, to);
      if (query) request = request.ilike('name', `%${query}%`);
      if (categories.length) request = request.in('category', categories);
      else if (category) request = request.eq('category', category);
      if (rulesVersion) request = request.eq('rules_version', rulesVersion);
      const { data, error, count } = await request;
      if (error) throw error;
      return { rows: data || [], count };
    },
    async insert(payloads) {
      const many = Array.isArray(payloads);
      let request = client.from(SHARED_ITEMS_TABLE).insert(payloads).select('*');
      if (!many) request = request.single();
      const { data, error } = await request;
      if (error) throw error;
      if (client === supabase) await upsertCatalogRows(SHARED_ITEMS_TABLE, data);
      return data;
    },
    async update(id, payload) {
      const { data, error } = await client.from(SHARED_ITEMS_TABLE).update(payload).eq('id', id).select('*').single();
      if (error) throw error;
      if (client === supabase) await upsertCatalogRows(SHARED_ITEMS_TABLE, data);
      return data;
    },
    async delete(id) {
      const { error } = await client.from(SHARED_ITEMS_TABLE).delete().eq('id', id);
      if (error) throw error;
      if (client === supabase) await removeCatalogRows(SHARED_ITEMS_TABLE, id);
    },
    async getByIds(ids) {
      if (client === supabase) {
        const local = queryCatalogRows(SHARED_ITEMS_TABLE, { includes: { id: ids } });
        if (local) return local.rows;
      }
      const { data, error } = await client.from(SHARED_ITEMS_TABLE).select('*').in('id', ids);
      if (error) throw error;
      return data || [];
    }
  };
}

export const itemLibraryRepository = createItemLibraryRepository();
