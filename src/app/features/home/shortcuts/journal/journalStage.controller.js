import { setStageView } from '../../../../core/shell/stage.controller.js';
import { setFooterLoading } from '../../../../core/shell/footer.controller.js';

/** Renders the journal into its sliding pane (fresh each time, so it follows the active character) and slides to it. */
export async function showJournalView() {
  const pane = document.querySelector('[data-journal-stage]');
  if (!pane) return;
  setFooterLoading(true);
  try {
    const { renderJournal } = await import('./index.js');
    const host = document.createElement('section');
    host.className = 'app-journal__host sheet-journal-host';
    host.dataset.shortcutKind = 'journal';
    pane.replaceChildren(host);
    await renderJournal(host);
  } catch (error) {
    console.error('Errore apertura diario', error);
    pane.textContent = 'Impossibile aprire il diario. Riprova.';
    return;
  } finally {
    setFooterLoading(false);
  }
  setStageView('journal');
}
