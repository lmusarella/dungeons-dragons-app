import { openFormModal } from '../../../../shared/ui/components.js';
import { escapeHtml } from '../../../../shared/utils/html.js';
import { fetchSharedSpellSources, searchSharedSpells } from '../../services/spellbook.repository.js';
import { expandSpellSourceSelection, groupSpellSources, normalizeSpellSchool } from './spells.model.js';
import { openSpellQuickDetailModal } from './quickDetail/quickDetail.controller.js';
export async function openSharedSpellPicker(present = openFormModal, { defaultRulesVersion = '2014', canPrepare = true, onCreateSpell = null } = {}) {
  const SCHOOLS = ['', 'Abiurazione', 'Ammaliamento', 'Divinazione', 'Evocazione', 'Illusione', 'Invocazione', 'Necromanzia', 'Trasmutazione'];
  const CASTER_CLASSES = ['mago', 'warlock', 'stregone', 'chierico', 'druido', 'ranger', 'artefice', 'paladino', 'bardo'];
  const PAGE_SIZE = 24;
  const initialRulesVersion = ['2014', '2024'].includes(String(defaultRulesVersion)) ? String(defaultRulesVersion) : '2014';
  const content = document.createElement('div');
  content.className = 'shared-spell-picker';
  content.innerHTML = `
    <section class="shared-spell-picker__filters" aria-label="Filtri incantesimi">
      <div class="shared-spell-picker__search-wrap">
        <label class="shared-spell-picker__search ui-field ui-search-field">
          <span class="ui-field__label">Cerca per nome</span>
          <input class="ui-control ui-control--search" type="search" name="spell_query" placeholder="Scrivi il nome di un incantesimo..." autocomplete="off" />
        </label>
      </div>
      <div class="shared-spell-picker__filter-toolbar">
        <label class="field">
          <span>Scuola</span>
          <select name="spell_school_filter">
            ${SCHOOLS.map((school) => `<option value="${school}">${school || 'Tutte le scuole'}</option>`).join('')}
          </select>
        </label>
        <details class="spell-manual-filter shared-spell-picker__source-filter" data-picker-source-filter>
          <summary><span>Manuali</span><strong data-picker-source-summary>Tutti</strong></summary>
          <div class="spell-manual-filter__options" data-picker-source-options>
            <span class="muted">Caricamento manuali…</span>
          </div>
        </details>
        <div class="shared-spell-picker__edition-filter" role="group" aria-label="Edizione delle regole">
          <span class="shared-spell-picker__filter-label">Regole</span>
          <div>
            <button type="button" data-picker-version="2014" aria-pressed="${initialRulesVersion === '2014'}" class="${initialRulesVersion === '2014' ? 'is-active' : ''}">2014</button>
            <button type="button" data-picker-version="2024" aria-pressed="${initialRulesVersion === '2024'}" class="${initialRulesVersion === '2024' ? 'is-active' : ''}">2024</button>
          </div>
        </div>
        <div class="shared-spell-picker__property-filter" role="group" aria-label="Proprietà incantesimo">
          <div>
            <button type="button" data-picker-property="concentration" aria-pressed="false">Concentrazione</button>
            <button type="button" data-picker-property="ritual" aria-pressed="false">Rituale</button>
          </div>
        </div>
      </div>
      <div class="shared-spell-picker__levels" role="group" aria-label="Filtra per livello">
        <span class="shared-spell-picker__filter-label">Livello</span>
        <div>
          <button type="button" data-picker-level="0" aria-pressed="false">Trucchetti</button>
          ${Array.from({ length: 9 }, (_, index) => `<button type="button" data-picker-level="${index + 1}" aria-pressed="false">${index + 1}°</button>`).join('')}
        </div>
      </div>
      <div class="shared-spell-picker__classes">
        <span class="shared-spell-picker__filter-label">Classi</span>
        <div class="shared-spell-picker__class-list">
          ${CASTER_CLASSES.map((casterClass) => `
            <label class="shared-spell-picker__class-chip">
              <input type="checkbox" name="spell_caster_filter" value="${casterClass}" />
              <span>${casterClass}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <button type="button" class="cb__ghost shared-spell-picker__reset" data-reset-spell-filters>Azzera filtri</button>
    </section>
    <div class="shared-spell-picker__workspace">
      <section class="shared-spell-picker__results" aria-label="Risultati ricerca">
        <div class="shared-spell-picker__results-header">
          <div>
            <strong data-spell-results-title>Incantesimi</strong>
            <span class="muted" data-spell-results-count>Caricamento...</span>
          </div>
          <div class="shared-spell-picker__selection-summary">
            <strong data-spell-selected-count>0 selezionati</strong>
            <button type="button" class="cb__ghost" data-clear-spell-selection hidden>Deseleziona</button>
          </div>
        </div>
        <div class="shared-spell-picker__list" data-spell-results aria-live="polite"></div>
        <nav class="catalog-pagination shared-spell-picker__paging" data-spell-pagination aria-label="Pagine incantesimi" hidden>
          <button type="button" data-spell-page="previous">‹ Precedente</button>
          <span><strong data-spell-page-label>Pagina 1</strong><small data-spell-page-range></small></span>
          <button type="button" data-spell-page="next">Successiva ›</button>
        </nav>
      </section>
    </div>
  `;

  const queryInput = content.querySelector('input[name="spell_query"]');
  const schoolSelect = content.querySelector('select[name="spell_school_filter"]');
  const sourceOptions = content.querySelector('[data-picker-source-options]');
  const sourceSummary = content.querySelector('[data-picker-source-summary]');
  const resultsEl = content.querySelector('[data-spell-results]');
  const resultsCountEl = content.querySelector('[data-spell-results-count]');
  const selectedCountEl = content.querySelector('[data-spell-selected-count]');
  const clearSelectionButton = content.querySelector('[data-clear-spell-selection]');
  const pagination = content.querySelector('[data-spell-pagination]');
  const pageLabel = content.querySelector('[data-spell-page-label]');
  const pageRange = content.querySelector('[data-spell-page-range]');
  const previousPageButton = content.querySelector('[data-spell-page="previous"]');
  const nextPageButton = content.querySelector('[data-spell-page="next"]');
  let loadSequence = 0;
  let searchTimer = null;
  let submitButtons = [];
  let selectedLevel = '';
  let selectedRulesVersion = initialRulesVersion;
  let currentPage = 1;
  let totalResults = 0;
  let totalPages = 1;
  const selectedProperties = new Set();
  const selectedSpells = new Map();
  const selectedSourceKeys = new Set();
  let sourceGroups = [];
  let sourceLoadSequence = 0;

  const formatSpellLevel = (level) => Number(level) === 0 ? 'Trucchetto' : `Livello ${level}`;
  const syncPagination = () => {
    totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
    pagination.hidden = totalResults <= PAGE_SIZE;
    pageLabel.textContent = `Pagina ${currentPage} di ${totalPages}`;
    const first = totalResults ? ((currentPage - 1) * PAGE_SIZE) + 1 : 0;
    const last = Math.min(currentPage * PAGE_SIZE, totalResults);
    pageRange.textContent = totalResults ? `${first}–${last} di ${totalResults}` : 'Nessun risultato';
    previousPageButton.disabled = currentPage <= 1;
    nextPageButton.disabled = currentPage >= totalPages;
  };
  const setSubmitState = () => {
    const count = selectedSpells.size;
    submitButtons.forEach((button) => { button.disabled = count === 0; });
    const preparedButton = submitButtons.find((button) => button.value === 'prepared');
    const alwaysButton = submitButtons.find((button) => button.value === 'always');
    const countLabel = count ? ` ${count}` : '';
    if (preparedButton) preparedButton.textContent = `Aggiungi${countLabel} come preparati`;
    if (alwaysButton) alwaysButton.textContent = `Aggiungi${countLabel} come sempre preparati`;
    if (selectedCountEl) selectedCountEl.textContent = `${count} ${count === 1 ? 'selezionato' : 'selezionati'}`;
    if (clearSelectionButton) clearSelectionButton.hidden = count === 0;
  };
  const loadSourceOptions = async () => {
    const sequence = ++sourceLoadSequence;
    sourceOptions.setAttribute('aria-busy', 'true');
    try {
      const sources = await fetchSharedSpellSources({ rulesVersion: selectedRulesVersion });
      if (sequence !== sourceLoadSequence) return;
      sourceGroups = groupSpellSources(sources);
      const availableKeys = new Set(sourceGroups.map((group) => group.key));
      [...selectedSourceKeys].forEach((key) => { if (!availableKeys.has(key)) selectedSourceKeys.delete(key); });
      sourceOptions.innerHTML = sourceGroups.length
        ? sourceGroups.map((group) => `
          <label class="spell-manual-filter__option">
            <input type="checkbox" value="${escapeHtml(group.key)}" ${selectedSourceKeys.has(group.key) ? 'checked' : ''} />
            <span>${escapeHtml(group.label)}</span>
          </label>`).join('')
        : '<span class="muted">Nessun manuale disponibile</span>';
    } catch (error) {
      if (sequence !== sourceLoadSequence) return;
      sourceGroups = [];
      selectedSourceKeys.clear();
      sourceOptions.innerHTML = '<span class="muted">Manuali non disponibili</span>';
    } finally {
      if (sequence === sourceLoadSequence) sourceOptions.removeAttribute('aria-busy');
      sourceSummary.textContent = selectedSourceKeys.size
        ? (selectedSourceKeys.size === 1 ? sourceGroups.find((group) => selectedSourceKeys.has(group.key))?.label || '1' : `${selectedSourceKeys.size} scelti`)
        : 'Tutti';
    }
  };

  const syncVisibleSelection = () => {
    content.querySelectorAll('[data-shared-spell-id]').forEach((card) => {
      const selected = selectedSpells.has(String(card.dataset.sharedSpellId));
      card.classList.toggle('is-selected', selected);
      const toggle = card.querySelector('[data-spell-selection-toggle]');
      toggle?.classList.toggle('is-active', selected);
      toggle?.setAttribute('aria-pressed', String(selected));
      const marker = card.querySelector('[data-spell-selection-marker]');
      if (marker) marker.textContent = selected ? 'Selezionato' : 'Seleziona';
    });
    setSubmitState();
  };

  const clearSelection = () => {
    selectedSpells.clear();
    syncVisibleSelection();
  };

  const selectSpell = (spell, card) => {
    const spellId = String(spell.id);
    selectedSpells.has(spellId) ? selectedSpells.delete(spellId) : selectedSpells.set(spellId, spell);
    syncVisibleSelection();
    card?.focus({ preventScroll: true });
  };

  const renderResults = (items, total) => {
    resultsEl.innerHTML = '';
    totalResults = Number(total) || 0;
    resultsCountEl.textContent = `${total} ${total === 1 ? 'risultato' : 'risultati'}`;
    syncPagination();
    if (!items.length) {
      resultsEl.innerHTML = `
        <div class="shared-spell-picker__state">
          <span aria-hidden="true">⌕</span>
          <strong>Nessun incantesimo trovato</strong>
          <p>Prova a cambiare il nome o ad azzerare uno dei filtri.</p>
        </div>
      `;
      return;
    }
    items.forEach((spell) => {
      const card = document.createElement('article');
      card.className = 'shared-spell-picker__spell prepared-spells-modal__spell play-card play-card--spell';
      card.dataset.sharedSpellId = spell.id;
      const isSelected = selectedSpells.has(String(spell.id));
      if (isSelected) card.classList.add('is-selected');
      const surface = document.createElement('button');
      surface.type = 'button';
      surface.className = 'play-card__surface shared-spell-picker__detail-surface';
      surface.setAttribute('aria-label', `Mostra i dettagli di ${spell.name}`);
      const main = document.createElement('header');
      main.className = 'play-card__header prepared-spells-modal__spell-heading shared-spell-picker__spell-main';
      const meta = document.createElement('span');
      meta.className = 'play-card__eyebrow';
      meta.textContent = [formatSpellLevel(spell.level), normalizeSpellSchool(spell.school) || 'Scuola non indicata'].join(' · ');
      const name = document.createElement('strong');
      name.className = 'play-card__title';
      name.textContent = spell.name;
      main.append(meta, name);
      const openArrow = document.createElement('span');
      openArrow.className = 'shared-spell-picker__spell-arrow';
      openArrow.setAttribute('aria-hidden', 'true');
      openArrow.textContent = '›';
      surface.append(main, openArrow);
      surface.addEventListener('click', () => openSpellQuickDetailModal(null, spell, null, { present }));

      const footer = document.createElement('footer');
      footer.className = 'play-card__footer prepared-spells-modal__card-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = `play-card__button play-card__button--primary shared-spell-picker__select ${isSelected ? 'is-active' : ''}`;
      toggle.dataset.spellSelectionToggle = '';
      toggle.setAttribute('aria-pressed', String(isSelected));
      toggle.innerHTML = `<span class="prepared-spells-modal__check" aria-hidden="true">✓</span><span data-spell-selection-marker>${isSelected ? 'Selezionato' : 'Seleziona'}</span>`;
      toggle.addEventListener('click', () => selectSpell(spell, toggle));
      footer.append(toggle);
      card.append(surface, footer);
      resultsEl.appendChild(card);
    });
  };

  const loadResults = async (page = currentPage) => {
    const sequence = ++loadSequence;
    currentPage = Math.max(1, Number(page) || 1);
    pagination.hidden = true;
    resultsEl.innerHTML = `
      <div class="shared-spell-picker__state shared-spell-picker__state--loading">
        <span class="shared-spell-picker__spinner" aria-hidden="true"></span>
        <strong>Ricerca in corso...</strong>
      </div>
    `;
    resultsCountEl.textContent = 'Caricamento...';
    const selectedClasses = Array.from(content.querySelectorAll('input[name="spell_caster_filter"]:checked')).map((el) => el.value);
    try {
      const request = {
        query: queryInput.value,
        rulesVersion: selectedRulesVersion,
        level: selectedLevel,
        school: schoolSelect.value,
        sources: expandSpellSourceSelection(sourceGroups, selectedSourceKeys),
        casterClasses: selectedClasses,
        concentration: selectedProperties.has('concentration') ? true : '',
        ritual: selectedProperties.has('ritual') ? true : '',
        pageSize: PAGE_SIZE
      };
      const result = await searchSharedSpells({ ...request, page: currentPage });
      if (sequence !== loadSequence) return;
      totalResults = Number(result.total) || 0;
      totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
      if (currentPage > totalPages) return loadResults(totalPages);
      renderResults(result.items || [], totalResults);
      resultsEl.scrollTop = 0;
    } catch (error) {
      if (sequence !== loadSequence) return;
      resultsCountEl.textContent = 'Errore di caricamento';
      resultsEl.innerHTML = `
        <div class="shared-spell-picker__state shared-spell-picker__state--error">
          <span aria-hidden="true">!</span>
          <strong>Impossibile caricare gli incantesimi</strong>
          <p>Controlla la connessione e riprova.</p>
          <button type="button" class="cb__ghost" data-retry-spells>Riprova</button>
        </div>
      `;
      resultsEl.querySelector('[data-retry-spells]')?.addEventListener('click', () => void loadResults());
    }
  };

  const refreshFromFirstPage = () => {
    void loadResults(1);
  };
  queryInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(refreshFromFirstPage, 250);
  });
  schoolSelect.addEventListener('change', refreshFromFirstPage);
  sourceOptions.addEventListener('change', (event) => {
    const checkbox = event.target.closest('input[type="checkbox"]');
    if (!checkbox) return;
    checkbox.checked ? selectedSourceKeys.add(checkbox.value) : selectedSourceKeys.delete(checkbox.value);
    sourceSummary.textContent = selectedSourceKeys.size
      ? (selectedSourceKeys.size === 1 ? sourceGroups.find((group) => selectedSourceKeys.has(group.key))?.label || '1' : `${selectedSourceKeys.size} scelti`)
      : 'Tutti';
    refreshFromFirstPage();
  });
  content.querySelectorAll('[data-picker-version]').forEach((button) => button.addEventListener('click', () => {
    const nextRulesVersion = button.dataset.pickerVersion;
    if (nextRulesVersion !== selectedRulesVersion) {
      selectedRulesVersion = nextRulesVersion;
      clearSelection();
    }
    content.querySelectorAll('[data-picker-version]').forEach((entry) => {
      const active = entry.dataset.pickerVersion === selectedRulesVersion;
      entry.classList.toggle('is-active', active);
      entry.setAttribute('aria-pressed', String(active));
    });
    selectedSourceKeys.clear();
    void loadSourceOptions();
    refreshFromFirstPage();
  }));
  content.querySelectorAll('[data-picker-level]').forEach((button) => button.addEventListener('click', () => {
    const level = button.dataset.pickerLevel || '';
    selectedLevel = selectedLevel === level ? '' : level;
    content.querySelectorAll('[data-picker-level]').forEach((entry) => {
      const active = entry.dataset.pickerLevel === selectedLevel;
      entry.classList.toggle('is-active', active);
      entry.setAttribute('aria-pressed', String(active));
    });
    refreshFromFirstPage();
  }));
  content.querySelectorAll('[data-picker-property]').forEach((button) => button.addEventListener('click', () => {
    const property = button.dataset.pickerProperty;
    selectedProperties.has(property) ? selectedProperties.delete(property) : selectedProperties.add(property);
    button.classList.toggle('is-active', selectedProperties.has(property));
    button.setAttribute('aria-pressed', String(selectedProperties.has(property)));
    refreshFromFirstPage();
  }));
  content.querySelectorAll('input[name="spell_caster_filter"]').forEach((control) => control.addEventListener('change', refreshFromFirstPage));
  clearSelectionButton?.addEventListener('click', clearSelection);
  previousPageButton?.addEventListener('click', () => void loadResults(currentPage - 1));
  nextPageButton?.addEventListener('click', () => void loadResults(currentPage + 1));
  content.querySelector('[data-reset-spell-filters]')?.addEventListener('click', () => {
    queryInput.value = '';
    selectedLevel = '';
    selectedRulesVersion = initialRulesVersion;
    selectedProperties.clear();
    schoolSelect.value = '';
    selectedSourceKeys.clear();
    content.querySelectorAll('input[name="spell_caster_filter"]').forEach((control) => { control.checked = false; });
    content.querySelectorAll('[data-picker-level], [data-picker-property]').forEach((button) => {
      button.classList.remove('is-active');
      button.setAttribute('aria-pressed', 'false');
    });
    content.querySelectorAll('[data-picker-version]').forEach((button) => {
      const active = button.dataset.pickerVersion === selectedRulesVersion;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    void loadSourceOptions();
    queryInput.focus();
    refreshFromFirstPage();
  });
  const formData = await present({
    title: 'Scegli un incantesimo dalla raccolta',
    submitLabel: 'Aggiungi come sempre preparati',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--form', 'modal-card--shared-spell-picker'],
    onOpen: ({ modal, formEl }) => {
      let createButton = null;
      let headerActionHost = null;
      if (typeof onCreateSpell === 'function') {
        const sheetActions = modal?.querySelector(':scope > .modal-header .sheet-modal-actions');
        let headerActions = modal?.querySelector('[data-form-header-actions]');
        if (sheetActions && modal?.classList.contains('sheet-detail--inline')) {
          headerActionHost = document.createElement('div');
          headerActionHost.className = 'modal-header__actions shared-spell-picker__header-actions';
          headerActionHost.dataset.formHeaderActions = '';
          sheetActions.prepend(headerActionHost);
          headerActions = headerActionHost;
        }
        if (headerActions) {
          createButton = document.createElement('button');
          createButton.type = 'button';
          createButton.className = 'cb__ghost shared-spell-picker__create-action';
          createButton.innerHTML = '<span aria-hidden="true">＋</span><strong>Crea incantesimo</strong>';
          createButton.addEventListener('click', () => {
            onCreateSpell();
          });
          headerActions.prepend(createButton);
        }
      }
      const primaryButton = modal.querySelector('[data-form-submit]');
      const actions = primaryButton?.closest('.modal-actions__right') || primaryButton?.parentElement;
      const preparedButton = canPrepare ? document.createElement('button') : null;
      if (preparedButton) {
        preparedButton.type = 'submit';
        preparedButton.classList.add('cb__ghost', 'shared-spell-picker__assignment-submit', 'shared-spell-picker__assignment-submit--prepared');
        preparedButton.name = 'assignment_prep_state';
        preparedButton.value = 'prepared';
        if (formEl?.id) preparedButton.setAttribute('form', formEl.id);
      }
      const alwaysButton = primaryButton;
      if (alwaysButton) {
        alwaysButton.name = 'assignment_prep_state';
        alwaysButton.value = 'always';
        alwaysButton.classList.add('shared-spell-picker__assignment-submit', 'shared-spell-picker__assignment-submit--always');
        if (preparedButton) actions?.insertBefore(preparedButton, alwaysButton);
      }
      submitButtons = [preparedButton, alwaysButton].filter(Boolean);
      setSubmitState();
      queryInput.focus();
      void loadSourceOptions();
      void loadResults(1);
      return () => {
        window.clearTimeout(searchTimer);
        preparedButton?.remove();
        alwaysButton?.removeAttribute('name');
        alwaysButton?.removeAttribute('value');
        alwaysButton?.classList.remove('shared-spell-picker__assignment-submit', 'shared-spell-picker__assignment-submit--always');
        createButton?.remove();
        headerActionHost?.remove();
        submitButtons = [];
      };
    }
  });
  if (!formData) return null;
  const assignmentState = formData.get('assignment_prep_state') === 'prepared' ? 'prepared' : 'always';
  return [...selectedSpells.values()].map((spell) => ({ ...spell, assignment_prep_state: assignmentState }));
}

