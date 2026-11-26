import { showShortcutLoader, tabShortcutViews } from '../shared/shortcutUi.js';

export const journalShortcut = {
  key: 'journal', icon: '☷', title: 'Diario', hint: 'Appunti e sessioni'
};

export async function renderJournal(...args) {
  const controller = await import('./journal.controller.js');
  return controller.renderJournal(...args);
}

function polishJournalShortcut(host) {
  const entries = host.querySelector('.journal-section-card--entries');
  const files = host.querySelector('.journal-section-card--files');
  if (!entries || !files) return;
  const pages = document.createElement('div');
  pages.className = 'shortcut-view-pages';
  pages.append(entries, files);
  host.replaceChildren(pages);
  tabShortcutViews(host, [
    { key: 'entries', label: 'Appunti', node: entries },
    { key: 'files', label: 'File di sessione', node: files }
  ], 'Sezioni diario');
}

export function mountJournalShortcut(addPanel, configuration = {}) {
  const host = document.createElement('section');
  host.className = 'sheet-journal-host';
  host.dataset.shortcutKind = 'journal';
  const shortcut = addPanel(host, journalShortcut.icon, journalShortcut.title, journalShortcut.hint);
  const dialog = host.closest('dialog');
  dialog.classList.add('sheet-detail--catalog', 'sheet-detail--journal');
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'icon-button';
  add.textContent = '+';
  add.disabled = true;
  add.setAttribute('aria-label', 'Nuovo appunto');
  host.updateShortcutAction = (key) => {
    add.setAttribute('aria-label', key === 'files' ? 'Carica file sessione' : 'Nuovo appunto');
    const selector = key === 'files' ? '[data-upload-session-file]' : '[data-add-entry]';
    add.disabled = Boolean(host.querySelector(selector)?.disabled);
  };
  add.addEventListener('click', () => {
    const selector = host.dataset.shortcutView === 'files' ? '[data-upload-session-file]' : '[data-add-entry]';
    host.querySelector(selector)?.click();
  });
  dialog.querySelector('.sheet-modal-actions').append(add);
  host.polishShortcut = () => polishJournalShortcut(host);
  let loading = false;
  dialog.loadShortcut = async () => {
    if (loading) return;
    loading = true;
    add.disabled = true;
    const hideLoader = showShortcutLoader(host, 'Caricamento diario');
    try {
      await renderJournal(host);
      add.disabled = false;
      host.updateShortcutAction(host.dataset.shortcutView);
    } catch (error) {
      console.error('Errore caricamento shortcut', error);
      host.textContent = 'Caricamento non riuscito. Chiudi e riapri per riprovare.';
    } finally {
      hideLoader();
      loading = false;
    }
  };
  shortcut.addEventListener('click', dialog.loadShortcut);
  dialog.addEventListener('close', () => {
    if (host.dataset.shortcutChanged !== 'true') return;
    delete host.dataset.shortcutChanged;
    configuration.onRefresh?.();
  }, { signal: dialog._sheetEvents.signal });
}

export * from './journalApi.js';
