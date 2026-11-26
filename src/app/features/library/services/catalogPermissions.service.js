import { catalogPermissionsRepository } from './catalogPermissions.repository.js';

export async function canManageSharedCatalog() {
  try {
    return await catalogPermissionsRepository.canManage();
  } catch {
    return false;
  }
}
