

export function buildJournalView({ entries, pinnedCount, tags, sessionFiles, offline }) {
  return `
    <div class="journal-layout journal-layout--workspace">
      <section class="concept-panel journal-section-card journal-section-card--entries">
        <header>
          <h2>Appunti</h2>
          <div><button class="concept-section-link concept-health-edit" type="button" data-add-entry aria-label="Nuovo appunto"><span>Nuovo</span><b aria-hidden="true">＋</b></button></div>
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

      <section class="concept-panel journal-section-card journal-section-card--files">
        <header>
          <h2>Documentale</h2>
          <div><button class="concept-section-link concept-health-edit" type="button" data-upload-session-file aria-label="Carica documento PDF"><span>Carica</span><b aria-hidden="true">＋</b></button></div>
        </header>
        <input type="file" accept="application/pdf,.pdf" hidden data-session-file-input />
        <p class="journal-upload-feedback" data-upload-feedback>${offline ? 'Modalità offline: upload non disponibile.' : 'Carica un PDF di sessione per salvarlo nel diario.'}</p>
        <div data-session-files-list></div>
      </section>
    </div>
  `;
}
