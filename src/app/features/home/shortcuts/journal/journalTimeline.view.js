import { escapeHtml } from '../../../../shared/utils/html.js';
import { categoryByKey, JOURNAL_CATEGORIES } from './domain/journal.model.js';
import { categoryByContextKey, CONTEXT_CATEGORIES, CONTEXT_ROLES } from './domain/context.model.js';

export const JOURNAL_TABS = Object.freeze([
  ['current', 'Sessione corrente'],
  ['history', 'Storico e Allegati'],
  ['context', 'Contesto']
]);

export function buildJournalTimelineView({ session, pendingCount = 0, offline = false, contextWorkspace = null } = {}) {
  return `
    <div class="journal-campaign-workspace" data-journal-tab="current">
      <nav class="catalog-tabs journal-campaign-tabs" aria-label="Sezioni diario">
        ${JOURNAL_TABS.map(([key, label], index) => `<button type="button" class="${index === 0 ? 'is-active' : ''}" data-journal-tab-button="${key}" aria-pressed="${index === 0}">${label}</button>`).join('')}
      </nav>

      <div class="journal-campaign-grid">
        <section class="concept-panel journal-section-card journal-section-card--entries journal-timeline-panel">
          <header>
            <div><small>Registro della campagna</small><h2 data-journal-panel-title>Sessione corrente</h2></div>
            <div class="journal-session-actions">
              <button class="concept-section-link concept-health-edit" type="button" data-new-session><span>Nuova sessione</span><b aria-hidden="true">＋</b></button>
            </div>
          </header>
          <div class="journal-current-session-info" data-current-session-info>
            <span><small>Sessione</small><strong data-current-session-number>${escapeHtml(session?.session_no || 1)}</strong></span>
            <span><small>Nome</small><strong data-current-session-title>${escapeHtml(session?.title || `Sessione ${session?.session_no || 1}`)}</strong></span>
            <span><small>Creata il</small><strong data-current-session-created>${formatFullDate(session?.started_at)}</strong></span>
            <span><small>Data nella campagna</small><strong data-current-session-campaign-date>${escapeHtml(formatCampaignRange(session) || 'Non impostata')}</strong></span>
          </div>
          <div class="journal-history-filters" data-history-filters hidden>
            <label class="ui-field"><span class="ui-field__label">Categoria</span><select class="ui-control ui-select" data-journal-category-filter><option value="all">Tutte</option>${JOURNAL_CATEGORIES.map((category) => `<option value="${category.key}">${escapeHtml(category.label)}</option>`).join('')}</select></label>
            <label class="journal-search-field ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca nella campagna" data-journal-search></label>
          </div>
          <div class="journal-timeline-scroll" data-journal-timeline></div>
          <footer class="journal-current-session-cta" data-current-session-cta><button type="button" data-open-journal-wizard><i aria-hidden="true">✎</i><span><strong>Annota evento</strong><small>Che cosa è successo?</small></span><b aria-hidden="true">›</b></button></footer>
        </section>

        <aside class="concept-panel journal-section-card journal-section-card--files journal-files-panel journal-files-panel--compact" hidden>
          <header><div><small>Archivio</small><h2>Documentale</h2></div><button class="concept-section-link concept-health-edit" type="button" data-upload-session-file><span>Carica</span><b aria-hidden="true">＋</b></button></header>
          <input type="file" accept="application/pdf,.pdf" hidden data-session-file-input>
          <div class="journal-timeline-scroll" data-session-files-list></div>
        </aside>

        ${buildContextRegistry(contextWorkspace)}

        <aside class="concept-panel journal-memory-panel">
          <header><div><small>Promemoria della campagna</small><h2>Da ricordare</h2></div></header>
          <p>Eventi fissati, promesse e dettagli da riprendere nella sessione.</p>
          <div class="journal-context-memory"><div data-journal-memory></div></div>
        </aside>
      </div>
    </div>`;
}

