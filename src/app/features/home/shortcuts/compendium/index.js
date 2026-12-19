import { showShortcutLoader } from '../shared/shortcutUi.js';

export const compendiumShortcut = {
  key: 'compendium', icon: '▤', title: 'Compendio', hint: 'Oggetti, incantesimi, classi e razze'
};

export function mountCompendiumShortcut(addPanel) {
  const host = document.createElement('section');
  host.className = 'sheet-compendium-host';
  host.dataset.shortcutKind = 'compendium';
  const shortcut = addPanel(host, compendiumShortcut.icon, compendiumShortcut.title, compendiumShortcut.hint, compendiumShortcut.key, { characterScoped: false });
  const dialog = host.closest('dialog');
  dialog.classList.add('sheet-detail--workspace', 'sheet-detail--compendium');
  let loaded = false;
  let loading = false;
  dialog.loadShortcut = async () => {
    if (loaded || loading) return;
    loading = true;
    const hideLoader = showShortcutLoader(host, 'Apertura del compendio');
    try {
      const [{ renderCompendium }, { canManageSharedCatalog }] = await Promise.all([
        import('../../../compendium/index.js'),
        import('../../../library/services/catalogPermissions.service.js')
      ]);
      const canManageCatalog = await canManageSharedCatalog().catch(() => false);
      renderCompendium(host, { canManageCatalog });
      loaded = true;
      if (canManageCatalog) {
        const manage = document.createElement('a');
        manage.className = 'cb__ghost compendium-manage-link';
        manage.href = '#/dnd-catalog';
        manage.textContent = 'Gestione catalogo';
        manage.addEventListener('click', () => dialog.close());
        dialog.querySelector('.sheet-modal-actions')?.append(manage);
      }
    } catch (error) {
      console.error('Errore apertura compendio', error);
      host.textContent = 'Impossibile aprire il compendio. Chiudi e riapri per riprovare.';
    } finally {
      hideLoader();
      loading = false;
    }
  };
  shortcut.addEventListener('click', dialog.loadShortcut);
}
