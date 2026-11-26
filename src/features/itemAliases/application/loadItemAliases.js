import { addOrphanAliases, groupReferences, referencesFromBundles, referencesFromEquipment } from '../itemAliasesModel.js';
import { itemAliasesRepository } from '../services/itemAliases.repository.js';

export function createLoadReferenceGroups({ repository = itemAliasesRepository, logger = console } = {}) {
  return async function loadReferenceGroups() {
    const [equipment, bundles, aliases] = await Promise.all([
      repository.fetchStartingEquipmentRows(),
      repository.fetchBundleRows().catch((error) => {
        logger.warn('Vista dei contenuti dei kit non disponibile', error);
        return [];
      }),
      repository.fetchAliases().catch((error) => {
        logger.warn('Alias non disponibili', error);
        return [];
      })
    ]);
    const references = [...referencesFromEquipment(equipment), ...referencesFromBundles(bundles)];
    const groups = groupReferences(references, aliases);
    return { groups: addOrphanAliases(groups, aliases), aliases };
  };
}

export const loadReferenceGroups = createLoadReferenceGroups();
