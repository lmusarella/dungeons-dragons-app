import { ALIAS_SCOPE_LABELS, STATUS_LABELS } from '../../shared/constants/aliases.js';
import { escapeHtml } from '../../shared/utils/html.js';
import { SOURCE_LABELS, aliasScope, summarizeOrigins } from './itemAliases.model.js';
import { SYSTEM_LABELS } from './itemAliases.constants.js';

export function buildRestrictedAliasesView() {
  return '<section class="ia"><header class="ia__header"><div><small>Amministrazione</small><h1>Associazioni oggetti</h1></div></header><p class="ia-empty">Questa sezione è riservata agli amministratori del catalogo.</p><button type="button" class="ia-button" data-ia-back>← Torna al catalogo</button></section>';
}

export function buildAliasesView() {
  return `<section class="ia">
    <header class="ia__header"><div><small>Amministrazione</small><h1>Associazioni oggetti</h1><p>Collega i riferimenti originali inglesi agli oggetti italiani di <code>shared_items</code>. Le modifiche valgono subito per compendio, creazione guidata ed equipaggiamento iniziale.</p></div><button type="button" class="ia-button" data-ia-back>← Catalogo</button></header>
    <div class="ia__filters">
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" data-ia-filter="text" placeholder="Riferimento, oggetto o provenienza"></label>
      <label><span>Fonte</span><select class="ui-control" data-ia-filter="source"><option value="">Tutte</option>${Object.entries(SOURCE_LABELS).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>
      <label><span>Stato</span><select class="ui-control" data-ia-filter="status"><option value="">Tutti</option>${Object.entries(STATUS_LABELS).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>
      <label><span>Categoria</span><select class="ui-control" data-ia-filter="category"><option value="">Tutte</option></select></label>
    </div>
    <p class="ia__count" data-ia-count></p>
    <div class="ia__table ui-table-wrap" data-ia-table><div class="ia-empty">Caricamento…</div></div>
  </section>`;
}

export function buildAliasPickerView(reference, system, current) {
  return `<p class="ia-picker__ref"><code>${escapeHtml(reference)}</code> <small>${escapeHtml(SYSTEM_LABELS[system] || system)}</small></p>
    <label class="ia-field ui-field ui-search-field"><span class="ui-field__label">Cerca oggetto italiano</span><input class="ui-control ui-control--search" type="search" data-ia-query placeholder="Es. Torcia" autocomplete="off"></label>
    <div class="ia-results" data-ia-results role="listbox"><p class="ia-empty">Digita almeno due lettere.</p></div>
    <label class="ui-field"><span class="ui-field__label">Oggetto selezionato</span><input class="ui-control" type="text" name="shared_item_id_label" readonly required value="${escapeHtml(current?.name || '')}" placeholder="Nessuno"></label>
    <input type="hidden" name="shared_item_id" value="${escapeHtml(current?.id || '')}">
    <p class="ia-preview" data-ia-preview></p>`;
}

const originsHtml = (group) => group.origins.map((origin, index) => {
  const scope = aliasScope(group, origin);
  const editable = group.system === '5etools' && origin.entryId;
  return `<li><span><b>${escapeHtml(SOURCE_LABELS[origin.kind])}</b> ${escapeHtml(origin.ownerName)}</span>
    <em class="ia-badge ia-badge--${origin.status}">${STATUS_LABELS[origin.status]}</em>${ALIAS_SCOPE_LABELS[scope] ? `<em class="ia-badge ia-badge--scope">${ALIAS_SCOPE_LABELS[scope]}</em>` : ''}
    ${editable ? `<button type="button" class="ia-link" data-ia-entry-set="${index}">Solo questa voce…</button>${scope === 'specific' || origin.status === 'linked' ? `<button type="button" class="ia-link" data-ia-entry-clear="${index}">Scollega voce</button>` : ''}` : ''}</li>`;
}).join('');

export function buildAliasesTable(visible, expanded) {
  return `<table class="ui-table"><thead><tr><th>Riferimento originale</th><th>Provenienza</th><th>Occ.</th><th>Stato</th><th>Oggetto italiano</th><th></th></tr></thead><tbody>${visible.map((group) => {
      const summary = summarizeOrigins(group);
      const open = expanded.has(group.id);
      return `<tr data-ia-group="${escapeHtml(group.id)}"><td><code>${escapeHtml(group.ref)}</code><small>${escapeHtml(SYSTEM_LABELS[group.system] || group.system)}</small></td>
        <td>${summary.shown.map((text) => `<span>${escapeHtml(text)}</span>`).join('')}${summary.more ? `<small>+${summary.more} altri</small>` : ''}</td>
        <td>${group.occurrences}</td>
        <td><em class="ia-badge ia-badge--${group.status}">${STATUS_LABELS[group.status]}</em>${group.alias ? '<em class="ia-badge ia-badge--scope">Alias globale</em>' : ''}${group.mixed ? '<em class="ia-badge ia-badge--warn">Eccezioni</em>' : ''}</td>
        <td>${group.itemId ? `<button type="button" class="ia-link" data-ia-detail="${escapeHtml(group.itemId)}">${escapeHtml(group.itemName || 'Apri oggetto')}</button>` : '—'}</td>
        <td class="ia-actions"><button type="button" class="ia-button ia-button--primary" data-ia-assign>${group.itemId ? 'Modifica' : 'Associa'}</button>${group.alias ? '<button type="button" class="ia-button ia-button--danger" data-ia-remove>Rimuovi</button>' : ''}${group.origins.length ? `<button type="button" class="ia-button" data-ia-toggle>${open ? 'Nascondi' : 'Voci'}</button>` : ''}</td></tr>
        ${open ? `<tr class="ia-origins" data-ia-group="${escapeHtml(group.id)}"><td colspan="6"><ul>${originsHtml(group)}</ul></td></tr>` : ''}`;
    }).join('')}</tbody></table>`;
}
