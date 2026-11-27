// Sposta i renderer esistenti fra viste senza ricreare i nodi o perdere i listener.
export function tabShortcutViews(host, views, label) {
  const tabs = document.createElement('div');
  tabs.className = 'catalog-tabs shortcut-view-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', label);
  const active = views.some((view) => view.key === host.dataset.shortcutView)
    ? host.dataset.shortcutView
    : views[0].key;
  views.forEach((view, index) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = view.label;
    tab.setAttribute('role', 'tab');
    const prefix = host.dataset.shortcutKind || 'inventory';
    tab.id = `${prefix}-tab-${view.key}`;
    view.node.id = `${prefix}-view-${view.key}`;
    tab.setAttribute('aria-controls', view.node.id);
    view.node.setAttribute('role', 'tabpanel');
    view.node.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => {
      host.dataset.shortcutView = view.key;
      const dialog = host.closest('dialog');
      if (dialog) dialog.dataset.shortcutView = view.key;
      views.forEach((entry) => { entry.node.hidden = entry.key !== view.key; });
      [...tabs.children].forEach((button) => {
        const selected = button === tab;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
      });
      host.updateShortcutAction?.(view.key);
    });
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? views.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length;
      tabs.children[next].click();
      tabs.children[next].focus();
    });
    tabs.append(tab);
  });
  host.prepend(tabs);
  tabs.children[views.findIndex((view) => view.key === active)].click();
}

export function showShortcutLoader(host, label = 'Caricamento contenuti') {
  const loadingSurface = host.closest('.modal-body') || host;
  loadingSurface.querySelector(':scope > .shortcut-context-loader')?.remove();
  const loader = document.createElement('div');
  loader.className = 'shortcut-context-loader';
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-live', 'polite');
  loader.innerHTML = `<span class="shortcut-context-loader__spinner" aria-hidden="true"></span><span><strong>${label}</strong><small>Sto preparando i dati della scheda…</small></span>`;
  loadingSurface.classList.add('is-context-loading');
  loadingSurface.append(loader);
  return () => {
    loader.classList.add('is-leaving');
    window.setTimeout(() => {
      loader.remove();
      if (!loadingSurface.querySelector(':scope > .shortcut-context-loader')) {
        loadingSurface.classList.remove('is-context-loading');
      }
    }, 140);
  };
}

export function bindShortcutRefreshOnClose(dialog, host, onRefresh, onClose) {
  dialog.addEventListener('close', () => {
    onClose?.();
    if (host.dataset.shortcutChanged !== 'true') return;
    delete host.dataset.shortcutChanged;
    onRefresh?.();
  }, { signal: dialog._sheetEvents.signal });
}

export { ABILITY_FILTER_OPTIONS } from './constants.js';

export function createProficiencyCard(proficiencyBonus) {
  const card = document.createElement('div');
  card.className = 'skill-filter-proficiency';
  card.innerHTML = `<small>Bonus competenza</small><strong>${proficiencyBonus}</strong>`;
  return card;
}
