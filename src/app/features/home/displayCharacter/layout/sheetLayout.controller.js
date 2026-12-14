import { SHEET_PULL_THRESHOLD } from './sheetLayout.constants.js';
import { bindPullToRefresh } from '../../../../shared/ui/pullToRefresh.js';
import { embeddedHomePanelShortcuts } from '../../shortcuts/registry.js';
import { mountInventoryShortcut, mountWalletShortcut } from '../../shortcuts/inventory/index.js';
import { mountFamiliarsShortcut } from '../../shortcuts/familiars/index.js';
import { mountJournalShortcut } from '../../shortcuts/journal/index.js';
import { mountCompendiumShortcut } from '../../shortcuts/compendium/index.js';
import { mountDungeonShortcut } from '../../shortcuts/dungeon/index.js';
import { polishEquipmentCards } from '../../shortcuts/inventory/itemDetail.controller.js';
import { installSavingThrowFilters } from '../../shortcuts/savingThrows/filters.js';
import { installSkillRankFilters, mergeSkillRolls } from '../../shortcuts/skills/filters.js';
import { installResourceFilters } from '../../shortcuts/shared/catalogFilters.js';
import { prepareCatalogLayout } from './catalogLayout.view.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';

const retainedDialogs = new WeakMap();
const shortcutKeyByTitle = Object.freeze({
  Attacchi: 'attacks',
  'Tiri Abilità': 'skills',
  'Tiri salvezza': 'saves',
  'Abilità & Poteri': 'resources',
  Inventario: 'inventory',
  'Famigli & Evocazioni': 'companions',
  Diario: 'journal',
  Incantesimi: 'spells',
  Monete: 'wallet',
  Compendio: 'compendium',
  'Cerca Dungeon': 'dungeon'
});

// `Element.moveBefore()` only guarantees an atomic, state-preserving move for
// hierarchies accepted by the browser. In particular, moving an open dialog
// between the document body and a freshly rendered layout can throw a
// HierarchyRequestError and leave the dashboard half rebuilt. Cross-parent
// transfers do not need to preserve state here: renderHome captures the panel
// context before rebuilding it and restores it afterwards.
export function relocateSheetNode(parent, node) {
  if (!parent || !node || parent === node || node.contains?.(parent)) return false;

  if (node.parentElement === parent) {
    if (!node.nextSibling) return true;
    try {
      if (typeof parent.moveBefore === 'function') parent.moveBefore(node, null);
      else parent.append(node);
      return true;
    } catch (error) {
      console.warn('Riordino del pannello non riuscito, uso il fallback DOM', error);
    }
  }

  try {
    // An open modal dialog belongs to the top layer. Remove that transient
    // state before adopting it into another hierarchy; restoreSheetPanel will
    // reopen the same panel after the new layout has been mounted.
    if (node.open || node.matches?.('dialog[open]')) {
      node.removeAttribute?.('open');
    }
    parent.append(node);
    return true;
  } catch (error) {
    console.error('Spostamento del pannello non riuscito', error);
    return false;
  }
}

function installSheetPullToRefresh(scroller, onRefresh) {
  if (!scroller) return;
  const indicator = document.createElement('div');
  indicator.className = 'sheet-pull-refresh';
  indicator.setAttribute('aria-hidden', 'true');
  indicator.innerHTML = '<span>↻</span><strong>Trascina per aggiornare</strong>';
  scroller.prepend(indicator);
  bindPullToRefresh(scroller, {
    threshold: SHEET_PULL_THRESHOLD,
    isAtStart: () => scroller.scrollTop <= 0 && window.scrollY <= 0 && document.documentElement.scrollTop <= 0,
    canStart: () => !document.querySelector('#dice-overlay:not([hidden])') && !document.querySelector('dialog[open]'),
    onPull: (distance) => {
      if (distance === 0) scroller.style.removeProperty('--sheet-pull-distance');
      else scroller.style.setProperty('--sheet-pull-distance', `${Math.min(72, distance * .45)}px`);
      indicator.classList.toggle('is-visible', distance > 12);
      indicator.classList.toggle('is-ready', distance >= SHEET_PULL_THRESHOLD);
    },
    onRefresh: () => onRefresh?.()
  });
}

