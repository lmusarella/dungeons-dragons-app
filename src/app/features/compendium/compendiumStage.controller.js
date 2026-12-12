import { setStageView } from '../../core/shell/stage.controller.js';
import { setFooterLoading } from '../../core/shell/footer.controller.js';

let rendered = false;

/** Loads the compendium once into the sliding pane, then slides to it. */
export async function showCompendiumView() {
  const pane = document.querySelector('[data-compendium-stage]');
  if (!pane) return;
  if (!rendered) {
    setFooterLoading(true);
    try {
      const [{ renderCompendium }, { canManageSharedCatalog }] = await Promise.all([
        import('./index.js'),
        import('../library/services/catalogPermissions.service.js')
      ]);
      const host = document.createElement('div');
      host.className = 'app-compendium__host sheet-compendium-host';
      pane.replaceChildren(host);
      renderCompendium(host);
      rendered = true;
      if (await canManageSharedCatalog().catch(() => false)) {
        const manage = document.createElement('a');
        manage.className = 'cb__ghost compendium-manage-link';
        manage.href = '#/dnd-catalog';
        manage.textContent = 'Gestione catalogo';
        host.prepend(manage);
        pane.classList.add('has-manage');
      }
    } catch (error) {
      console.error('Errore apertura compendio', error);
      pane.textContent = 'Impossibile aprire il compendio. Riprova.';
      return;
    } finally {
      setFooterLoading(false);
    }
  }
  setStageView('compendium');
}
