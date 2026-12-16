import { supabase } from '../../../../../core/database/supabase.js';

const unwrap = ({ data, error }) => { if (error) throw error; return data; };

export function createContextRepository(client = supabase) {
  return {
    async listContexts() {
      return unwrap(await client.from('contexts').select('*').eq('is_archived', false).order('updated_at', { ascending: false })) || [];
    },
    async listMembers(contextId) {
      const detailed = await client.rpc('list_context_members_detailed', { p_context_id: contextId });
      if (!detailed.error) return detailed.data || [];
      return unwrap(await client.from('context_members').select('*').eq('context_id', contextId).order('created_at')) || [];
    },
    async listEntities(contextId) {
      return unwrap(await client.from('context_entities').select('*').eq('context_id', contextId).order('name')) || [];
    },
    async listRelations(contextId) {
      return unwrap(await client.from('context_entity_relations').select('*').eq('context_id', contextId)) || [];
    },
    async setCharacterContext(characterId, contextId) {
      await unwrap(await client.rpc('set_character_context', { p_character_id: characterId, p_context_id: contextId || null }));
    },
    async createContext(payload) {
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!authData?.user?.id) throw new Error('Sessione utente non disponibile');
      const created = unwrap(await client.rpc('create_owned_context', {
        p_client_id: payload.client_id || null,
        p_name: payload.name,
        p_description: payload.description || null,
        p_dungeon_master_name: payload.dungeon_master_name || null,
        p_cover_image_url: payload.cover_image_url || null
      }));
      return Array.isArray(created) ? created[0] : created;
    },
    async updateContext(id, payload) {
      return unwrap(await client.from('contexts').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id).select('*').single());
    },
    async deleteContext(id) {
      await unwrap(await client.from('contexts').delete().eq('id', id));
    },
    async createEntity(payload) {
      return unwrap(await client.from('context_entities').insert(payload).select('*').single());
    },
    async updateEntity(id, payload) {
      return unwrap(await client.from('context_entities').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id).eq('version', payload.version - 1).select('*').single());
    },
    async createRelation(payload) {
      return unwrap(await client.from('context_entity_relations').upsert(payload, { onConflict: 'source_entity_id,target_entity_id,relation_type' }).select('*').single());
    },
    async deleteRelation(id) {
      await unwrap(await client.from('context_entity_relations').delete().eq('id', id));
    },
    async addMemberByEmail(contextId, email, role) {
      return unwrap(await client.rpc('add_context_member_by_email', { p_context_id: contextId, p_email: email, p_role: role }));
    },
    async searchUsers(query) {
      if (String(query || '').trim().length < 3) return [];
      return unwrap(await client.rpc('search_context_users', { p_query: String(query).trim() })) || [];
    },
    async setMember(contextId, userId, role) {
      return unwrap(await client.rpc('set_context_member', { p_context_id: contextId, p_user_id: userId, p_role: role }));
    },
    async updateMember(contextId, userId, role) {
      return unwrap(await client.from('context_members').update({ role, updated_at: new Date().toISOString() }).eq('context_id', contextId).eq('user_id', userId).select('*').single());
    },
    async removeMember(contextId, userId) {
      await unwrap(await client.from('context_members').delete().eq('context_id', contextId).eq('user_id', userId));
    }
  };
}

export const contextRepository = createContextRepository();