export function retainOpenSheetPanel(container) {
  const dialog = container.querySelector('dialog.sheet-detail[open]');
  if (!dialog) return;
  if (relocateSheetNode(document.body, dialog)) retainedDialogs.set(container, dialog);
}
// Move the original nodes so their controls and subsequent event bindings survive.
export function mountTabletLayout(container, configuration = {}) {
  const layout = container.querySelector('.home-layout');
  if (!layout?.querySelector('.character-overview, .concept-dashboard')) return;
  if (layout.dataset.tabletLayoutMounted === 'true') return;
  layout.dataset.tabletLayoutMounted = 'true';
  layout.classList.add('sheet-dashboard');
  mergeSkillRolls(layout);
  const shortcutButtons = document.createDocumentFragment();
  function addPanel(node, icon, title, hint, shortcutKey = '', { characterScoped = true } = {}) {
    if (!node) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sheet-shortcut';
    button.dataset.sheetShortcut = shortcutKey || shortcutKeyByTitle[title] || 'generic';
    button.innerHTML = `<span aria-hidden="true">${icon}</span><strong>${title}</strong><small>${hint}</small>`;
    const panelIdentifier = node.matches('.home-feature-panel--spells') ? 'Lancia incantesimi' : title;
    const retained = retainedDialogs.get(container);
    const canReuseRetained = retained?.dataset.sheetPanel === panelIdentifier
      && retained !== layout
      && !retained.contains?.(layout);
    const dialog = canReuseRetained ? retained : document.createElement('dialog');
    if (canReuseRetained) retainedDialogs.delete(container);
    const characterName = String(configuration.characterName || '').trim();
    const dialogTitle = characterName && characterScoped ? `${title} di ${characterName}` : title;
    dialog._sheetEvents?.abort();
    const events = new AbortController();
    dialog._sheetEvents = events;
    dialog.replaceChildren();
    dialog.className = 'modal-card modal-card--wide sheet-detail ui-modal ui-modal--lg';
    dialog.setAttribute('aria-label', dialogTitle);
    dialog.dataset.sheetPanel = panelIdentifier;
    dialog.presentForm = options => presentSheetDetail(dialog, options);
    if (node.matches('.home-feature-panel--skills, .home-feature-panel--saves, .home-feature-panel--special-skills')) {
      dialog.classList.add('sheet-detail--rolls');
      node.classList.add('sheet-roll-options');
    }
    if (node.matches('.home-feature-panel--attacks, .home-feature-panel--resources, .home-feature-panel--spells')) {
      dialog.classList.add('sheet-detail--catalog');
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cb__ghost sheet-detail-close ui-button';
    close.textContent = 'Chiudi ×';
    close.addEventListener('click', () => { delete dialog.dataset.resumePanel; delete dialog.dataset.resourceId; dialog.close(); }, { signal: events.signal });
    dialog.addEventListener('cancel', () => { delete dialog.dataset.resumePanel; }, { signal: events.signal });
    const header = document.createElement('header');
    header.className = 'modal-header ui-modal__header';
    const heading = document.createElement('h2');
    heading.className = 'modal-title ui-modal__title';
    heading.textContent = dialogTitle;
    const navigation = document.createElement('div');
    navigation.className = 'sheet-modal-navigation';
    const headerActions = document.createElement('div');
    headerActions.className = 'sheet-modal-actions';
    const originalHeader = node.querySelector(':scope > .card-header');
    if (originalHeader) {
      const tools = originalHeader.querySelector('.actions');
      if (tools) headerActions.append(...tools.children);
      originalHeader.querySelectorAll(':scope > button').forEach(control => headerActions.append(control));
      const summary = originalHeader.querySelector('.equipment-summary');
      if (summary) node.prepend(summary);
      originalHeader.remove();
    }
    if (['Attacchi', 'Tiri Abilità', 'Tiri salvezza'].includes(title)) {
      if (title === 'Attacchi' && configuration.onConfigureAttack) {
        const configure = document.createElement('button');
        configure.type = 'button';
        configure.className = 'cb__ghost attack-configure-button';
        configure.textContent = 'Configura attacco';
        configure.addEventListener('click', () => configuration.onConfigureAttack());
        headerActions.append(configure);
      } else if (title === 'Tiri Abilità' && configuration.onAddRoll) {
        const add = document.createElement('button'); add.type = 'button'; add.className = 'cb__ghost skill-special-add-button'; add.textContent = 'Aggiungi abilità speciale';
        add.setAttribute('aria-label', 'Aggiungi abilità speciale');
        add.addEventListener('click', () => configuration.onAddRoll('skill'));
        headerActions.append(add);
      }
    }
    const footer = document.createElement('footer');
    footer.className = 'modal-footer sheet-view-footer ui-modal__footer';
    close.textContent = 'Chiudi';
    footer.append(close);
    header.append(navigation, heading, headerActions);
    // Top-right "X": closes the whole shortcut, including every view stacked under the current one.
    const closeAll = document.createElement('button');
    closeAll.type = 'button';
    closeAll.className = 'sheet-detail-x';
    closeAll.setAttribute('aria-label', 'Chiudi la shortcut');
    closeAll.title = 'Chiudi tutto';
    closeAll.textContent = '×';
    closeAll.addEventListener('click', () => { delete dialog.dataset.resumePanel; delete dialog.dataset.resourceId; dialog.close(); }, { signal: events.signal });
    header.append(closeAll);
    node.classList.add('sheet-modal-content');
    const body = document.createElement('div');
    body.className = 'modal-body ui-modal__body';
    body.append(node);
    dialog.append(header, body, footer);
    prepareCatalogLayout(dialog);
    dialog.querySelectorAll('[data-custom-attack-preview]').forEach(control => control.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const index = Number(control.dataset.customAttackPreview);
      if (Number.isInteger(index)) configuration.onOpenAttack?.(index);
    }));
    polishEquipmentCards(node);
    installResourceFilters(dialog);
    if (title === 'Tiri Abilità') installSkillRankFilters(node, configuration.proficiencyBonus, configuration.abilityModifiers);
    if (title === 'Tiri salvezza') installSavingThrowFilters(node, configuration.proficiencyBonus, configuration.abilityModifiers);
    relocateSheetNode(layout, dialog);
    button.addEventListener('click', () => { delete dialog.dataset.resumePanel; button.classList.add('is-active'); dialog.showModal(); });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      button.classList.remove('is-active');
      window.setTimeout(() => {
        delete dialog.dataset.shortcutView;
        delete dialog.dataset.resourceId;
        dialog.querySelectorAll('[data-shortcut-view], [data-shortcut-kind], [data-inventory-shortcut]').forEach((host) => {
          delete host.dataset.shortcutView;
        });
        dialog.querySelectorAll('.shortcut-view-tabs').forEach((tabs) => {
          tabs.querySelector('[role="tab"]')?.click();
        });
        [dialog, ...dialog.querySelectorAll('*')].forEach((node) => {
          if (node.scrollTop) node.scrollTop = 0;
          if (node.scrollLeft) node.scrollLeft = 0;
        });
      }, 0);
    }, { signal: events.signal });
    shortcutButtons.append(button);
    return button;
  }
  embeddedHomePanelShortcuts.forEach(({ key, panelSelector, icon, title, hint }) => {
    addPanel(layout.querySelector(panelSelector), icon, title, hint, key);
  });
  layout.querySelector('[data-home-shortcut-sources]')?.remove();
  const spellPanel = layout.querySelector('.home-feature-panel--spells');
  const spellDialog = spellPanel?.closest('dialog');
  const addSpellControl = spellDialog?.querySelector('[data-add-spell]');
  const prepareControl = spellDialog?.querySelector('[data-open-prepared-spells]');
  if (addSpellControl) {
    addSpellControl.classList.add('sheet-spell-action', 'sheet-spell-action--add');
    addSpellControl.setAttribute('aria-label', 'Aggiungi incantesimi');
    addSpellControl.innerHTML = '<span aria-hidden="true">+</span><span>Aggiungi incantesimi</span>';
  }
  if (prepareControl) {
    prepareControl.classList.add('sheet-spell-action', 'sheet-spell-action--prepare');
    prepareControl.innerHTML = '<span aria-hidden="true">📖</span><span>Prepara incantesimi</span>';
  }
  const resourcePanel = layout.querySelector('.home-feature-panel--resources');
  const resourceDialog = resourcePanel?.closest('dialog');
  const addResourceControl = resourceDialog?.querySelector('[data-add-resource]');
  if (addResourceControl) {
    addResourceControl.classList.add('sheet-resource-action', 'sheet-resource-action--add');
    addResourceControl.setAttribute('aria-label', 'Aggiungi abilità');
    addResourceControl.innerHTML = '<span aria-hidden="true">+</span><span>Aggiungi Abilità</span>';
  }
  mountInventoryShortcut(addPanel, configuration);
  mountFamiliarsShortcut(addPanel, configuration);
  mountJournalShortcut(addPanel, configuration);
  mountWalletShortcut(addPanel, configuration);
  mountCompendiumShortcut(addPanel, configuration);
  mountDungeonShortcut(addPanel, configuration);
  const unusedRetainedDialog = retainedDialogs.get(container);
  if (unusedRetainedDialog) {
    retainedDialogs.delete(container);
    unusedRetainedDialog.remove?.();
  }
  const leftRail = document.createElement('nav');
  leftRail.className = 'sheet-shortcuts sheet-shortcuts--left';
  leftRail.setAttribute('aria-label', 'Scorciatoie della scheda');
  leftRail.append(shortcutButtons);
  layout.prepend(leftRail);
  installSheetPullToRefresh(layout, configuration.onRefresh);
}

