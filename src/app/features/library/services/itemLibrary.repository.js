import { SHARED_ITEMS_TABLE } from '../library.constants.js';
import { supabase } from '../../../core/database/supabase.js';


export function createItemLibraryRepository(client = supabase) {
  return {
    async search({ query = '', category = '', categories = [], rulesVersion = '', from = 0, to = 49 } = {}) {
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
      return data;
    },
    async update(id, payload) {
      const { data, error } = await client.from(SHARED_ITEMS_TABLE).update(payload).eq('id', id).select('*').single();
      if (error) throw error;
      return data;
    },
    async delete(id) {
      const { error } = await client.from(SHARED_ITEMS_TABLE).delete().eq('id', id);
      if (error) throw error;
    },
    async getByIds(ids) {
      const { data, error } = await client.from(SHARED_ITEMS_TABLE).select('*').in('id', ids);
      if (error) throw error;
      return data || [];
    }
  };
}

export const itemLibraryRepository = createItemLibraryRepository();
