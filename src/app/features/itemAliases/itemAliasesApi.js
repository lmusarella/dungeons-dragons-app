// Facade compatibile: i chiamanti mantengono gli import correnti mentre accesso
// dati e orchestrazione vivono nei rispettivi layer.
export { loadReferenceGroups } from './application/loadItemAliases.js';
export { searchItemsForAlias } from './application/searchAliasItems.js';
export { invalidateCatalogCaches } from './application/catalogCache.js';
export {
  clearEntryItem,
  deleteAlias,
  normalizeAliasKey,
  saveAlias,
  setEntryItem
} from './application/itemAliasCommands.js';
