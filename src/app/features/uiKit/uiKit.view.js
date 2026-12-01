import { escapeHtml } from '../../shared/utils/html.js';
import { groupMode, isGroupDecided, selectedVariantIds, selectedVariants } from './uiKit.model.js';

export const variantLetter = (index) => String.fromCharCode(65 + index);

export function buildUiKitShell(sections, choices) {
  const decided = sections.flatMap((section) => section.groups)
    .filter((group) => groupMode(group) !== 'reference' && isGroupDecided(group, choices[group.id])).length;
  return `<section class="uikit ui-browser-layout">
    <aside class="uikit-nav ui-browser-nav" aria-label="Sezioni del test book">
      <header class="uikit-nav__header">
        <small>Test book</small>
        <h1>Componenti UI</h1>
        <p>Ogni gruppo mostra tutte le varianti oggi presenti nell'app. Scegli quella da uniformare.</p>
      </header>
      <nav class="uikit-nav__list ui-browser-nav__list">
        ${sections.map((section) => `<button type="button" class="uikit-nav__item ui-browser-nav__item" data-uikit-section="${section.id}">
          <span class="uikit-nav__icon ui-browser-nav__icon" aria-hidden="true">${section.icon}</span>
          <span class="uikit-nav__copy ui-browser-nav__copy"><strong>${escapeHtml(section.title)}</strong><small>${section.groups.length} gruppi · ${section.groups.reduce((total, group) => total + group.variants.length, 0)} varianti</small></span>
          <span class="uikit-nav__badge" data-uikit-badge="${section.id}"></span>
        </button>`).join('')}
        <button type="button" class="uikit-nav__item ui-browser-nav__item uikit-nav__item--summary" data-uikit-section="summary">
          <span class="uikit-nav__icon ui-browser-nav__icon" aria-hidden="true">✓</span>
          <span class="uikit-nav__copy ui-browser-nav__copy"><strong>Riepilogo scelte</strong><small data-uikit-summary-count>${decided} gruppi decisi</small></span>
        </button>
      </nav>
    </aside>
    <main class="uikit-main ui-browser-main" data-uikit-main></main>
  </section>`;
}

function variantFooter(variant) {
  const rows = [
    variant.usedIn?.length ? ['Usato in', variant.usedIn.map(escapeHtml).join(' · ')] : null,
    variant.componentClasses?.length ? ['Componente UI', variant.componentClasses.map((name) => `<code>${escapeHtml(name)}</code>`).join(' ')] : null,
    variant.contextClasses?.length ? ['Contesto', variant.contextClasses.map((name) => `<code>${escapeHtml(name)}</code>`).join(' ')] : null,
    variant.classes?.length ? ['Classi', variant.classes.map((name) => `<code>${escapeHtml(name)}</code>`).join(' ')] : null,
    variant.componentSource ? ['Stile UI', `<code>${escapeHtml(variant.componentSource)}</code>`] : null,
    variant.source ? ['File', `<code>${escapeHtml(variant.source)}</code>`] : null,
    variant.notes ? ['Note', escapeHtml(variant.notes)] : null
  ].filter(Boolean);
  return rows.length ? `<dl class="uikit-variant__meta">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>` : '';
}

export function buildGroupView(group, choice = {}) {
  const mode = groupMode(group);
  const selected = new Set(selectedVariantIds(group, choice));
  const isReference = mode === 'reference';
  const modeLabel = mode === 'multiple' ? 'Puoi mantenerne più di una' : isReference ? 'Solo riferimento' : 'Scegli uno standard';
  return `<section class="uikit-group" id="uikit-group-${group.id}" data-uikit-group="${group.id}" data-uikit-mode="${mode}">
    <header class="uikit-group__header">
      <div><h2>${escapeHtml(group.title)}</h2>${group.description ? `<p>${escapeHtml(group.description)}</p>` : ''}</div>
      <span class="uikit-group__meta"><span class="uikit-group__mode">${modeLabel}</span><span class="uikit-group__count">${group.variants.length} ${group.variants.length === 1 ? 'variante' : 'varianti'}</span></span>
    </header>
    <div class="uikit-variants ${group.layout ? `uikit-variants--${group.layout}` : ''}">
      ${group.variants.map((variant, index) => `<article class="uikit-variant ${selected.has(variant.id) ? 'is-chosen' : ''}" data-uikit-variant="${variant.id}">
        <header class="uikit-variant__header">
          <span class="uikit-variant__tag">${variantLetter(index)}</span>
          <h3>${escapeHtml(variant.name)}</h3>
          ${isReference ? '' : `<button type="button" class="uikit-choose" data-uikit-choose="${variant.id}" aria-pressed="${selected.has(variant.id)}"><span aria-hidden="true">★</span><span data-uikit-choose-label>${mode === 'multiple' ? selected.has(variant.id) ? 'Mantenuta' : 'Mantieni' : selected.has(variant.id) ? 'Scelta' : 'Scegli'}</span></button>`}
        </header>
        <div class="uikit-variant__preview uikit-variant__preview--${variant.surface || 'page'}" data-uikit-preview></div>
        ${variantFooter(variant)}
      </article>`).join('')}
    </div>
    ${isReference ? '' : `<label class="uikit-note"><span>Note su questo gruppo</span><textarea rows="2" data-uikit-note placeholder="Es. voglio la variante B ma con i pulsanti più grandi…">${escapeHtml(choice.note || '')}</textarea></label>`}
  </section>`;
}

