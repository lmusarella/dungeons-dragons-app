import { clearCatalogRelationsCache } from '../dndCatalog/services/catalogRelations.repository.js';
import { searchSharedItems } from '../library/services/itemLibrary.service.js';
import { clearBundleCache } from '../startingEquipment/services/bundle.repository.js';
import { clearStartingEquipmentCache } from '../startingEquipment/startingEquipment.controller.js';
import {
  addOrphanAliases, groupReferences, normalizeSourceId, referencesFromBundles, referencesFromEquipment
} from './itemAliases.model.js';
import { itemAliasesRepository } from './services/itemAliases.repository.js';

export const normalizeAliasKey = normalizeSourceId;

export function invalidateCatalogCaches() {
  clearStartingEquipmentCache();
  clearBundleCache();
  clearCatalogRelationsCache();
}

export function createItemAliasCommands({ repository = itemAliasesRepository, invalidateCaches = invalidateCatalogCaches } = {}) {
  const run = async operation => {
    const result = await operation();
    invalidateCaches();
    return result;
  };
  return {
    saveAlias: (system, key, itemId) => run(() => repository.saveAlias({ system, sourceKey: normalizeAliasKey(key), itemId })),
    deleteAlias: (system, key) => run(() => repository.deleteAlias({ system, sourceKey: normalizeAliasKey(key) })),
    setEntryItem: (entryId, itemId) => run(() => repository.setEntryItem({ entryId, itemId })),
    clearEntryItem: entryId => run(() => repository.clearEntryItem({ entryId }))
  };
}

export function createLoadReferenceGroups({ repository = itemAliasesRepository, logger = console } = {}) {
  return async function loadReferenceGroups() {
    const [equipment, bundles, aliases] = await Promise.all([
      repository.fetchStartingEquipmentRows(),
      repository.fetchBundleRows().catch(error => {
        logger.warn('Vista dei contenuti dei kit non disponibile', error);
        return [];
      }),
      repository.fetchAliases().catch(error => {
        logger.warn('Alias non disponibili', error);
        return [];
      })
    ]);
    const references = [...referencesFromEquipment(equipment), ...referencesFromBundles(bundles)];
    const groups = groupReferences(references, aliases);
    return { groups: addOrphanAliases(groups, aliases), aliases };
  };
}

export function createSearchItemsForAlias({ searchItems = searchSharedItems } = {}) {
  return async query => (await searchItems({ query, pageSize: 15 })).items;
}

const commands = createItemAliasCommands();
export const saveAlias = commands.saveAlias;
export const deleteAlias = commands.deleteAlias;
export const setEntryItem = commands.setEntryItem;
export const clearEntryItem = commands.clearEntryItem;
export const loadReferenceGroups = createLoadReferenceGroups();
export const searchItemsForAlias = createSearchItemsForAlias();
