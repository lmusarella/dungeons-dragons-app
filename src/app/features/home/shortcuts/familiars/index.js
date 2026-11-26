import { showShortcutLoader } from '../shared/shortcutUi.js';

export const familiarsShortcut = {
  key: 'familiars', icon: '♞', title: 'Famigli & Evocazioni', hint: 'Alleati e creature'
};

export async function renderFamiliars(...args) {
  const controller = await import('./familiars.controller.js');
  return controller.renderFamiliars(...args);
}

function polishFamiliarsShortcut(host) {
  const layout = host.querySelector('.familiars-layout');
  const roster = host.querySelector('.familiars-quick-panel');
  const detailArea = host.querySelector('.familiars-detail-area');
  const hasCompanions = Boolean(roster && detailArea?.querySelector('[data-familiar-panel]'));
  const showsDetail = hasCompanions && host.dataset.familiarDetailOpen === 'true';
  const footer = host.closest('dialog')?.querySelector(':scope > .sheet-view-footer');
  layout?.classList.add('companion-shortcut-layout');
  layout?.classList.toggle('is-choosing-companion', hasCompanions && !showsDetail);
  layout?.classList.toggle('is-viewing-companion', showsDetail);
  roster?.classList.add('companion-roster');
  if (roster) roster.hidden = showsDetail;
  if (detailArea && hasCompanions) detailArea.hidden = !showsDetail;
  let back = footer?.querySelector('[data-familiar-list-back]');
  if (footer && !back) {
    back = document.createElement('button');
    back.type = 'button';
    back.className = 'ghost-button sheet-detail-back';
    back.dataset.familiarListBack = '';
    back.textContent = '‹ Indietro';
    back.addEventListener('click', () => {
      delete host.dataset.familiarDetailOpen;
      host.querySelectorAll('[data-select-companion]').forEach((card) => {
        card.classList.remove('is-active');
        card.setAttribute('aria-pressed', 'false');
      });
      polishFamiliarsShortcut(host);
    });
    footer.prepend(back);
  }
  if (back) back.hidden = !showsDetail;
  host.querySelectorAll('[data-toggle-familiar-sheet]').forEach((toggle) => {
    const identity = document.createElement('div');
    identity.className = 'familiar-sheet__identity';
    identity.append(...toggle.children);
    toggle.replaceWith(identity);
  });
  host.querySelectorAll('.familiar-sheet__header').forEach((header) => header.classList.add('companion-sheet-hero'));
  host.querySelectorAll('[data-familiar-content]').forEach((dashboard) => {
    const sections = ['abilities', 'operations', 'combat', 'attacks']
      .map((name) => dashboard.querySelector(`.familiar-detail-panel--${name}`));
    if (sections.some((section) => !section)) return;
    const overview = document.createElement('div');
    overview.className = 'companion-shortcut-overview';
    overview.append(...sections);
    dashboard.replaceChildren(overview);
  });
}

export function mountFamiliarsShortcut(addPanel, configuration = {}) {
  const host = document.createElement('section');
  host.className = 'sheet-familiars-host';
  host.dataset.shortcutKind = 'familiars';
  const shortcut = addPanel(host, familiarsShortcut.icon, familiarsShortcut.title, familiarsShortcut.hint);
  const dialog = host.closest('dialog');
  dialog.classList.add('sheet-detail--catalog', 'sheet-detail--familiars');
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'icon-button';
  add.textContent = '+';
  add.hidden = true;
  add.disabled = true;
  add.setAttribute('aria-label', 'Nuovo famiglio o evocazione');
  dialog.querySelector('.sheet-modal-actions').append(add);
  host.polishShortcut = () => polishFamiliarsShortcut(host);
  let loading = false;
  dialog.loadShortcut = async () => {
    if (loading) return;
    loading = true;
    const hideLoader = showShortcutLoader(host, 'Caricamento famigli & evocazioni');
    try {
      await renderFamiliars(host);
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
    delete host.dataset.familiarDetailOpen;
    delete host.dataset.selectedCompanion;
    if (host.dataset.shortcutChanged !== 'true') return;
    delete host.dataset.shortcutChanged;
    configuration.onRefresh?.();
  }, { signal: dialog._sheetEvents.signal });
}

export * from './api.js';
