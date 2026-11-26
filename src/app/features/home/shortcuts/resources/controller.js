import { deleteResource, updateResource } from '../../services/character.repository.js';
import { getFeatureDiceAdapter } from '../../../../shared/utils/featureMechanicsResolver.js';
import { installFeatureRollTables } from './featureRollTables.js';
import {
  openResourceDetail,
  openResourcePoolConsumeModal,
  openVariableResourceCostModal,
  openResourceOptionModal,
  openResourceDrawer
} from './modals.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';
import { parseDamageDice } from '../../../../shared/utils/character.js';
import { openDiceOverlay, updateDiceOverlayWarning } from '../../../../shared/dice-roller/overlay/dice.js';
import { createToast, openConfirmModal } from '../../../../shared/ui/components.js';
import { syncCatalogResources } from './catalogResourceSync.js';

export function bindResourcesShortcut({ container, character, resources = [], canManageResources, featureMechanics = [], onRefresh }) {
  const syncResourcesButton = container.querySelector('[data-sync-catalog-resources]');
  syncResourcesButton?.addEventListener('click', async () => {
    syncResourcesButton.disabled = true;
    try {
      const result = await syncCatalogResources(character);
      const details = [
        `${result.created} create`, `${result.updated} aggiornate`,
        result.review.length ? `${result.review.length} con costo da revisionare` : '',
        result.unresolved.length ? `${result.unresolved.length} non automatizzabili` : '',
        result.skipped.length ? `${result.skipped.length} già presenti manualmente` : ''
      ].filter(Boolean).join(' · ');
      createToast(`Risorse dal catalogo: ${details}`, result.unresolved.length ? 'error' : 'success');
      if (result.unresolved.length) console.info('Risorse del catalogo non automatizzabili', result.unresolved);
      onRefresh?.();
    } catch (error) {
      console.warn('Sincronizzazione risorse del catalogo non riuscita', error);
      createToast(error?.message || 'Sincronizzazione risorse non riuscita', 'error');
      syncResourcesButton.disabled = false;
    }
  });

  container.querySelector('[data-add-resource]')?.addEventListener('click', () => {
    openResourceDrawer(character, () => onRefresh?.());
  });

  container.querySelectorAll('[data-edit-resource]')
  .forEach((button) => button.addEventListener('click', () => {
  const resource = resources.find((entry) => entry.id === button.dataset.editResource);
  if (!resource) return;
  openResourceDrawer(character, () => onRefresh?.(), resource);
  }));
  
  const openResourceRollOverlay = (resource) => {
  const notation = resource?.damage_dice_notation?.trim();
  if (!notation) return;
  const parsed = parseDamageDice(notation);
  if (!parsed?.notation) {
  createToast('Notazione dado non valida per questa risorsa', 'error');
  return;
  }
  openDiceOverlay({
  keepOpen: true,
  title: resource.name || 'Tiro abilità',
  mode: 'generic',
  notation: parsed.notation,
  modifier: Number(resource.damage_modifier) || 0,
  rollType: 'GEN',
  characterId: character?.id,
  historyLabel: resource.name || null
  });
  };
  
  installFeatureRollTables(container, featureMechanics, ({ title, notation }) => {
  const adapter = getFeatureDiceAdapter(notation);
  const parsed = parseDamageDice(adapter.engineFormula);
  if (!parsed?.notation) {
  createToast('Formula del dado non valida per questa capacità', 'error');
  return Promise.resolve(null);
  }
  const adapted = adapter.engineFormula !== adapter.requestedFormula;
  const session = openDiceOverlay({
  keepOpen: adapted,
  title: `${title || 'Capacità speciale'}${adapted ? ` · ${adapter.requestedFormula}` : ''}`,
  mode: 'generic',
  notation: parsed.notation,
  modifier: 0,
  rollType: 'GEN',
  characterId: character?.id,
  historyLabel: title || null,
  onRollComplete: ({ total }) => {
  const mapped = adapter.mapResult(total);
  if (adapted) {
  const output = document.querySelector('#dice-overlay [data-dice-result]');
  if (output) output.textContent = String(mapped);
  updateDiceOverlayWarning(`${adapter.requestedFormula}: risultato ${mapped} (simulato con ${adapter.engineFormula})`);
  }
  }
  });
  return session.waitForRoll.then((value) => value == null ? null : adapter.mapResult(value));
  });
  
  const getResourceChildren = (resource) => resources.filter(
  (entry) => String(entry.parent_resource_id) === String(resource?.id)
  );
  
  const useResource = async (resource, amount = 1, usageResource = resource) => {
  const parentResource = resource.parent_resource_id
  ? resources.find((entry) => String(entry.id) === String(resource.parent_resource_id))
  : resource;
  const maxUses = Number(parentResource?.max_uses) || 0;
  const used = Math.max(0, Number(parentResource?.used) || 0);
  const remaining = Math.max(maxUses - used, 0);
  const consumedAmount = Math.max(1, Number(amount) || 1);
  if (!parentResource || !maxUses || remaining < consumedAmount) {
  createToast(`Risorse insufficienti: ne servono ${consumedAmount}, disponibili ${remaining}`, 'error');
  return false;
  }
  try {
  await updateResource(parentResource.id, {
  used: used + consumedAmount
  });
  createToast(usageResource === parentResource ? 'Risorsa usata' : `${usageResource.name} usata`);
  onRefresh?.();
  return true;
  } catch (error) {
  createToast('Errore utilizzo risorsa', 'error');
  return false;
  }
  };
  
  const requestResourceUse = async (resource) => {
  if (!resource) return;
  const parentResource = resource.parent_resource_id
  ? resources.find((entry) => String(entry.id) === String(resource.parent_resource_id))
  : resource;
  if (!parentResource) return;
  const childResources = getResourceChildren(parentResource);
  let usageResource = resource.parent_resource_id ? resource : parentResource;
  if (!resource.parent_resource_id && childResources.length) {
  const resourceDialog = container.querySelector('.home-feature-panel--resources')?.closest('dialog');
  const selectedChildId = await openResourceOptionModal(parentResource, childResources, {
  present: (options) => presentSheetDetail(resourceDialog, options),
  onRollOption: (child) => openResourceRollOverlay(child)
  });
  if (!selectedChildId) return;
  usageResource = childResources.find((entry) => String(entry.id) === String(selectedChildId));
  if (!usageResource) return;
  }
  if (usageResource !== parentResource) {
  let resourceCost = Math.max(1, Number(usageResource.resource_cost) || 1);
  if (usageResource.resource_cost_variable) {
  resourceCost = await openVariableResourceCostModal(usageResource, parentResource);
  if (resourceCost === null) return;
  }
  await useResource(parentResource, resourceCost, usageResource);
  return;
  }
  if (parentResource.resource_type === 'pool') {
  const amount = await openResourcePoolConsumeModal(parentResource);
  if (amount === null) return;
  await useResource(parentResource, amount, usageResource);
  return;
  }
  await useResource(parentResource, 1, usageResource);
  };
  
  const editResource = (resource) => {
  if (!resource || !canManageResources) return;
  openResourceDrawer(character, () => onRefresh?.(), resource);
  };
  const deleteResourceWithConfirmation = async (resource) => {
  if (!resource || !canManageResources) return;
  const shouldDelete = await openConfirmModal({
  title: 'Conferma eliminazione risorsa',
  message: `Stai per eliminare la risorsa "${resource.name}". Questa azione non può essere annullata.`,
  confirmLabel: 'Elimina'
  });
  if (!shouldDelete) return;
  try {
  await deleteResource(resource.id);
  createToast('Risorsa eliminata');
  onRefresh?.();
  } catch (error) {
  createToast('Errore eliminazione risorsa', 'error');
  }
  };
  
  const openResourceDetails = (resource) => {
  if (!resource) return;
  const childResources = getResourceChildren(resource);
  const canHaveChildren = Boolean(resource.can_have_children);
  const canManageChildResources = canManageResources && canHaveChildren;
  const resourceDialog = container.querySelector('.home-feature-panel--resources')?.closest('dialog');
  const presentResourceView = (options) => presentSheetDetail(resourceDialog, options);
  if (resourceDialog) resourceDialog.dataset.resourceId = String(resource.id);
  openResourceDetail(resource, {
  present: presentResourceView,
  childResources,
  canHaveChildren,
  onUse: () => requestResourceUse(resource),
  onCreateChild: canManageChildResources ? () => openResourceDrawer(character, null, null, { parentResourceId: resource.id, present: presentResourceView }) : null,
  onOpenChild: (childId) => {
  const child = childResources.find((entry) => String(entry.id) === String(childId));
  if (!child) return;
  openResourceDetail(child, {
  present: presentResourceView,
  parentResource: resource,
  canHaveChildren: false,
  onEdit: canManageResources ? () => openResourceDrawer(character, null, child, { present: presentResourceView }) : null,
  onDelete: canManageResources ? () => deleteResourceWithConfirmation(child) : null
  });
  },
  onEdit: canManageResources ? () => editResource(resource) : null,
  onDelete: canManageResources ? () => deleteResourceWithConfirmation(resource) : null,
  onReset: async () => {
  try {
  await updateResource(resource.id, { used: 0 });
  createToast('Risorsa ripristinata');
  onRefresh?.();
  } catch (error) {
  createToast('Errore ripristino risorsa', 'error');
  }
  },
  onRecover: async () => {
  try {
  await updateResource(resource.id, { used: Math.max((Number(resource.used) || 0) - 1, 0) });
  createToast('Carica recuperata');
  onRefresh?.();
  } catch (error) {
  createToast('Errore recupero carica', 'error');
  }
  }
  });
  };
  
  container.querySelectorAll('[data-roll-resource]')
  .forEach((button) => button.addEventListener('click', () => {
  const resource = resources.find((entry) => String(entry.id) === String(button.dataset.rollResource));
  if (resource) openResourceRollOverlay(resource);
  }));
  
  container.querySelectorAll('[data-resource-card]')
  .forEach((card) => {
  card.addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  const resource = resources.find((entry) => entry.id === card.dataset.resourceCard);
  openResourceDetails(resource);
  });
  });
  
  container.querySelectorAll('[data-use-resource]')
  .forEach((button) => button.addEventListener('click', async () => {
  const resource = resources.find((entry) => entry.id === button.dataset.useResource);
  const dialog = button.closest('dialog');
  if (dialog) delete dialog.dataset.resourceId;
  if (!resource) return;
  await requestResourceUse(resource);
  }));
  
  container.querySelectorAll('[data-delete-resource]')
  .forEach((button) => button.addEventListener('click', async () => {
  const resource = resources.find((entry) => entry.id === button.dataset.deleteResource);
  await deleteResourceWithConfirmation(resource);
  }));
}

