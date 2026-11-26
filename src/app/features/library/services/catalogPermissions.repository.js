import { supabase } from '../../../core/database/supabase.js';

export function createCatalogPermissionsRepository(client = supabase) {
  return {
    async canManage() {
      const { data, error } = await client.rpc('is_catalog_admin');
      if (error) throw error;
      return data === true;
    }
  };
}

export const catalogPermissionsRepository = createCatalogPermissionsRepository();
