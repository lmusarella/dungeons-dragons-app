import { getState, updateCache } from '../../../../core/state/state.js';
import { createToast, openConfirmModal } from '../../../../shared/ui/components.js';
import { updateItem } from './services/inventory.repository.js';
import { openEquipmentItemDetail } from './itemDetail.controller.js';
import { openItemModal } from './modals.js';
import { getWeightUnit } from './utils.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';

export function bindHomeItemDetails({
  container,
  character,
  items = [],
  canEditCharacter,
  onRefresh
}) {
  if (!container || !character) return;

  const openItemDetails = async (item, { attackDetail = false, present, shortcutSize = false } = {}) => {
    let modeChanged = false;
    const formData = await openEquipmentItemDetail(item, {
      items,
      weightUnit: getWeightUnit(character),
      onEdit: canEditCharacter
        ? () => openItemModal(character, item, items, onRefresh)
        : null,
      removeLabel: 'Disequipaggia',
      onRemove: canEditCharacter && attackDetail
        ? async () => {
          const confirmed = await openConfirmModal({
            title: 'Disequipaggia arma',
            message: `${item.name || 'Questa arma'} resterà nell’inventario, ma non comparirà più tra gli attacchi.`,
            confirmLabel: 'Disequipaggia',
            cancelLabel: 'Annulla',
            danger: true
          });
          if (!confirmed) return false;
          try {
            await updateItem(item.id, { equip_slot: null, equip_slots: [] });
            createToast('Arma disequipaggiata');
            await onRefresh?.();
            return true;
          } catch (error) {
            createToast('Errore durante il disequipaggiamento', 'error');
            return false;
          }
        }
        : null,
      onModeChange: canEditCharacter && attackDetail
        ? async (modeId) => {
          try {
            const saved = await updateItem(item.id, { selected_damage_mode: modeId });
            const nextItems = (getState().cache.items || items).map((entry) => String(entry.id) === String(item.id)
              ? { ...entry, ...(saved || {}), selected_damage_mode: modeId }
              : entry);
            updateCache('items', nextItems);
            modeChanged = true;
            createToast('Impugnatura aggiornata');
            return saved || { selected_damage_mode: modeId };
          } catch (error) {
            createToast('Errore cambio impugnatura', 'error');
            return null;
          }
        }
        : null,
      showFooter: attackDetail,
      present,
      shortcutSize
    });
    if (modeChanged && !formData?.get?.('item_detail_action')) await onRefresh?.();
  };

  container.querySelectorAll('[data-item-image]').forEach((image) => {
    image.setAttribute('draggable', 'false');
    image.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const item = items.find((entry) => String(entry.id) === image.dataset.itemImage);
      if (item) void openItemDetails(item);
    });
  });

  container.querySelectorAll('[data-item-preview]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const item = items.find((entry) => String(entry.id) === button.dataset.itemPreview);
      const conceptAttackDetail = button.dataset.conceptAttackDetail !== undefined;
      const shortcutAttackDetail = Boolean(button.closest('.play-card--attack'));
      const attackDetail = shortcutAttackDetail || conceptAttackDetail;
      const attackDialog = shortcutAttackDetail ? button.closest('dialog.sheet-detail') : null;
      const present = attackDialog?.open ? (options) => presentSheetDetail(attackDialog, options) : undefined;
      const shortcutSize = button.dataset.conceptCardDetail !== undefined || conceptAttackDetail;
      if (item) void openItemDetails(item, { attackDetail, present, shortcutSize });
    });
  });

  container.querySelectorAll('[data-unequip-item]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!canEditCharacter) return;
      const item = items.find((entry) => String(entry.id) === button.dataset.unequipItem);
      if (!item) return;
      const confirmed = await openConfirmModal({
        title: 'Rimuovi dall’equipaggiamento',
        message: `${item.name || 'Questo oggetto'} resterà nell’inventario.`,
        confirmLabel: 'Rimuovi',
        cancelLabel: 'Annulla'
      });
      if (!confirmed) return;
      button.disabled = true;
      try {
        await updateItem(item.id, { equip_slot: null, equip_slots: [] });
        createToast('Oggetto rimosso dall’equipaggiamento');
        await onRefresh?.();
      } catch (error) {
        button.disabled = false;
        createToast('Errore durante la rimozione', 'error');
      }
    });
  });
}