export function buildContextRegistry(workspace = {}) {
  const active = workspace?.active;
  const contexts = workspace?.contexts || [];
  const role = active?.role || null;
  return `<section class="concept-panel journal-context-panel" data-context-panel hidden>
    <header>
      <div><small>Compendio personale</small><h2>Contesto</h2></div>
    </header>
    <div class="journal-context-discovery">
      <header><div><small>Contesti disponibili</small><h3>Cerca e seleziona il contesto</h3></div><button class="concept-section-link concept-health-edit" type="button" data-create-context><span>Crea nuovo contesto</span><b aria-hidden="true">＋</b></button></header>
      <div class="journal-context-picker-row"><label class="ui-field journal-context-picker-search"><span class="ui-field__label">Cerca contesto</span><input class="ui-control ui-control--search" type="search" data-context-picker-search placeholder="Cerca per nome"></label><div class="journal-context-switcher" role="radiogroup" aria-label="Scegli il contesto da usare">
        <label class="journal-context-choice ${!active ? 'is-selected' : ''}"><input type="radio" name="context_selection" value="" ${!active ? 'checked' : ''}><span><i aria-hidden="true">∅</i><strong>Nessun contesto</strong><small>Diario indipendente</small></span></label>
        ${contexts.map((context) => `<label class="journal-context-choice ${context.local_id === active?.local_id ? 'is-selected' : ''}"><input type="radio" name="context_selection" value="${escapeHtml(context.local_id)}" ${context.local_id === active?.local_id ? 'checked' : ''}><span><i aria-hidden="true">◫</i><strong>${escapeHtml(context.name)}</strong><small>${escapeHtml(CONTEXT_ROLES[context.role] || 'Accesso')}</small></span></label>`).join('')}
      </div></div>
    </div>
    ${active ? `<div class="journal-selected-context"><header class="journal-selected-context__header"><div class="journal-selected-context__identity"><i aria-hidden="true">◫</i><div class="journal-selected-context__copy"><small>Contesto in uso</small><h3>${escapeHtml(active.name)}</h3><p>${escapeHtml(active.description || 'Nessuna descrizione disponibile')}</p></div><dl><div><dt>Proprietario</dt><dd>${role === 'owner' ? 'Tu' : escapeHtml(active.owner_user_id || '—')}</dd></div><div><dt>Dungeon Master</dt><dd>${escapeHtml(active.dungeon_master_name || 'Non specificato')}</dd></div></dl></div>${role === 'owner' ? '<div class="journal-selected-context__actions"><button class="concept-section-link concept-health-edit" type="button" data-manage-context><span>Modifica contesto</span><b aria-hidden="true">✎</b></button><button class="icon-button icon-button--danger" type="button" data-delete-context aria-label="Elimina contesto" title="Elimina contesto">×</button></div>' : ''}</header><div class="journal-context-controls"><label class="ui-field journal-context-search"><span class="ui-field__label">Cerca nel contesto</span><input class="ui-control ui-control--search" type="search" data-context-search placeholder="Nome, ruolo, luogo…"></label><div class="journal-context-categories" data-context-categories>
            <button type="button" class="is-active" data-context-category="all">Tutto <b>${workspace?.entities?.filter((entry) => !entry.is_archived).length || 0}</b></button>
            ${CONTEXT_CATEGORIES.map((category) => `<button type="button" data-context-category="${category.key}"><i aria-hidden="true">${category.icon}</i>${escapeHtml(category.shortLabel)} <b>${workspace?.entities?.filter((entry) => !entry.is_archived && entry.category === category.key).length || 0}</b></button>`).join('')}
          </div></div><div class="journal-context-layout">
      <div class="journal-context-browser">
        <div class="journal-context-entity-list" data-context-entity-list>${buildContextEntityList(workspace?.entities || [], { canEdit: workspace?.canEdit })}</div>
        ${workspace?.canEdit ? '<button class="journal-context-add-entity" type="button" data-new-context-entity><i aria-hidden="true">＋</i><span><strong>Nuova entità</strong><small>Aggiungi un personaggio, luogo o organizzazione</small></span><b aria-hidden="true">›</b></button>' : ''}
      </div>
    </div></div>` : '<div class="journal-empty-state journal-selected-context-empty"><strong>Nessun contesto selezionato</strong><span>Scegli una card qui sopra oppure crea un nuovo contesto.</span></div>'}
  </section>`;
}

export function buildContextEntityList(entities = [], { canEdit = false } = {}) {
  if (!entities.length) return '<div class="journal-empty-state"><strong>Registro vuoto</strong><span>Aggiungi un nome e una categoria: tutti gli altri dettagli sono facoltativi.</span></div>';
  return `<ul>${entities.map((entity) => {
    const category = categoryByContextKey(entity.category);
    return `<li class="journal-context-entity ${entity.is_favorite ? 'is-favorite' : ''}" data-context-entity-card="${escapeHtml(entity.local_id)}">
      <i aria-hidden="true">${category.icon}</i><div><div><strong>${escapeHtml(entity.name)}</strong>${entity.nickname ? `<span>“${escapeHtml(entity.nickname)}”</span>` : ''}</div><small>${escapeHtml([category.shortLabel, entity.subtype, entity.role].filter(Boolean).join(' · '))}</small><p>${escapeHtml(entity.description || 'Nessuna descrizione')}</p></div>
      ${canEdit ? `<div class="journal-context-entity__actions"><button class="icon-button" type="button" data-favorite-context-entity="${escapeHtml(entity.local_id)}" aria-label="${entity.is_favorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}">${entity.is_favorite ? '★' : '☆'}</button><button class="icon-button" type="button" data-relate-context-entity="${escapeHtml(entity.local_id)}" aria-label="Collega ${escapeHtml(entity.name)}">⌁</button><button class="icon-button" type="button" data-edit-context-entity="${escapeHtml(entity.local_id)}" aria-label="Modifica ${escapeHtml(entity.name)}">✎</button><button class="icon-button icon-button--danger" type="button" data-archive-context-entity="${escapeHtml(entity.local_id)}" aria-label="Archivia ${escapeHtml(entity.name)}">×</button></div>` : ''}
    </li>`;
  }).join('')}</ul>`;
}

