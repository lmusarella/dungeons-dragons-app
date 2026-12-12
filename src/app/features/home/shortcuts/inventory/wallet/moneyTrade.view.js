import { escapeHtml, sanitizeImageUrl } from '../../../../../shared/utils/html.js';
import { getCategoryLabel } from '../utils.js';

export const MONEY_TRADE_MODES = Object.freeze({
  buy: {
    direction: 'pay',
    preset: 'Acquisto',
    title: 'Oggetti acquistati',
    hint: 'Verranno aggiunti all’inventario insieme al pagamento.',
    action: '+ Associa oggetti dal Trova oggetto',
    summaryLabel: 'Acquisto'
  },
  sell: {
    direction: 'receive',
    preset: 'Vendita',
    title: 'Oggetti venduti',
    hint: 'Verranno rimossi dall’inventario insieme all’incasso.',
    action: '+ Associa oggetti dal mio inventario',
    summaryLabel: 'Vendita'
  }
});

export function buildMoneyTradeSection() {
  return `
    <section class="money-trade" data-money-trade hidden>
      <header class="money-trade__header">
        <span><strong data-money-trade-title></strong><small data-money-trade-hint></small></span>
        <button class="cb__ghost money-trade__add" type="button" data-money-trade-add></button>
      </header>
      <ul class="money-trade__list" data-money-trade-list></ul>
    </section>`;
}

function thumbnail(item) {
  const image = sanitizeImageUrl(item.image_url);
  return image ? `<img src="${image}" alt="" loading="lazy" />` : '<i aria-hidden="true">◇</i>';
}

export function buildMoneyTradeEntry({ key, item, quantity, max }) {
  return `
    <li class="money-trade__entry" data-money-trade-entry="${escapeHtml(key)}">
      <span class="money-trade__visual">${thumbnail(item)}</span>
      <span class="money-trade__copy"><strong>${escapeHtml(item.name || 'Oggetto')}</strong><small>${escapeHtml(getCategoryLabel(item.category))}${max ? ` · ${max} disponibili` : ''}</small></span>
      <input class="money-trade__quantity" type="number" min="1" max="${max || 999}" step="1" value="${quantity}" inputmode="numeric" aria-label="Quantità di ${escapeHtml(item.name || 'oggetto')}" data-money-trade-quantity />
      <button class="money-trade__remove" type="button" data-money-trade-remove aria-label="Rimuovi ${escapeHtml(item.name || 'oggetto')}">×</button>
    </li>`;
}

export function buildInventoryTradePicker(items, selection = new Map()) {
  if (!items.length) return '<p class="muted">Nel tuo inventario non ci sono oggetti da vendere.</p>';
  return `
    <div class="money-trade-picker">
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca nel tuo inventario" data-money-trade-search /></label>
      <ul class="money-trade-picker__list">
        ${items.map((item) => {
    const owned = Math.max(1, Number(item.qty) || 1);
    const chosen = selection.get(String(item.id));
    return `<li class="money-trade-picker__row" data-money-trade-row data-search-value="${escapeHtml(`${item.name} ${getCategoryLabel(item.category)}`.toLowerCase())}">
          <label>
            <input type="checkbox" name="trade_item" value="${escapeHtml(item.id)}" ${chosen ? 'checked' : ''} />
            <span class="money-trade__visual">${thumbnail(item)}</span>
            <span class="money-trade__copy"><strong>${escapeHtml(item.name || 'Oggetto')}</strong><small>${escapeHtml(getCategoryLabel(item.category))} · ${owned} ${owned === 1 ? 'posseduto' : 'posseduti'}${item.category === 'container' ? ' · il contenuto resta nello zaino' : ''}</small></span>
          </label>
          <input class="money-trade__quantity" type="number" min="1" max="${owned}" step="1" value="${chosen?.quantity ?? 1}" inputmode="numeric" name="trade_qty_${escapeHtml(item.id)}" aria-label="Quantità di ${escapeHtml(item.name || 'oggetto')}" />
        </li>`;
  }).join('')}
      </ul>
    </div>`;
}
