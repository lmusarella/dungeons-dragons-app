import { escapeHtml } from '../../../../shared/utils/html.js';
import { categoryByKey, JOURNAL_CATEGORIES } from './domain/journal.model.js';

export const JOURNAL_TABS = Object.freeze([
  ['current', 'Sessione corrente'],
  ['history', 'Storico'],
  ['characters', 'Personaggi'],
  ['quests', 'Missioni'],
  ['places', 'Luoghi'],
  ['clues', 'Indizi'],
  ['attachments', 'Allegati']
]);

export function buildJournalTimelineView({ session, pendingCount = 0, offline = false } = {}) {
  return `
    <div class="journal-campaign-workspace" data-journal-tab="current">
      <nav class="catalog-tabs journal-campaign-tabs" aria-label="Sezioni diario">
        ${JOURNAL_TABS.map(([key, label], index) => `<button type="button" class="${index === 0 ? 'is-active' : ''}" data-journal-tab-button="${key}" aria-pressed="${index === 0}">${label}</button>`).join('')}
      </nav>

      <div class="journal-campaign-grid">
        <section class="concept-panel journal-section-card journal-section-card--entries journal-timeline-panel">
          <header>
            <div><small>Registro della campagna</small><h2 data-journal-panel-title>Sessione corrente</h2></div>
            <div class="journal-session-status">
              <span class="${pendingCount ? 'is-pending' : ''}" data-journal-sync>${offline ? 'Offline' : pendingCount ? `${pendingCount} da sincronizzare` : 'Sincronizzato'}</span>
              <button class="concept-section-link concept-health-edit" type="button" data-new-session><span>Nuova sessione</span><b aria-hidden="true">＋</b></button>
            </div>
          </header>
          <div class="journal-session-strip">
            <span><small>Sessione</small><strong data-current-session-number>${escapeHtml(session?.session_no || 1)}</strong></span>
            <span><small>Avviata</small><strong>${formatShortDate(session?.started_at)}</strong></span>
            <label class="journal-search-field ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca nella campagna" data-journal-search></label>
          </div>
          <div class="journal-timeline-scroll" data-journal-timeline></div>
        </section>

        <section class="concept-panel journal-section-card journal-section-card--files journal-files-panel" hidden>
          <header><div><small>Archivio</small><h2>Documentale</h2></div><button class="concept-section-link concept-health-edit" type="button" data-upload-session-file><span>Carica</span><b aria-hidden="true">＋</b></button></header>
          <input type="file" accept="application/pdf,.pdf" hidden data-session-file-input>
          <div class="journal-timeline-scroll" data-session-files-list></div>
        </section>

        <aside class="concept-panel journal-quick-panel">
          <header><div><small>Regola dei tre secondi</small><h2>Annotazione rapida</h2></div><button class="concept-section-link concept-health-edit" type="button" data-manual-note><span>Appunto libero</span><b aria-hidden="true">✎</b></button></header>
          <div class="journal-quick-categories" aria-label="Categoria annotazione">
            ${JOURNAL_CATEGORIES.map((category, index) => `<button type="button" class="journal-quick-category ${index === 0 ? 'is-active' : ''}" data-journal-category="${category.key}" aria-pressed="${index === 0}"><i aria-hidden="true">${category.icon}</i><span>${category.label}</span></button>`).join('')}
          </div>
          <div class="journal-template-block">
            <div class="journal-template-block__heading"><strong>Frase rapida</strong><button class="cb__ghost" type="button" data-new-template>Personalizza</button></div>
            <div class="journal-template-list" data-journal-templates></div>
          </div>
          <div class="journal-quick-preview" data-journal-preview>
            <small>Anteprima</small><p>Seleziona una frase rapida.</p>
            <label class="ui-field"><span class="ui-field__label">Dettaglio facoltativo</span><input class="ui-control" data-journal-extra placeholder="Aggiungi un nome o un dettaglio, solo se serve"></label>
            <button type="button" class="cb__primary" data-save-quick-event disabled>Registra nella cronologia</button>
          </div>
          <div class="journal-context-memory">
            <strong>Da ricordare</strong>
            <div data-journal-memory></div>
          </div>
        </aside>
      </div>
    </div>`;
}

export function buildJournalTimeline(events = []) {
  if (!events.length) return '<div class="journal-empty-state"><strong>Nessun evento</strong><span>Usa una scorciatoia: il primo appunto richiede pochi secondi.</span></div>';
  return `<ol class="journal-timeline">${events.map((event) => {
    const category = categoryByKey(event.category);
    return `<li class="journal-timeline-event ${event.is_pinned ? 'is-pinned' : ''}" data-event-id="${escapeHtml(event.local_id)}">
      <time datetime="${escapeHtml(event.occurred_at || '')}">${formatTime(event.occurred_at)}</time>
      <span class="journal-timeline-event__icon" aria-hidden="true">${category.icon}</span>
      <div class="journal-timeline-event__body">
        <div><strong>${escapeHtml(event.title || category.label)}</strong><span>${escapeHtml(category.label)}</span><span class="journal-timeline-event__session">Sessione ${escapeHtml(event.session_no || '—')}</span>${event.sync_state === 'pending' ? '<em>Da sincronizzare</em>' : ''}</div>
        <p>${escapeHtml(event.content || '')}</p>
      </div>
      <div class="journal-timeline-event__actions">
        <button class="icon-button journal-event-action" type="button" data-pin-event="${escapeHtml(event.local_id)}" aria-label="${event.is_pinned ? 'Rimuovi evidenza' : 'Metti in evidenza'}" title="Evidenza"><b aria-hidden="true">${event.is_pinned ? '◆' : '◇'}</b><span>${event.is_pinned ? 'Togli' : 'Fissa'}</span></button>
        <button class="icon-button journal-event-action" type="button" data-edit-event="${escapeHtml(event.local_id)}" aria-label="Modifica" title="Modifica"><b aria-hidden="true">✎</b><span>Modifica</span></button>
        <button class="icon-button icon-button--danger journal-event-action" type="button" data-delete-event="${escapeHtml(event.local_id)}" aria-label="Elimina" title="Elimina"><b aria-hidden="true">×</b><span>Elimina</span></button>
      </div>
    </li>`;
  }).join('')}</ol>`;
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
      const categoryTabs = { npc: 'characters', dmpc: 'characters', quest: 'quests', place: 'places', clue: 'clues' };
      const tab = categoryTabs[event.category] || (Number(event.session_no) === Number(currentSessionNo) ? 'current' : 'history');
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
