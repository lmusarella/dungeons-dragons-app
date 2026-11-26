import { catalogPermissionsRepository } from './services/catalogPermissions.repository.js';

export async function canManageSharedCatalog() {
  try {
    return await catalogPermissionsRepository.canManage();
  } catch {
    return false;
  }
}
