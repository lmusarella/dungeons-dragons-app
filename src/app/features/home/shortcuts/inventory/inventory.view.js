import { escapeHtml } from '../../../../shared/utils/html.js';
import { categories } from './inventory.constants.js';
import { renderWalletSummary } from './wallet/wallet.view.js';
import { buildCompactTransactionList } from './compactTables.view.js';
import { buildTransactionList } from './inventoryFields.view.js';

export function buildInventoryView({ items, wallet, transactions, offline, shortcut }) {
  return `
    <div class="inventory-layout">
      <section class="card inventory-main inventory-panel">
        <header class="card-header inventory-panel__header">
          <div>
            <p class="eyebrow">Inventario</p>
            <span class="inventory-panel__subtitle">${items.length} ${items.length === 1 ? 'oggetto registrato' : 'oggetti registrati'}</span>
          </div>
          <div class="button-row">
            <button class="ghost-button inventory-add-items-action" type="button" data-add-item aria-label="Aggiungi oggetti">+ Aggiungi oggetti</button>
          </div>
        </header>
        <div class="filters inventory-toolbar ${shortcut ? 'inventory-toolbar--shortcut' : ''}">
          ${shortcut ? `
            <div class="inventory-category-pills" role="group" aria-label="Filtra per categoria">
              ${categories.filter((category) => category.value).map((category) => `<button type="button" data-category-option="${escapeHtml(category.value)}" aria-pressed="false">${escapeHtml(category.label)}</button>`).join('')}
            </div>
          ` : '<label class="inventory-category-filter"><span>Categoria</span><select data-category></select></label>'}
          <label class="inventory-filter-card">
            <input type="checkbox" data-equipable-filter />
            <span><strong>Equipaggiabili</strong></span>
          </label>
          <label class="inventory-filter-card">
            <input type="checkbox" data-magic-filter />
            <span><strong>Magici</strong></span>
          </label>
          <label class="inventory-filter-card">
            <input type="checkbox" data-attunement-filter />
            <span><strong>In sintonia</strong></span>
          </label>
          <button type="button" class="ghost-button inventory-filter-reset" data-reset-filters disabled>Reimposta</button>
        </div>
        <div class="inventory-list-scroll" data-inventory-list></div>
      </section>
      <div class="inventory-side">
        <section class="card inventory-wallet inventory-side-card inventory-side-card--wallet">
          <header class="card-header inventory-side-card__header">
            <p class="eyebrow">Monete</p>
          </header>
          ${renderWalletSummary(wallet)}
        </section>
        <section class="card inventory-side-card inventory-side-card--transactions">
          <header class="card-header inventory-side-card__header">
            <p class="eyebrow">Transazioni</p>
            <div class="button-row">
              <button class="icon-button icon-button--swap" type="button" data-exchange-coins aria-label="Scambia monete" title="Scambia monete">
                <span aria-hidden="true">⇄</span>
              </button>
            </div>
          </header>
          <div class="inventory-transactions">
            ${offline ? '<p class="muted">Transazioni disponibili solo online.</p>' : shortcut ? buildCompactTransactionList(transactions) : buildTransactionList(transactions).outerHTML}
          </div>
        </section>
      </div>
    </div>
  `;
}
