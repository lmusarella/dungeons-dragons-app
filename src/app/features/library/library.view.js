import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { getCategoryLabel } from '../home/shortcuts/inventory/utils.js';
import { normalizeSpellSchool } from '../home/shortcuts/spells/spells.model.js';

export function buildLibraryView(canManageCatalog, SPELL_SCHOOLS, SPELL_CASTER_CLASSES, itemCategories) {
  return `
    <section class="auth-screen character-select-view library-view">
      <div class="card character-select-card library-shell library-shell--refined">
        <header class="character-select-header library-hero library-hero--refined">
          <div class="library-hero__copy">
            <span class="library-hero__icon" aria-hidden="true">☷</span>
            <div>
              <span class="library-hero__eyebrow">Compendio condiviso</span>
              <h1 class="title-car-select">Archivio centralizzato</h1>
              <p class="muted">Un solo posto per incantesimi e oggetti riutilizzabili in tutte le schede.</p>
            </div>
          </div>
          <div class="library-hero__actions">
            ${canManageCatalog ? `
              <button class="cb__primary library-add-button" type="button" data-library-add-spell><span>＋</span> Nuovo incantesimo</button>
              <button class="cb__primary library-add-button" type="button" data-library-add-item hidden><span>＋</span> Nuovo oggetto</button>
            ` : '<span class="library-readonly-badge"><span aria-hidden="true">◈</span> Catalogo in consultazione</span>'}
          </div>
        </header>

        <nav class="library-mode-tabs" aria-label="Sezioni del compendio">
          <button type="button" class="is-active" data-library-tab="spells" aria-pressed="true"><span>✦</span><strong>Incantesimi</strong><small>Grimorio condiviso</small></button>
          <button type="button" data-library-tab="items" aria-pressed="false"><span>♙</span><strong>Oggetti</strong><small>Equipaggiamento e tesori</small></button>
        </nav>

        <section class="library-pane is-active" data-library-pane="spells">
          <div class="library-filter-panel library-filter-panel--refined library-filter-panel--shortcut">
            <div class="library-search-line library-search-line--spells">
              <label class="ui-field ui-search-field"><span class="ui-field__label">Nome</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca un incantesimo…" data-spell-query /></label>
              <label class="library-compact-select"><span>Scuola</span><select class="ui-control ui-control--search" data-spell-school><option value="">Tutte</option>${SPELL_SCHOOLS.map((school) => `<option>${school}</option>`).join('')}</select></label>
              <details class="spell-manual-filter library-manual-filter" data-library-source-filter>
                <summary><span>Manuali</span><strong data-spell-source-summary>Tutti</strong></summary>
                <div class="spell-manual-filter__options" data-spell-source-options></div>
              </details>
              <div class="library-version-switch" role="group" aria-label="Versione delle regole">
                <span>Regole</span><div><button type="button" class="is-active" data-spell-version="2014" aria-pressed="true">2014</button><button type="button" data-spell-version="2024" aria-pressed="false">2024</button></div>
              </div>
              <button type="button" class="library-reset-button" data-reset-spells>↺ Azzera</button>
            </div>
            <div class="library-filter-strip library-filter-strip--classes">
              <span class="library-filter-strip__label">Classe</span>
              <div class="library-class-pills">${SPELL_CASTER_CLASSES.map(([value, label]) => `<button type="button" data-spell-class="${value}" aria-pressed="false">${label}</button>`).join('')}</div>
            </div>
            <div class="library-filter-strip">
              <span class="library-filter-strip__label">Livello</span>
              <div class="library-level-pills" data-spell-levels>
                <button type="button" data-level="0" aria-pressed="false">Trucchetti</button>
                ${Array.from({ length: 9 }, (_, index) => `<button type="button" data-level="${index + 1}" aria-pressed="false">${index + 1}°</button>`).join('')}
              </div>
              <div class="library-trait-pills">
                <button type="button" data-spell-trait="concentration" aria-pressed="false">Concentrazione</button>
                <button type="button" data-spell-trait="ritual" aria-pressed="false">Rituale</button>
              </div>
            </div>
          </div>
          <div class="library-results-heading" data-spell-results-heading></div>
          <div class="library-results-grid library-card-grid" data-library-spells></div>
          <div class="library-pagination" data-spell-pagination></div>
        </section>

        <section class="library-pane" data-library-pane="items" hidden>
          <div class="library-filter-panel library-filter-panel--refined library-filter-panel--shortcut">
            <div class="library-search-line library-search-line--items">
              <label class="ui-field ui-search-field"><span class="ui-field__label">Nome</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca un oggetto…" data-item-query /></label>
              <div class="library-trait-pills">
                <button type="button" data-item-trait="magic" aria-pressed="false">Magici</button>
                <button type="button" data-item-trait="equipable" aria-pressed="false">Equipaggiabili</button>
              </div>
              <button type="button" class="library-reset-button" data-reset-items>↺ Azzera</button>
            </div>
            <div class="library-filter-strip library-filter-strip--categories">
              <span class="library-filter-strip__label">Categoria</span>
              <div class="library-category-pills" data-item-categories>
                ${itemCategories.map((category) => `<button type="button" data-category="${escapeHtml(category.value)}" aria-pressed="false">${escapeHtml(category.label)}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="library-results-heading" data-item-results-heading></div>
          <div class="library-results-grid library-card-grid" data-library-items></div>
          <div class="library-pagination" data-item-pagination></div>
        </section>
      </div>
    </section>`;
}

function spellLevelLabel(level) {
  return Number(level) === 0 ? 'Trucchetto' : `${Number(level)}° livello`;
}

export function spellCard(spell) {
  const id = escapeHtml(spell.id);
  const name = escapeHtml(spell.name || 'Incantesimo senza nome');
  const classes = Array.isArray(spell.caster_classes) ? spell.caster_classes.join(' · ') : '';
  return `
    <article class="library-entry-card library-spell-card play-card play-card--spell" data-library-view-spell="${id}" tabindex="0" role="button" aria-label="Apri ${name}">
      <div class="library-entry-card__body">
        <header class="library-entry-card__header">
          <div>
            <span class="library-entry-card__eyebrow">${escapeHtml(spellLevelLabel(spell.level))} · ${escapeHtml(normalizeSpellSchool(spell.school) || 'Scuola non definita')}</span>
            <h3>${name}</h3>
          </div>
          <span class="library-entry-card__edition">${escapeHtml(spell.rules_version || '2024')}</span>
        </header>
        <div class="library-entry-card__meta">
          ${classes ? `<span class="library-entry-card__classes">${escapeHtml(classes)}</span>` : '<span></span>'}
          <span class="library-entry-card__traits">
            ${spell.concentration ? '<i>Concentrazione</i>' : ''}
            ${spell.ritual ? '<i>Rituale</i>' : ''}
          </span>
        </div>
      </div>
    </article>`;
}

export function itemCard(item) {
  const id = escapeHtml(item.id);
  const name = escapeHtml(item.name || 'Oggetto senza nome');
  const image = sanitizeImageUrl(item.image_url);
  return `
    <article class="library-entry-card library-item-card" data-library-view-item="${id}" tabindex="0" role="button" aria-label="Apri ${name}">
      <div class="library-entry-card__body library-item-card__body">
        <div class="library-item-card__media">
          ${image ? `<img src="${image}" alt="" />` : '<span aria-hidden="true">♙</span>'}
        </div>
        <div class="library-item-card__content">
          <header class="library-entry-card__header">
            <div>
              <span class="library-entry-card__eyebrow">${escapeHtml(getCategoryLabel(item.category))}</span>
              <h3>${name}</h3>
            </div>
            ${item.is_magic ? '<span class="library-entry-card__edition is-magic">Magico</span>' : ''}
          </header>
        </div>
      </div>
    </article>`;
}

export function renderPagination(host, page, totalPages, key) {
  if (totalPages <= 1) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = `
    <button type="button" data-library-page="${key}:prev" ${page <= 1 ? 'disabled' : ''}>← Precedente</button>
    <span>Pagina ${page} di ${totalPages}</span>
    <button type="button" data-library-page="${key}:next" ${page >= totalPages ? 'disabled' : ''}>Successiva →</button>`;
}

export function setBusy(list, label) {
  list.innerHTML = `<div class="library-context-loader"><span aria-hidden="true"></span><strong>${escapeHtml(label)}</strong></div>`;
}