export function buildSectionView(section, choices) {
  return `<header class="uikit-section-header">
    <span class="uikit-section-header__icon" aria-hidden="true">${section.icon}</span>
    <div><h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.summary)}</p></div>
  </header>
  <nav class="uikit-group-index" aria-label="Gruppi della sezione">
    ${section.groups.map((group) => `<a href="#uikit-group-${group.id}" data-uikit-jump="${group.id}">${escapeHtml(group.title)}</a>`).join('')}
  </nav>
  ${section.groups.map((group) => buildGroupView(group, choices[group.id])).join('')}`;
}

export function summaryEntries(sections, choices) {
  return sections.flatMap((section) => section.groups.filter((group) => groupMode(group) !== 'reference').map((group, groupIndex) => {
    const choice = choices[group.id] || {};
    const variants = selectedVariants(group, choice);
    return {
      section: section.title,
      group: group.title,
      groupIndex,
      variants,
      selections: variants.map((variant) => ({ variant, letter: variantLetter(group.variants.indexOf(variant)) })),
      note: choice.note || ''
    };
  }));
}

export function summaryText(entries) {
  return entries.filter((entry) => entry.variants.length || entry.note).map((entry) => {
    const choice = entry.selections.length
      ? entry.selections.map(({ variant, letter }) => `variante ${letter} — ${variant.name}`).join('; ')
      : 'nessuna variante scelta';
    return `- ${entry.section} › ${entry.group}: ${choice}${entry.note ? ` (nota: ${entry.note})` : ''}`;
  }).join('\n');
}

export function buildSummaryView(sections, choices) {
  const entries = summaryEntries(sections, choices);
  const decided = entries.filter((entry) => entry.variants.length || entry.note);
  const pending = entries.filter((entry) => !entry.variants.length && !entry.note);
  return `<header class="uikit-section-header">
    <span class="uikit-section-header__icon" aria-hidden="true">✓</span>
    <div><h2>Riepilogo scelte</h2><p>Le scelte sono salvate nel browser. Copia il testo e incollalo per dire quali varianti uniformare in tutto il progetto.</p></div>
  </header>
  <div class="uikit-summary__actions">
    <button type="button" class="cb__primary" data-uikit-copy ${decided.length ? '' : 'disabled'}>Copia riepilogo</button>
    <button type="button" class="cb__ghost" data-uikit-clear ${decided.length ? '' : 'disabled'}>Azzera tutte le scelte</button>
  </div>
  <section class="uikit-summary">
    <h3>Decisi (${decided.length})</h3>
    ${decided.length ? `<ul class="uikit-summary__list">${decided.map((entry) => `<li><span class="uikit-summary__where">${escapeHtml(entry.section)} › ${escapeHtml(entry.group)}</span><strong>${entry.selections.length ? entry.selections.map(({ variant, letter }) => `${letter} · ${escapeHtml(variant.name)}`).join(' · ') : 'Solo nota'}</strong>${entry.note ? `<em>${escapeHtml(entry.note)}</em>` : ''}</li>`).join('')}</ul>` : '<p class="uikit-summary__empty">Nessuna scelta ancora: apri una sezione e seleziona le varianti da mantenere.</p>'}
    <h3>Da decidere (${pending.length})</h3>
    <ul class="uikit-summary__list uikit-summary__list--pending">${pending.map((entry) => `<li><span class="uikit-summary__where">${escapeHtml(entry.section)}</span><strong>${escapeHtml(entry.group)}</strong></li>`).join('')}</ul>
  </section>`;
}
