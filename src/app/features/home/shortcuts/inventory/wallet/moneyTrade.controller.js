import { attachNumberStepper, openFormModal } from '../../../../../shared/ui/components.js';
import { addSharedItemsToInventory, openSharedItemPicker } from '../catalogPicker.js';
import { deleteItem, updateItem } from '../services/inventory.repository.js';
import { buildInventoryTradePicker, buildMoneyTradeEntry, MONEY_TRADE_MODES } from './moneyTrade.view.js';

const clampQuantity = (value, max) => Math.min(max, Math.max(1, Math.trunc(Number(value)) || 1));
const ownedQuantity = (item) => Math.max(1, Number(item?.qty) || 1);

async function pickInventoryItems(items, selection) {
  const content = document.createElement('div');
  content.innerHTML = buildInventoryTradePicker(items, selection);
  const data = await openFormModal({
    title: MONEY_TRADE_MODES.sell.title,
    submitLabel: 'Associa selezionati',
    cardClass: ['modal-card--wide', 'modal-card--scrollable'],
    content,
    onOpen: ({ fieldsEl }) => {
      fieldsEl?.querySelectorAll('input.money-trade__quantity').forEach((input) => attachNumberStepper(input, { min: 1 }));
      const search = fieldsEl?.querySelector('[data-money-trade-search]');
      const filter = () => {
        const term = search.value.trim().toLowerCase();
        fieldsEl.querySelectorAll('[data-money-trade-row]').forEach((row) => { row.hidden = Boolean(term) && !row.dataset.searchValue.includes(term); });
      };
      search?.addEventListener('input', filter);
      return () => search?.removeEventListener('input', filter);
    }
  });
  if (!data) return null;
  const chosen = new Map();
  data.getAll('trade_item').forEach((id) => {
    const item = items.find((entry) => String(entry.id) === String(id));
    if (item) chosen.set(String(item.id), { item, quantity: clampQuantity(data.get(`trade_qty_${item.id}`), ownedQuantity(item)) });
  });
  return chosen;
}

/**
 * Lets the payment/collection form associate inventory changes with the money movement:
 * purchases pick items from the shared archive, sales pick items the character already owns.
 */
export function bindMoneyTrade(root, { direction, items = [] } = {}) {
  const section = root?.querySelector('[data-money-trade]');
  const mode = direction === 'pay' ? MONEY_TRADE_MODES.buy : MONEY_TRADE_MODES.sell;
  const isBuying = mode === MONEY_TRADE_MODES.buy;
  const selection = new Map();
  if (!section) return { getSelection: () => null };
  const list = section.querySelector('[data-money-trade-list]');
  const addButton = section.querySelector('[data-money-trade-add]');
  section.querySelector('[data-money-trade-title]').textContent = mode.title;
  section.querySelector('[data-money-trade-hint]').textContent = mode.hint;
  addButton.textContent = mode.action;

  const isActive = () => root.querySelector('input[name="reason_preset"]:checked')?.value === mode.preset;
  const render = () => {
    section.hidden = !isActive();
    list.innerHTML = [...selection].map(([key, { item, quantity }]) => buildMoneyTradeEntry({
      key, item, quantity, max: isBuying ? 0 : ownedQuantity(item)
    })).join('');
    list.querySelectorAll('[data-money-trade-quantity]').forEach((input) => attachNumberStepper(input, { min: 1 }));
  };

  root.addEventListener('change', (event) => {
    if (event.target.matches('input[name="reason_preset"]')) render();
  });
  list.addEventListener('input', (event) => {
    const input = event.target.closest('[data-money-trade-quantity]');
    const entry = input && selection.get(input.closest('[data-money-trade-entry]').dataset.moneyTradeEntry);
    if (entry) entry.quantity = clampQuantity(input.value, isBuying ? 999 : ownedQuantity(entry.item));
  });
  list.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-money-trade-remove]');
    if (!remove) return;
    selection.delete(remove.closest('[data-money-trade-entry]').dataset.moneyTradeEntry);
    render();
  });
  addButton.addEventListener('click', async () => {
    addButton.disabled = true;
    try {
      if (isBuying) {
        const picked = await openSharedItemPicker({ title: mode.title, allowQuantities: true, shortcutSize: true });
        picked.forEach((item) => selection.set(String(item.id), { item, quantity: clampQuantity(item.selected_quantity, 999) }));
      } else {
        const chosen = await pickInventoryItems(items, selection);
        if (chosen) {
          selection.clear();
          chosen.forEach((entry, key) => selection.set(key, entry));
        }
      }
    } finally {
      addButton.disabled = false;
      render();
    }
  });
  render();

  return {
    getSelection: () => (isActive() && selection.size
      ? { mode: isBuying ? 'buy' : 'sell', entries: [...selection.values()] }
      : null)
  };
}

export function describeMoneyTrade(trade) {
  if (!trade) return '';
  const label = trade.mode === 'buy' ? MONEY_TRADE_MODES.buy.summaryLabel : MONEY_TRADE_MODES.sell.summaryLabel;
  const names = trade.entries.map(({ item, quantity }) => `${item.name || 'Oggetto'}${quantity > 1 ? ` ×${quantity}` : ''}`);
  return `${label}: ${names.join(', ')}`;
}

export async function applyMoneyTrade(trade, { character, items = [] } = {}) {
  if (!trade || !character) return;
  if (trade.mode === 'buy') {
    await addSharedItemsToInventory(trade.entries.map(({ item, quantity }) => ({ ...item, selected_quantity: quantity })), character);
    return;
  }
  for (const { item, quantity } of trade.entries) {
    const owned = ownedQuantity(item);
    if (quantity < owned) {
      await updateItem(item.id, { qty: owned - quantity });
      continue;
    }
    const contents = items.filter((entry) => String(entry.container_item_id) === String(item.id));
    await Promise.all(contents.map((entry) => updateItem(entry.id, { container_item_id: null, inventory_location: item.inventory_location || null })));
    await deleteItem(item.id);
  }
}
