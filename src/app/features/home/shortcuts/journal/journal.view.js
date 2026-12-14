

export function buildJournalView({ entries, pinnedCount, tags, sessionFiles, offline }) {
  return `
    <div class="journal-layout journal-layout--workspace">
      <section class="card journal-hero-card journal-hero-card--refined journal-workspace-header">
        <div class="journal-hero-card__copy">
          <p class="eyebrow">Diario di campagna</p>
          <h2>Cronaca dell’avventura</h2>
          <p class="muted">Appunti, indizi e documenti sempre nello stesso spazio.</p>
        </div>
        <div class="journal-hero-card__stats" aria-label="Statistiche diario">
          <span><strong>${entries.length}</strong> voci</span>
          <span><strong>${pinnedCount}</strong> in evidenza</span>
          <span><strong>${tags.length}</strong> tag</span>
          <span><strong>${sessionFiles.length}</strong> file</span>
        </div>
      </section>
      <section class="card journal-section-card journal-section-card--entries journal-section-card--refined">
        <header class="card-header journal-card-header">
          <div>
            <p class="eyebrow">Cronache e appunti</p>
            <p class="muted">Cerca, consulta e aggiorna le voci dell’avventura.</p>
          </div>
          <button class="icon-button icon-button--add" data-add-entry aria-label="Nuova voce" title="Nuova voce">
            <span aria-hidden="true">+</span>
          </button>
        </header>
        <div class="filters journal-filters-row">
          <label class="journal-search-field ui-field ui-search-field">
            <span class="ui-field__label">Cerca</span>
            <input class="ui-control ui-control--search" type="search" placeholder="Cerca per titolo o contenuto" data-search />
          </label>
          <button data-add-tag class="cb__ghost journal-tag-button" aria-label="Gestisci tag" title="Gestisci tag">
            <span aria-hidden="true">🏷️</span> Tag
          </button>
        </div>
        <div data-journal-list></div>
      </section>

      <section class="card journal-section-card journal-section-card--files journal-section-card--refined">
        <header class="card-header journal-card-header">
          <div>
            <p class="eyebrow">Archivio sessioni</p>
            <p class="muted">PDF, mappe e handout pronti da consultare.</p>
          </div>
          <button class="icon-button" type="button" data-upload-session-file aria-label="Carica file sessione" title="Carica file sessione (PDF)">
            <span aria-hidden="true">📎</span>
          </button>
        </header>
        <input type="file" accept="application/pdf,.pdf" hidden data-session-file-input />
        <p class="journal-upload-feedback" data-upload-feedback>${offline ? 'Modalità offline: upload non disponibile.' : 'Carica un PDF di sessione per salvarlo nel diario.'}</p>
        <div data-session-files-list></div>
      </section>
    </div>
  `;
}
