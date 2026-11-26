import { CATALOG_GROUPS } from './catalog.constants.js';
export { RULES_VERSIONS, FIELD_META } from './catalog.constants.js';

export { CATALOG_GROUPS };

export const CATALOGS = CATALOG_GROUPS.flatMap((group) => group.entries);

export function getCatalog(key) {
  return CATALOGS.find((catalog) => catalog.key === key) || CATALOGS[0];
}