export function buildContextSuggestions(entities = [], selectedIds = [], { missions = [], selectedMissionId = null } = {}) {
  const selected = new Set(selectedIds);
  return `${entities.length ? `<strong>Chi o che cosa è coinvolto?</strong><div>${entities.slice(0, 12).map((entity) => `<button type="button" class="journal-context-suggestion ${selected.has(entity.local_id) ? 'is-selected' : ''}" data-context-suggestion="${escapeHtml(entity.local_id)}" aria-pressed="${selected.has(entity.local_id)}"><i aria-hidden="true">${categoryByContextKey(entity.category).icon}</i>${escapeHtml(entity.name)}</button>`).join('')}</div>` : '<span class="muted">Puoi continuare anche senza collegare elementi del contesto.</span>'}${missions.length ? `<strong>A quale missione è collegato l’indizio?</strong><div>${missions.slice(0, 8).map((mission) => `<button type="button" class="journal-context-suggestion ${selectedMissionId === mission.local_id ? 'is-selected' : ''}" data-related-mission="${escapeHtml(mission.local_id)}" aria-pressed="${selectedMissionId === mission.local_id}"><i aria-hidden="true">◆</i>${escapeHtml(mission.title || 'Missione')}</button>`).join('')}</div>` : ''}`;
}

export function buildJournalTimeline(events = [], { groupBySession = false, sessions = [], showSession = false } = {}) {
  if (!events.length) return '<div class="journal-empty-state"><strong>Nessun evento</strong><span>Usa una scorciatoia: il primo appunto richiede pochi secondi.</span></div>';
  if (groupBySession) {
    const groups = new Map();
    events.forEach((event) => {
      const sessionNo = Number(event.session_no) || 1;
      if (!groups.has(sessionNo)) groups.set(sessionNo, []);
      groups.get(sessionNo).push(event);
    });
    const sessionsByNumber = new Map(sessions.map((session) => [Number(session.session_no), session]));
    return `<div class="journal-session-history">${[...groups.entries()].sort((a, b) => b[0] - a[0]).map(([sessionNo, entries], index) => {
      const session = sessionsByNumber.get(Number(sessionNo));
      const defaultTitle = `Sessione ${sessionNo}`;
      const sessionTitle = session?.title && session.title !== defaultTitle ? session.title : 'Sessione senza titolo';
      const campaignRange = formatCampaignRange(session);
      return `<details class="journal-session-accordion" ${index === 0 ? 'open' : ''}><summary><span class="journal-session-accordion__identity"><small>Sessione ${sessionNo}</small><strong>${escapeHtml(sessionTitle)}</strong></span><span class="journal-session-accordion__meta"><b>${entries.length} ${entries.length === 1 ? 'voce' : 'voci'}</b><small>${formatFullDate(session?.started_at || entries.at(-1)?.occurred_at)}</small>${campaignRange ? `<small>Campagna: ${escapeHtml(campaignRange)}</small>` : ''}</span><i aria-hidden="true">⌄</i></summary><ol class="journal-timeline">${entries.map((entry) => buildJournalTimelineEvent(entry, { showSession: false })).join('')}</ol></details>`;
    }).join('')}</div>`;
  }
  return `<ol class="journal-timeline">${events.map((event) => buildJournalTimelineEvent(event, { showSession })).join('')}</ol>`;
}

