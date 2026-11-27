import { SESSION_FILES_BUCKET } from '../journal.constants.js';
import { supabase } from '../../../../../core/database/supabase.js';


export function createJournalRepository(client = supabase, { now = () => Date.now() } = {}) {
  const selectBy = async (table, column, value, order) => {
    let request = client.from(table).select('*').eq(column, value);
    if (order) request = request.order(order.column, { ascending: order.ascending });
    const { data, error } = await request;
    if (error) throw error;
    return data ?? [];
  };
  const insertOne = async (table, payload) => {
    const { data, error } = await client.from(table).insert(payload).select('*').single();
    if (error) throw error;
    return data;
  };
  return {
    fetchEntries: (id) => selectBy('journal_entries', 'character_id', id, { column: 'entry_date', ascending: false }),
    fetchTags: (id) => selectBy('journal_tags', 'user_id', id, { column: 'name', ascending: true }),
    async fetchEntryTags(ids) {
      if (!ids.length) return [];
      const { data, error } = await client.from('journal_entry_tags').select('*').in('entry_id', ids);
      if (error) throw error;
      return data ?? [];
    },
    fetchSessionFiles: (id) => selectBy('journal_session_files', 'character_id', id, { column: 'created_at', ascending: false }),
    async uploadSessionFile({ userId, characterId, file }) {
      const extension = (file.name.split('.').pop() || 'pdf').toLowerCase();
      const safeName = (file.name.replace(/\.[^.]+$/, '') || 'session-file').toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'session-file';
      const path = `${userId}/${characterId}/${now()}-${safeName}.${extension}`;
      const { error } = await client.storage.from(SESSION_FILES_BUCKET).upload(path, file, {
        cacheControl: '3600', upsert: false, contentType: file.type || 'application/pdf'
      });
      if (error) throw error;
      return path;
    },
    async getSessionFileSignedUrl(path, seconds = 300) {
      const { data, error } = await client.storage.from(SESSION_FILES_BUCKET).createSignedUrl(path, seconds);
      if (error) throw error;
      return data?.signedUrl ?? null;
    },
    createSessionFile: (payload) => insertOne('journal_session_files', payload),
    async deleteSessionFile(record) {
      const { error: rowError } = await client.from('journal_session_files').delete().eq('id', record.id);
      if (rowError) throw rowError;
      const { error: objectError } = await client.storage.from(SESSION_FILES_BUCKET).remove([record.file_path]);
      if (objectError) throw objectError;
    },
    createEntry: (payload) => insertOne('journal_entries', payload),
    async updateEntry(id, payload) {
      const { data, error } = await client.from('journal_entries').update(payload).eq('id', id).select('*').single();
      if (error) throw error;
      return data;
    },
    async deleteEntry(id) {
      const { error } = await client.from('journal_entries').delete().eq('id', id);
      if (error) throw error;
    },
    createTag: (payload) => insertOne('journal_tags', payload),
    async attachTag(entryId, tagId) {
      const { error } = await client.from('journal_entry_tags').insert({ entry_id: entryId, tag_id: tagId });
      if (error) throw error;
    },
    async detachTag(entryId, tagId) {
      const { error } = await client.from('journal_entry_tags').delete().eq('entry_id', entryId).eq('tag_id', tagId);
      if (error) throw error;
    },
    async unlinkTagFromAllEntries(tagId) {
      const { error } = await client.from('journal_entry_tags').delete().eq('tag_id', tagId);
      if (error) throw error;
    },
    async deleteTag(tagId) {
      const { error } = await client.from('journal_tags').delete().eq('id', tagId);
      if (error) throw error;
    }
  };
}

export const journalRepository = createJournalRepository();

export const fetchEntries = id => journalRepository.fetchEntries(id);
export const fetchTags = id => journalRepository.fetchTags(id);
export const fetchEntryTags = ids => journalRepository.fetchEntryTags(ids);
export const fetchSessionFiles = id => journalRepository.fetchSessionFiles(id);
export const uploadSessionFile = input => journalRepository.uploadSessionFile(input);
export const getSessionFileSignedUrl = (path, seconds) => journalRepository.getSessionFileSignedUrl(path, seconds);
export const createSessionFile = payload => journalRepository.createSessionFile(payload);
export const deleteSessionFile = record => journalRepository.deleteSessionFile(record);
export const createEntry = payload => journalRepository.createEntry(payload);
export const updateEntry = (id, payload) => journalRepository.updateEntry(id, payload);
export const deleteEntry = id => journalRepository.deleteEntry(id);
export const createTag = payload => journalRepository.createTag(payload);
export const attachTag = (entryId, tagId) => journalRepository.attachTag(entryId, tagId);
export const detachTag = (entryId, tagId) => journalRepository.detachTag(entryId, tagId);
export const unlinkTagFromAllEntries = tagId => journalRepository.unlinkTagFromAllEntries(tagId);
export const deleteTag = tagId => journalRepository.deleteTag(tagId);
