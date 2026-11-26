import { journalRepository } from './services/journal.repository.js';

export const fetchEntries = (id) => journalRepository.fetchEntries(id);
export const fetchTags = (id) => journalRepository.fetchTags(id);
export const fetchEntryTags = (ids) => journalRepository.fetchEntryTags(ids);
export const fetchSessionFiles = (id) => journalRepository.fetchSessionFiles(id);
export const uploadSessionFile = (input) => journalRepository.uploadSessionFile(input);
export const getSessionFileSignedUrl = (path, seconds) => journalRepository.getSessionFileSignedUrl(path, seconds);
export const createSessionFile = (payload) => journalRepository.createSessionFile(payload);
export const deleteSessionFile = (record) => journalRepository.deleteSessionFile(record);
export const createEntry = (payload) => journalRepository.createEntry(payload);
export const updateEntry = (id, payload) => journalRepository.updateEntry(id, payload);
export const deleteEntry = (id) => journalRepository.deleteEntry(id);
export const createTag = (payload) => journalRepository.createTag(payload);
export const attachTag = (entryId, tagId) => journalRepository.attachTag(entryId, tagId);
export const detachTag = (entryId, tagId) => journalRepository.detachTag(entryId, tagId);
export const unlinkTagFromAllEntries = (tagId) => journalRepository.unlinkTagFromAllEntries(tagId);
export const deleteTag = (tagId) => journalRepository.deleteTag(tagId);