export function openSheetPanel(container, panelName) {
  const dialog = [...(container?.querySelectorAll('dialog[data-sheet-panel]') || [])]
    .find((entry) => entry.dataset.sheetPanel === panelName);
  if (!dialog || dialog.open) return false;
  delete dialog.dataset.resumePanel;
  dialog.showModal();
  void (dialog.loadShortcut || dialog.loadInventory)?.();
  return true;
}

export function captureSheetPanel(container) {
  const dialog = [...container.querySelectorAll('dialog[data-sheet-panel]')]
    .find(entry => entry.open || entry.dataset.resumePanel === 'true');
  if (!dialog) return null;
  return {
    panel: dialog.dataset.sheetPanel,
    ...(dialog.dataset.activeCategory !== undefined ? { category: dialog.dataset.activeCategory } : {}),
    ...(dialog.dataset.actionFilter !== undefined ? { actionFilter: dialog.dataset.actionFilter } : {}),
    ...(dialog.dataset.resourceKindFilter !== undefined ? { resourceKind: dialog.dataset.resourceKindFilter } : {}),
    ...(dialog.dataset.spellTraitFilters !== undefined ? { spellTraits: dialog.dataset.spellTraitFilters } : {}),
    ...(dialog.dataset.spellLevelFilter !== undefined ? { spellLevel: dialog.dataset.spellLevelFilter } : {}),
    shortcutView: dialog.dataset.shortcutView,
    resourceId: dialog.dataset.resourceId,
    scroll: dialog.querySelector('.modal-body')?.scrollTop || 0,
    expanded: [...dialog.querySelectorAll('details')].map(entry => entry.open)
  };
}

