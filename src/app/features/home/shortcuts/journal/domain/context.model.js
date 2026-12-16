import { createLocalId } from './journal.model.js';

export const CONTEXT_ROLES = Object.freeze({ owner: 'Proprietario', editor: 'Collaboratore', viewer: 'Lettore' });

export const CONTEXT_CATEGORIES = Object.freeze([
  { key: 'characters', label: 'Personaggi e PNG', shortLabel: 'Personaggi', icon: '♙' },
  { key: 'party', label: 'Party', shortLabel: 'Party', icon: '⚑' },
  { key: 'places', label: 'Luoghi', shortLabel: 'Luoghi', icon: '⌖' },
  { key: 'organizations', label: 'Fazioni e organizzazioni', shortLabel: 'Fazioni', icon: '⚜' },
  { key: 'deities', label: 'Divinità e religioni', shortLabel: 'Divinità', icon: '✦' }
]);

export const categoryByContextKey = (key) => CONTEXT_CATEGORIES.find((entry) => entry.key === key) || CONTEXT_CATEGORIES[0];

export function normalizeContext(record = {}, userId = null) {
  const ownerId = record.owner_user_id || userId;
  return {
    ...record,
    local_id: record.local_id || record.client_id || (record.id ? `remote-context:${record.id}` : createLocalId('context')),
    remote_id: record.remote_id || record.id || null,
    owner_user_id: ownerId,
    name: String(record.name || 'Nuovo contesto').trim(),
    description: record.description || '',
    role: record.role || (String(ownerId) === String(userId) ? 'owner' : 'viewer'),
    sync_state: record.sync_state || 'synced',
    is_archived: Boolean(record.is_archived)
  };
}

export function normalizeContextEntity(record = {}) {
  return {
    ...record,
    local_id: record.local_id || record.client_id || (record.id ? `remote-entity:${record.id}` : createLocalId('context-entity')),
    remote_id: record.remote_id || record.id || null,
    context_local_id: record.context_local_id || null,
    category: categoryByContextKey(record.category).key,
    name: String(record.name || '').trim(),
    attributes: record.attributes || {},
    is_favorite: Boolean(record.is_favorite),
    is_archived: Boolean(record.is_archived),
    sync_state: record.sync_state || 'synced',
    version: Number(record.version) || 1
  };
}

export function filterContextEntities(entities = [], { category = 'all', query = '', includeArchived = false } = {}) {
  const normalizedQuery = String(query).trim().toLocaleLowerCase('it');
  return [...entities]
    .filter((entry) => includeArchived || !entry.is_archived)
    .filter((entry) => category === 'all' || entry.category === category)
    .filter((entry) => !normalizedQuery || [entry.name, entry.nickname, entry.subtype, entry.role, entry.description]
      .filter(Boolean).join(' ').toLocaleLowerCase('it').includes(normalizedQuery))
    .sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite)
      || new Date(b.attributes?.last_used_at || 0) - new Date(a.attributes?.last_used_at || 0)
      || Number(b.attributes?.usage_count || 0) - Number(a.attributes?.usage_count || 0)
      || String(a.name).localeCompare(String(b.name), 'it', { sensitivity: 'base' }));
}

export function contextRoleFor(context, userId, members = []) {
  if (String(context?.owner_user_id) === String(userId)) return 'owner';
  return members.find((member) => String(member.user_id) === String(userId))?.role || null;
}

export const canEditContext = (role) => role === 'owner' || role === 'editor';

export function semanticContextCategories(actionKey = '', journalCategory = '') {
  const exact = {
    'place-arrived': ['places'],
    'place-left': ['places'],
    'quest-reach': ['places'],
    'npc-met': ['characters'],
    'npc-talked': ['characters', 'party'],
    'npc-helped': ['characters', 'party', 'organizations'],
    'npc-threatened': ['characters', 'organizations'],
    'npc-saved': ['characters', 'party'],
    'loot-received': ['characters', 'organizations'],
    'dmpc-joined': ['party', 'characters']
  };
  if (exact[actionKey]) return exact[actionKey];
  const fallback = { npc: ['characters', 'party'], dmpc: ['party', 'characters'], place: ['places'], quest: ['places', 'organizations'], dialogue: ['characters', 'party'], promise: ['characters', 'organizations'] };
  return fallback[journalCategory] || CONTEXT_CATEGORIES.map((entry) => entry.key);
}

export function buildEntitySnapshot(entity) {
  return {
    local_id: entity.local_id,
    remote_id: entity.remote_id || null,
    name: entity.name,
    category: entity.category,
    subtype: entity.subtype || null,
    role: entity.role || null
  };
}
