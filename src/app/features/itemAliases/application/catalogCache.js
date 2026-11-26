import { clearCatalogRelationsCache } from '../../dndCatalog/services/catalogRelations.repository.js';
import { clearBundleCache } from '../../startingEquipment/bundleApi.js';
import { clearStartingEquipmentCache } from '../../startingEquipment/startingEquipmentApi.js';

export function invalidateCatalogCaches() {
  clearStartingEquipmentCache();
  clearBundleCache();
  clearCatalogRelationsCache();
}
