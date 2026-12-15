import Dexie from 'dexie';

const database = new Dexie('dnd-campaign-journal');
database.version(1).stores({
  events: '&local_id, remote_id, character_id, user_id, session_no, category, occurred_at, sync_state',
  sessions: '&local_id, remote_id, character_id, user_id, session_no, status, started_at',
  templates: '&local_id, remote_id, user_id, category, is_favorite, usage_count',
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
  enqueue: (operation) => database.outbox.add({ ...operation, created_at: operation.created_at || new Date().toISOString() }),
  listOutbox: () => database.outbox.orderBy('id').toArray(),
  removeOutbox: (id) => database.outbox.delete(id),
  transaction: (...args) => database.transaction(...args),
  tables: database
};

export function createJournalLocalRepository(db = journalLocalRepository) {
  return db;
}
