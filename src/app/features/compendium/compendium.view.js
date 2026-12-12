import { escapeHtml } from '../../shared/utils/html.js';

const chips = (name, label, options, active = new Set()) => `
  <div class="compendium-filter" role="group" aria-label="${escapeHtml(label)}">
    <span class="compendium-filter__label">${escapeHtml(label)}</span>
    <div class="compendium-filter__chips">${options.map((option) => `<button type="button" data-compendium-chip="${name}" data-value="${escapeHtml(option.value)}" aria-pressed="${active.has(option.value)}">${escapeHtml(option.label)}</button>`).join('')}</div>
  </div>`;

const select = (name, label, options, value = '') => `
  <label class="ui-field compendium-filter compendium-filter--select"><span class="ui-field__label">${escapeHtml(label)}</span>
    <select class="ui-control ui-select" data-compendium-select="${name}">${options.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === value ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}</select>
  </label>`;

export function buildCompendiumShell(tabs) {
  return `
    <div class="compendium">
      <nav class="compendium__tabs" role="tablist" aria-label="Sezioni del compendio">
        ${tabs.map((tab) => `<button type="button" role="tab" data-compendium-tab="${tab.key}" aria-selected="false"><span aria-hidden="true">${tab.icon}</span><strong>${escapeHtml(tab.label)}</strong><small>${escapeHtml(tab.hint)}</small></button>`).join('')}
      </nav>
      <section class="compendium__panel" role="tabpanel">
        <div class="compendium__toolbar" data-compendium-toolbar></div>
        <div class="compendium__status" data-compendium-status aria-live="polite"></div>
        <div class="ui-table-wrap compendium__table-wrap" data-compendium-scroll>
          <table class="ui-table ui-table--sticky ui-table--striped ui-table--compact compendium-table">
            <thead data-compendium-head></thead>
            <tbody data-compendium-body></tbody>
          </table>
        </div>
        <nav class="compendium__pagination" data-compendium-pagination aria-label="Pagine del compendio"></nav>
      </section>
    </div>`;
}

export function buildToolbar(filters, state) {
  return filters.map((filter) => {
    if (filter.type === 'search') {
      return `<label class="ui-field ui-search-field compendium-filter compendium-filter--search"><span class="ui-field__label">${escapeHtml(filter.label)}</span><input class="ui-control ui-control--search" type="search" placeholder="${escapeHtml(filter.placeholder)}" value="${escapeHtml(state.query)}" data-compendium-search /></label>`;
    }
    if (filter.type === 'select') return select(filter.key, filter.label, filter.options, state[filter.key]);
    return chips(filter.key, filter.label, filter.options, state[filter.key]);
  }).join('');
}

export function buildHead(columns) {
  return `<tr>${columns.map((column) => `<th scope="col" class="${column.className || ''}">${escapeHtml(column.label)}</th>`).join('')}</tr>`;
}

export function buildRows(columns, rows) {
  return rows.map((row, index) => `<tr class="compendium-table__row" data-compendium-row="${index}" tabindex="0" role="button">${columns.map((column) => `<td class="${column.className || ''}" data-label="${escapeHtml(column.label)}">${column.render(row)}</td>`).join('')}</tr>`).join('');
}

export function buildPlaceholderRow(columnCount, markup) {
  return `<tr class="compendium-table__placeholder"><td colspan="${columnCount}">${markup}</td></tr>`;
}

export function buildPagination({ page, pages, from, to, total }) {
  if (!total) return '';
  return `
    <button type="button" data-compendium-page="prev" ${page <= 1 ? 'disabled' : ''}>← Precedente</button>
    <span><strong>Pagina ${page} di ${pages}</strong><small>${from}–${to} di ${total}</small></span>
    <button type="button" data-compendium-page="next" ${page >= pages ? 'disabled' : ''}>Successiva →</button>`;
}
