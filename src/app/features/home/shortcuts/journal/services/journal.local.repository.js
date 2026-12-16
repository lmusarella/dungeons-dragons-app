import Dexie from 'dexie';

const database = new Dexie('dnd-campaign-journal');
database.version(1).stores({
  events: '&local_id, remote_id, character_id, user_id, session_no, category, occurred_at, sync_state',
  sessions: '&local_id, remote_id, character_id, user_id, session_no, status, started_at',
  templates: '&local_id, remote_id, user_id, category, is_favorite, usage_count',
  outbox: '++id, entity, local_id, operation, created_at',
  meta: '&key'
});
database.version(2).stores({
  events: '&local_id, remote_id, character_id, user_id, session_no, category, occurred_at, sync_state',
  sessions: '&local_id, remote_id, character_id, user_id, session_no, status, started_at',
  templates: '&local_id, remote_id, user_id, category, is_favorite, usage_count',
  contexts: '&local_id, remote_id, owner_user_id, role, updated_at, sync_state',
  contextMembers: '[context_local_id+user_id], context_local_id, user_id, role',
  contextEntities: '&local_id, remote_id, context_local_id, context_id, category, name, is_favorite, is_archived, updated_at, sync_state',
  contextRelations: '&local_id, remote_id, context_local_id, source_local_id, target_local_id, relation_type, sync_state',
  contextOutbox: '++id, entity, local_id, operation, created_at',
  outbox: '++id, entity, local_id, operation, created_at',
  meta: '&key'
});

export const journalLocalRepository = {
  listEvents: (characterId) => database.events.where('character_id').equals(String(characterId)).toArray(),
  putEvents: (events) => database.events.bulkPut(events),
  putEvent: (event) => database.events.put(event),
  deleteEvent: (localId) => database.events.delete(localId),
  getEvent: (localId) => database.events.get(localId),
  listSessions: (characterId) => database.sessions.where('character_id').equals(String(characterId)).toArray(),
  putSession: (session) => database.sessions.put(session),
  listTemplates: (userId) => database.templates.where('user_id').equals(String(userId)).toArray(),
  putTemplate: (template) => database.templates.put(template),
  putTemplates: (templates) => database.templates.bulkPut(templates),
  listContexts: (userId) => database.contexts.filter((entry) => !entry.is_archived && (String(entry.owner_user_id) === String(userId) || entry.role)).toArray(),
  putContext: (context) => database.contexts.put(context),
  putContexts: (contexts) => database.contexts.bulkPut(contexts),
  getContext: (localId) => database.contexts.get(localId),
  async removeContext(localId) {
    await database.transaction('rw', database.contexts, database.contextMembers, database.contextEntities, database.contextRelations, async () => {
      await database.contexts.delete(localId);
      await database.contextMembers.where('context_local_id').equals(localId).delete();
      await database.contextEntities.where('context_local_id').equals(localId).delete();
      await database.contextRelations.where('context_local_id').equals(localId).delete();
    });
  },
  listContextMembers: (contextLocalId) => database.contextMembers.where('context_local_id').equals(contextLocalId).toArray(),
  putContextMembers: (members) => database.contextMembers.bulkPut(members),
  listContextEntities: (contextLocalId) => database.contextEntities.where('context_local_id').equals(contextLocalId).toArray(),
  putContextEntity: (entity) => database.contextEntities.put(entity),
  putContextEntities: (entities) => database.contextEntities.bulkPut(entities),
  getContextEntity: (localId) => database.contextEntities.get(localId),
  listContextRelations: (contextLocalId) => database.contextRelations.where('context_local_id').equals(contextLocalId).toArray(),
  putContextRelation: (relation) => database.contextRelations.put(relation),
  putContextRelations: (relations) => database.contextRelations.bulkPut(relations),
  enqueueContext: (operation) => database.contextOutbox.add({ ...operation, created_at: operation.created_at || new Date().toISOString() }),
  listContextOutbox: () => database.contextOutbox.orderBy('id').toArray(),
  removeContextOutbox: (id) => database.contextOutbox.delete(id),
  getMeta: (key) => database.meta.get(key),
  putMeta: (key, value) => database.meta.put({ key, value }),
  enqueue: (operation) => database.outbox.add({ ...operation, created_at: operation.created_at || new Date().toISOString() }),
  listOutbox: () => database.outbox.orderBy('id').toArray(),
  removeOutbox: (id) => database.outbox.delete(id),
  transaction: (...args) => database.transaction(...args),
  tables: database
};

export function createJournalLocalRepository(db = journalLocalRepository) {
  return db;
}
