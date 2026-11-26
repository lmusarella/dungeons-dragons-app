import { showShortcutLoader, tabShortcutViews } from '../shared/shortcutUi.js';

export const inventoryShortcut = {
  key: 'inventory', icon: '◇', title: 'Inventario', hint: 'Zaino, oggetti e monete'
};

export async function renderInventory(...args) {
  const controller = await import('./inventory.controller.js');
  return controller.renderInventory(...args);
}

function polishInventoryShortcut(host, { offline = false, wallet: balance = null } = {}) {
  const main = host.querySelector('.inventory-main');
  const wallet = host.querySelector('.inventory-wallet');
  const transactions = host.querySelector('.inventory-side-card--transactions');
  if (!main || !wallet || !transactions) return;
  wallet.querySelector('[data-edit-wallet]')?.remove();
  wallet.querySelector('.eyebrow')?.remove();
  const walletActions = document.createElement('div');
  walletActions.className = 'coin-workspace-actions';
  const actionButtons = new Map();
  [['pay', '↑', 'Paga'], ['receive', '↓', 'Ricevi']].forEach(([direction, icon, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `coin-workspace-action coin-workspace-action--${direction}`;
    button.dataset.moneyAction = direction;
    button.innerHTML = `<span aria-hidden="true">${icon}</span><strong>${label}</strong>`;
    button.disabled = offline || (direction === 'pay' && !['pp', 'gp', 'sp', 'cp'].some((coin) => Number(balance?.[coin] || 0) > 0));
    actionButtons.set(direction, button);
  });
  const exchange = transactions.querySelector('[data-exchange-coins]');
  if (exchange) {
    exchange.className = 'ghost-button coin-exchange-button';
    exchange.textContent = '⇄ Scambia monete';
    exchange.disabled = offline;
  }
  walletActions.append(actionButtons.get('pay'));
  if (exchange) walletActions.append(exchange);
  walletActions.append(actionButtons.get('receive'));
  wallet.querySelector('.inventory-side-card__header')?.append(walletActions);
  transactions.querySelector('.inventory-side-card__header')?.remove();

  const moneyPage = document.createElement('section');
  moneyPage.className = 'inventory-money-workspace';
  moneyPage.append(wallet, transactions);
  const pages = document.createElement('div');
  pages.className = 'shortcut-view-pages';
  pages.append(main, moneyPage);
  host.replaceChildren(pages);
  tabShortcutViews(host, [
    { key: 'items', label: 'Oggetti', node: main },
    { key: 'coins', label: 'Monete', node: moneyPage }
  ], 'Sezioni inventario');
}

export function mountInventoryShortcut(addPanel, configuration = {}) {
  const host = document.createElement('section');
  host.className = 'sheet-inventory-host';
  host.dataset.inventoryShortcut = '';
  const shortcut = addPanel(host, inventoryShortcut.icon, inventoryShortcut.title, inventoryShortcut.hint);
  const dialog = host.closest('dialog');
  dialog.classList.add('sheet-detail--inventory', 'sheet-detail--catalog');
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'ghost-button inventory-shortcut-add-action';
  add.disabled = true;
  add.textContent = '+ Aggiungi oggetti';
  add.setAttribute('aria-label', 'Aggiungi oggetti');
  host.polishShortcut = (options) => polishInventoryShortcut(host, options);
  host.updateShortcutAction = (key) => { add.hidden = key !== 'items'; };
  add.addEventListener('click', () => host.querySelector('[data-add-item]')?.click());
  dialog.querySelector('.sheet-modal-actions').append(add);
  let loading = false;
  dialog.loadInventory = async () => {
    if (loading) return;
    loading = true;
    const hideLoader = showShortcutLoader(host, 'Caricamento inventario');
    try {
      await renderInventory(host);
      add.disabled = false;
    } catch {
      host.textContent = 'Impossibile caricare l’inventario. Chiudi e riapri per riprovare.';
    } finally {
      hideLoader();
      loading = false;
    }
  };
  shortcut.addEventListener('click', dialog.loadInventory);
  dialog.addEventListener('close', () => {
    if (host.dataset.shortcutChanged !== 'true') return;
    delete host.dataset.shortcutChanged;
    configuration.onRefresh?.();
  }, { signal: dialog._sheetEvents.signal });
}

export * from './inventoryApi.js';
export * from './wallet/index.js';
export * from './equipment/index.js';
