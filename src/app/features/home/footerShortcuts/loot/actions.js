import { getState } from '../../../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../../../shared/ui/components.js';
import { addSharedItemsToInventory, openSharedItemPicker } from '../../shortcuts/inventory/catalogPicker.js';
import { openItemModal } from '../../shortcuts/inventory/modals.js';
import { showShortcutLoader } from '../../shortcuts/shared/shortcutUi.js';

export async function handleLootShortcut({ activeCharacter, container, onRefresh }) {
  const state = getState();
  if (!activeCharacter) return;
  if (state.offline) {
    createToast('Loot disponibile solo online.', 'error');
    return;
  }
  let manualItemCreated = false;
  let stopCatalogLoader = null;
  const selected = await openSharedItemPicker({
    title: 'Loot rapido',
    allowQuantities: true,
    headerActionLabel: 'Nuovo oggetto',
    onHeaderAction: async ({ present }) => {
      try {
        await openItemModal(activeCharacter, null, state.cache.items || [], () => { manualItemCreated = true; }, { present });
      } catch {
        createToast('Errore loot', 'error');
      }
    },
    shortcutSize: true,
    onLoadingChange: (isLoading, context = {}) => {
      if (isLoading) {
        stopCatalogLoader = showShortcutLoader(context.fieldsEl || context.modal || container, 'Caricamento archivio oggetti');
      } else {
        stopCatalogLoader?.();
        stopCatalogLoader = null;
      }
    }
  });
  if (selected.length) {
    setGlobalLoading(true);
    try {
      await addSharedItemsToInventory(selected, activeCharacter);
      const totalQuantity = selected.reduce((total, item) => total + Math.max(1, Number(item.selected_quantity) || 1), 0);
      createToast(`${totalQuantity} ${totalQuantity === 1 ? 'unità aggiunta' : 'unità aggiunte'} al loot`, 'success');
      await onRefresh?.();
    } catch {
      createToast('Errore durante l’aggiunta del loot dall’archivio', 'error');
    } finally {
      setGlobalLoading(false);
    }
    return;
  }
  if (manualItemCreated) await onRefresh?.();
}
