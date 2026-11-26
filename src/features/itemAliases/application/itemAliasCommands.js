import { normalizeSourceId } from '../itemAliasesModel.js';
import { itemAliasesRepository } from '../services/itemAliases.repository.js';
import { invalidateCatalogCaches } from './catalogCache.js';

export const normalizeAliasKey = normalizeSourceId;

export function createItemAliasCommands({ repository = itemAliasesRepository, invalidateCaches = invalidateCatalogCaches } = {}) {
  const run = async (operation) => {
    const result = await operation();
    invalidateCaches();
    return result;
  };
  return {
    saveAlias: (system, key, itemId) => run(() => repository.saveAlias({ system, sourceKey: normalizeAliasKey(key), itemId })),
    deleteAlias: (system, key) => run(() => repository.deleteAlias({ system, sourceKey: normalizeAliasKey(key) })),
    setEntryItem: (entryId, itemId) => run(() => repository.setEntryItem({ entryId, itemId })),
    clearEntryItem: (entryId) => run(() => repository.clearEntryItem({ entryId }))
  };
}

const commands = createItemAliasCommands();
export const saveAlias = commands.saveAlias;
export const deleteAlias = commands.deleteAlias;
export const setEntryItem = commands.setEntryItem;
export const clearEntryItem = commands.clearEntryItem;