export function restoreSheetPanel(container, context) {
  if (!context) return;
  const dialog = [...container.querySelectorAll('dialog[data-sheet-panel]')]
    .find(entry => entry.dataset.sheetPanel === context.panel);
  if (!dialog) return;
  dialog.querySelectorAll('details').forEach((entry, index) => {
    if (context.expanded[index] !== undefined) entry.open = context.expanded[index];
  });
  if (context.category !== undefined) [...dialog.querySelectorAll('[data-catalog-category]')].find(tab => tab.dataset.catalogCategory === context.category)?.click();
  if (context.actionFilter !== undefined) dialog.applyActionFilter?.(context.actionFilter);
  if (context.resourceKind !== undefined) dialog.applyResourceKindFilter?.(context.resourceKind);
  if (context.spellTraits !== undefined) dialog.applySpellTraitFilters?.(context.spellTraits);
  if (context.spellLevel !== undefined) dialog.applySpellLevelFilter?.(context.spellLevel);
  if (context.shortcutView !== undefined) {
    const host = dialog.querySelector('[data-shortcut-kind], [data-inventory-shortcut]');
    if (host) host.dataset.shortcutView = context.shortcutView;
  }
  if (!dialog.open) dialog.showModal();
  void (dialog.loadShortcut || dialog.loadInventory)?.();
  const resource = context.resourceId && [...dialog.querySelectorAll('[data-resource-card]')]
    .find(entry => entry.dataset.resourceCard === context.resourceId);
  // Deleted resources return to the refreshed list.
  resource?.click();
  dialog.querySelector('.modal-body').scrollTop = context.scroll;
}
