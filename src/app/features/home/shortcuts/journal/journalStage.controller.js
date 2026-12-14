import { setStageView } from '../../../../core/shell/stage.controller.js';
import { setFooterLoading } from '../../../../core/shell/footer.controller.js';
import { getState, normalizeCharacterId } from '../../../../core/state/state.js';
import { setGlobalLoading } from '../../../../shared/ui/components.js';

let pendingRender = null;
let pendingCharacterId = null;

/** Renders once per active character; revisiting the pane reuses the already loaded journal. */
export async function showJournalView() {
  const pane = document.querySelector('[data-journal-stage]');
  if (!pane) return;
  const characterId = normalizeCharacterId(getState().activeCharacterId);
  const cachedHost = pane.querySelector('.app-journal__host');
  if (cachedHost?.dataset.journalCharacterId === characterId && cachedHost.dataset.journalLoaded === 'true') {
    setStageView('journal');
    return;
  }
  if (pendingRender && pendingCharacterId === characterId) {
    await pendingRender;
    if (pane.querySelector('.app-journal__host')?.dataset.journalLoaded === 'true') setStageView('journal');
    return;
  }

  setFooterLoading(true);
  setGlobalLoading(true, { page: true });
  pendingCharacterId = characterId;
  pendingRender = (async () => {
    const { renderJournal } = await import('./index.js');
    const host = document.createElement('section');
    host.className = 'app-journal__host sheet-journal-host';
    host.dataset.shortcutKind = 'journal';
    host.dataset.journalCharacterId = characterId || '';
    pane.replaceChildren(host);
    await renderJournal(host);
    host.dataset.journalLoaded = 'true';
  })();
  try {
    await pendingRender;
    setStageView('journal');
  } catch (error) {
    console.error('Errore apertura diario', error);
    pane.textContent = 'Impossibile aprire il diario. Riprova.';
  } finally {
    pendingRender = null;
    pendingCharacterId = null;
    setGlobalLoading(false, { page: true });
    setFooterLoading(false);
  }
}
