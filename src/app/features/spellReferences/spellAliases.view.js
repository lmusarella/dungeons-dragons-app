import { ALIAS_SCOPE_LABELS, STATUS_LABELS } from '../../shared/constants/aliases.js';
import { escapeHtml } from '../../shared/utils/html.js';
import { KIND_LABELS, OWNER_LABELS, aliasScope } from './spellAliases.model.js';

export function buildRestrictedAliasesView() {
  return '<section class="ia"><header class="ia__header"><div><small>Amministrazione</small><h1>Associa incantesimi</h1></div></header><p class="ia-empty">Questa sezione è riservata agli amministratori del catalogo.</p><button type="button" class="ia-button" data-ia-back>← Torna al catalogo</button></section>';
}

export function buildAliasesView() {
  return `<section class="ia">
    <header class="ia__header"><div><small>Amministrazione</small><h1>Associa incantesimi</h1><p>Collega i riferimenti inglesi presenti nei JSON di classi, sottoclassi, specie e varianti agli incantesimi di <code>shared_spells</code>. I selettori dinamici (<code>choose</code>/<code>all</code>) non compaiono: restano regole, non incantesimi concessi.</p></div>
      <div class="ia-actions"><button type="button" class="ia-button" data-ia-preview>Anteprima estrazione</button><button type="button" class="ia-button" data-ia-import>Importa riferimenti dai JSON</button><button type="button" class="ia-button" data-ia-back>← Catalogo</button></div></header>
    <div class="ia__filters">
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" data-ia-filter="text" placeholder="Riferimento, incantesimo o provenienza"></label>
      <label><span>Provenienza</span><select class="ui-control" data-ia-filter="owner"><option value="">Tutte</option>${Object.entries(OWNER_LABELS).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>
      <label><span>Tipo</span><select class="ui-control" data-ia-filter="kind"><option value="">Tutti</option>${Object.entries(KIND_LABELS).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>
      <label><span>Edizione</span><select class="ui-control" data-ia-filter="version"><option value="">Tutte</option><option value="2014">2014</option><option value="2024">2024</option></select></label>
      <label><span>Stato</span><select class="ui-control" data-ia-filter="status"><option value="">Tutti</option>${Object.entries(STATUS_LABELS).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>
    </div>
    <p class="ia__count" data-ia-count></p>
    <div class="ia__table ui-table-wrap" data-ia-table><div class="ia-empty">Caricamento…</div></div>
  </section>`;
}

export function buildAliasPickerView(reference, rulesVersion, current) {
  return `<p class="ia-picker__ref"><code>${escapeHtml(reference)}</code>${rulesVersion ? ` <em class="ia-badge ia-badge--scope">Edizione ${escapeHtml(rulesVersion)}</em>` : ''}</p>
    <label class="ia-field ui-field ui-search-field"><span class="ui-field__label">Cerca incantesimo${rulesVersion ? ` (prima l’edizione ${escapeHtml(rulesVersion)})` : ''}</span><input class="ui-control ui-control--search" type="search" data-ia-query placeholder="Es. Dardo incantato" autocomplete="off"></label>
    ${rulesVersion ? '<label class="ia-field"><span><input type="checkbox" data-ia-other> Mostra anche l’altra edizione (collegamento esplicito)</span></label>' : ''}
    <input type="hidden" name="cross_version" value="">
    <div class="ia-results" data-ia-results role="listbox"><p class="ia-empty">Digita almeno due lettere.</p></div>
    <label class="ui-field"><span class="ui-field__label">Incantesimo selezionato</span><input class="ui-control" type="text" name="spell_label" readonly required value="${escapeHtml(current?.name || '')}" placeholder="Nessuno"></label>
    <input type="hidden" name="shared_spell_id" value="${escapeHtml(current?.id || '')}">
    <p class="ia-preview" data-ia-preview></p>`;
}

const originsHtml = (group) => group.origins.map((origin, index) => {
  const scope = aliasScope(group, origin);
  return `<li><span><b>${escapeHtml(OWNER_LABELS[origin.ownerType] || origin.ownerType)}</b> ${escapeHtml(origin.ownerName)}</span>
    <em class="ia-badge">${escapeHtml(KIND_LABELS[origin.kind] || origin.kind)}${origin.mode === 'free' ? ' · senza slot' : ''}${origin.unlockLevel ? ` · liv. ${escapeHtml(origin.unlockLevel)}` : ''}</em>
    <em class="ia-badge ia-badge--${origin.status}">${STATUS_LABELS[origin.status]}</em>${ALIAS_SCOPE_LABELS[scope] ? `<em class="ia-badge ia-badge--scope">${ALIAS_SCOPE_LABELS[scope]}</em>` : ''}
    ${origin.referenceId ? `<button type="button" class="ia-link" data-ia-ref-set="${index}">Solo questa voce…</button>${origin.status === 'linked' ? `<button type="button" class="ia-link" data-ia-ref-clear="${index}">Scollega voce</button>` : ''}` : ''}</li>`;
}).join('');

export function buildAliasesTable(visible, expanded) {
  return `<table class="ui-table"><thead><tr><th>Incantesimo originale</th><th>Provenienza</th><th>Occ.</th><th>Stato</th><th>Incantesimo italiano</th><th></th></tr></thead><tbody>${visible.map((group) => {
      const names = [...new Set(group.origins.map((origin) => `${OWNER_LABELS[origin.ownerType] || origin.ownerType}: ${origin.ownerName}`))];
      const open = expanded.has(group.id);
      return `<tr data-ia-group="${escapeHtml(group.id)}"><td><code>${escapeHtml(group.ref)}</code><small>Edizione ${escapeHtml(group.rulesVersion || '—')}${group.versionMismatch ? ' · incantesimo di altra edizione' : ''}</small></td>
        <td>${names.slice(0, 3).map((text) => `<span>${escapeHtml(text)}</span>`).join('')}${names.length > 3 ? `<small>+${names.length - 3} altri</small>` : ''}</td>
        <td>${group.occurrences}</td>
        <td><em class="ia-badge ia-badge--${group.status}">${STATUS_LABELS[group.status]}</em>${group.alias ? '<em class="ia-badge ia-badge--scope">Alias globale</em>' : ''}${group.mixed ? '<em class="ia-badge ia-badge--warn">Eccezioni</em>' : ''}</td>
        <td>${group.spellId ? `<button type="button" class="ia-link" data-ia-detail="${escapeHtml(group.spellId)}">${escapeHtml(group.spellName || 'Apri incantesimo')}</button>` : '—'}</td>
        <td class="ia-actions"><button type="button" class="ia-button ia-button--primary" data-ia-assign>${group.spellId ? 'Modifica' : 'Associa'}</button>${group.alias ? '<button type="button" class="ia-button ia-button--danger" data-ia-remove>Rimuovi</button>' : ''}<button type="button" class="ia-button" data-ia-toggle>${open ? 'Nascondi' : 'Voci'}</button></td></tr>
        ${open ? `<tr class="ia-origins" data-ia-group="${escapeHtml(group.id)}"><td colspan="6"><ul>${originsHtml(group)}</ul></td></tr>` : ''}`;
    }).join('')}</tbody></table>`;
}