function buildJournalTimelineEvent(event, { showSession = true } = {}) {
    const category = categoryByKey(event.category);
    return `<li class="journal-timeline-event ${event.is_pinned ? 'is-pinned' : ''}" data-event-id="${escapeHtml(event.local_id)}">
      <time datetime="${escapeHtml(event.occurred_at || '')}">${formatTime(event.occurred_at)}</time>
      <span class="journal-timeline-event__icon" aria-hidden="true">${category.icon}</span>
      <div class="journal-timeline-event__body">
        <div><strong>${escapeHtml(event.title || category.label)}</strong><span>${escapeHtml(category.label)}</span>${showSession ? `<span class="journal-timeline-event__session">Sessione ${escapeHtml(event.session_no || '—')}</span>` : ''}${event.sync_state === 'pending' ? '<em>Da sincronizzare</em>' : ''}</div>
        <p>${escapeHtml(event.content || '')}</p>
      </div>
      <div class="journal-timeline-event__actions">
        <button class="icon-button journal-event-action" type="button" data-pin-event="${escapeHtml(event.local_id)}" aria-label="${event.is_pinned ? 'Rimuovi evidenza' : 'Metti in evidenza'}" title="Evidenza"><b aria-hidden="true">${event.is_pinned ? '◆' : '◇'}</b><span>${event.is_pinned ? 'Togli' : 'Fissa'}</span></button>
        <button class="icon-button journal-event-action" type="button" data-edit-event="${escapeHtml(event.local_id)}" aria-label="Modifica" title="Modifica"><b aria-hidden="true">✎</b><span>Modifica</span></button>
        <button class="icon-button icon-button--danger journal-event-action" type="button" data-delete-event="${escapeHtml(event.local_id)}" aria-label="Elimina" title="Elimina"><b aria-hidden="true">×</b><span>Elimina</span></button>
      </div>
    </li>`;
}

export function buildTemplateChoices(templates = [], selectedId = '') {
  if (!templates.length) return '<p class="muted">Nessun template per questa categoria.</p>';
  return templates.map((template) => `<button type="button" class="journal-template-choice ${template.local_id === selectedId ? 'is-active' : ''}" data-template-id="${escapeHtml(template.local_id)}" aria-pressed="${template.local_id === selectedId}"><span>${escapeHtml(template.label)}</span>${template.is_favorite ? '<b aria-label="Preferito">★</b>' : ''}</button>`).join('');
}

export function buildJournalMemory(events = [], currentSessionNo = null) {
  const reminders = events.filter((event) => event.is_pinned || event.action_key === 'note-remember').slice(0, 3);
  return reminders.length
    ? reminders.map((event) => {
      const category = categoryByKey(event.category);
      const tab = Number(event.session_no) === Number(currentSessionNo) ? 'current' : 'history';
      return `<button type="button" class="journal-memory-chip" data-memory-event="${escapeHtml(event.local_id)}" data-memory-tab="${tab}"><i aria-hidden="true">${category.icon}</i><span>${escapeHtml(event.title || 'Promemoria')}</span><b>Sessione ${escapeHtml(event.session_no || '—')}</b></button>`;
    }).join('')
    : '<span class="muted">Fissa un evento per ritrovarlo qui.</span>';
}

export function buildSessionFileList(files = []) {
  if (!files.length) return '<div class="journal-empty-state"><strong>Nessun allegato</strong><span>I documenti già salvati e i nuovi PDF appariranno qui.</span></div>';
  return `<ul class="journal-entry-list journal-file-list">${files.map((file) => `<li class="journal-entry-card journal-entry-card--file"><button type="button" class="journal-file-card__icon" data-preview-file="${escapeHtml(file.id)}" aria-label="Apri ${escapeHtml(file.file_name || 'PDF')}">PDF</button><div class="journal-file-card__body"><strong>${escapeHtml(file.file_name || 'Documento')}</strong><p class="journal-file-card__notes ${file.notes ? '' : 'is-empty'}">${escapeHtml(file.notes || 'Nessuna descrizione')}</p><div class="journal-file-card__meta"><span>Sessione <b>${escapeHtml(file.session_no ?? '—')}</b></span><span>Caricato <b>${formatShortDate(file.created_at)}</b></span></div></div><footer class="journal-file-card__actions"><button type="button" class="cb__ghost" data-edit-file="${escapeHtml(file.id)}"><span aria-hidden="true">✎</span> Modifica</button><button type="button" class="icon-button icon-button--danger" data-delete-file="${escapeHtml(file.id)}" aria-label="Elimina ${escapeHtml(file.file_name || 'documento')}" title="Elimina">×</button></footer></li>`).join('')}</ul>`;
}

function formatTime(value) {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function formatShortDate(value) {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
}

export function formatCampaignRange(session) {
  const metadata = session?.metadata || {};
  const start = String(metadata.campaign_start_date || metadata.campaign_date || '').trim();
  const end = String(metadata.campaign_end_date || '').trim();
  if (!start) return end;
  if (!end || end === start) return start;
  return `${start} → ${end}`;
}

function formatFullDate(value) {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' });
}
