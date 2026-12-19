import { abilityModifier } from '../../shared/utils/resourceFormula.js';
import { ABILITY_KEYS, ABILITY_LABELS_IT, skillList } from '../../shared/constants/character.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { catalogDescription, catalogName, catalogSourceLabel } from '../../shared/domain/catalog.js';
import { entryLabel } from '../startingEquipment/startingEquipment.view.js';
import { renderBundleSection } from '../startingEquipment/bundle.view.js';
import { averageGoldFromFormula, categoryOptions, entryEquipmentType, formatCoins, resolveEquipment } from '../startingEquipment/startingEquipment.model.js';
import { ALIGNMENTS, BREAKDOWN_LABELS, POINT_BUY_BUDGET, POINT_BUY_COST, POINT_BUY_MIN, STANDARD_ARRAY } from './characterBuilder.constants.js';
import { grantsUpToLevel, choiceCountAtLevel, optionLabel, grantOrigin } from './characterBuilder.features.js';
import { getSpellcastingProfile, grantedSpells, isSpellGroup } from './characterBuilder.spells.js';
import { asiRemaining, canAddAsi, canIncreasePointBuy, extractClassSaves, extractOtherProficiencies, parseHitDie, pointBuySpent, validateBaseScores } from './characterBuilder.model.js';

export function buildCharacterBuilderView() {
  return '<section class="cb"><nav class="cb__steps" data-cb-steps></nav><div class="cb__stepbar"><div class="cb__stepbar-copy"><strong data-cb-title></strong><span data-cb-desc></span></div><button type="button" class="cb__cancel" data-cb-cancel>Annulla</button></div><p class="cb__hint" data-cb-hint></p><div class="cb__body" data-cb-body></div></section>';
}

export function buildBuilderSteps(state, steps) {
  return steps.map((step, index) => `<button type="button" class="${index === state.step ? 'is-active' : ''} ${index < state.step || index <= state.maxStep ? 'is-done' : ''}" data-cb-go="${index}" ${index > state.maxStep ? 'disabled' : ''}><b>${index + 1}</b><span>${step.label}</span></button>`).join('');
}

const breakdownLabel = (breakdown = {}) => Object.entries(breakdown).map(([key, value]) => `${value} ${BREAKDOWN_LABELS[key] || key}`).join(' · ');
const skillLabel = (key) => skillList.find((skill) => skill.key === key)?.label || key;
const cleanText = (value) => String(value || '').replace(/\{@\w+\s+([^|}]*)[^}]*\}/g, '$1').replace(/\s+/g, ' ').trim();
const signed = (value) => `${value >= 0 ? '+' : ''}${value}`;

export function createBuilderStepViews(state, derived) {
    const sourceAllowed = (row) => !state.sources || !row.source || state.sources.has(String(row.source));
  const optionList = (key) => (state.options?.[key] || []).filter(sourceAllowed);
  const manualOf = (row) => (row.source ? catalogSourceLabel(row.source) : '');

  const card = ({ id, title, sub, desc, image, selected, attr, source = '', size = '', center = false, compact = false, detail = null }) => {
    const src = sanitizeImageUrl(image);
    const media = compact ? '' : `<span class="cb-card__media">${src ? `<img src="${src}" alt="">` : `<b aria-hidden="true">${escapeHtml(String(title).slice(0, 1))}</b>`}</span>`;
    return `<div class="cb-card-wrap" data-cb-filter-text="${escapeHtml(String(title).toLowerCase())}" data-cb-source="${escapeHtml(String(source))}" data-cb-size="${escapeHtml(String(size))}">
      <button type="button" class="cb-card ${selected ? 'is-selected' : ''} ${center ? 'cb-card--center' : ''} ${compact ? 'cb-card--compact' : ''}" ${attr}="${escapeHtml(id)}">
        ${media}
        <span class="cb-card__body"><strong>${escapeHtml(title)}</strong>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}${desc && !compact ? `<em>${escapeHtml(desc)}</em>` : ''}</span>
      </button>
      ${detail ? `<button type="button" class="cb-card__info" data-cb-detail="${escapeHtml(detail)}:${escapeHtml(id)}" title="Mostra il dettaglio" aria-label="Mostra il dettaglio di ${escapeHtml(title)}">i</button>` : ''}
    </div>`;
  };
  const slide = ({ id, title, sub, desc, image, selected, attr, source = '', size = '', detail = null }) => {
    const src = sanitizeImageUrl(image);
    return `<article class="cb-slide ${selected ? 'is-selected' : ''}" data-cb-slide="${escapeHtml(id)}" data-cb-filter-text="${escapeHtml(String(title).toLowerCase())}" data-cb-source="${escapeHtml(String(source))}" data-cb-size="${escapeHtml(String(size))}">
      <div class="cb-slide__media">${src ? `<img src="${src}" alt="" draggable="false">` : `<b aria-hidden="true">${escapeHtml(String(title).slice(0, 2))}</b>`}${selected ? '<em>Scelta</em>' : ''}${detail ? `<button type="button" class="cb-slide__info" data-cb-detail="${escapeHtml(detail)}:${escapeHtml(id)}" title="Dettagli" aria-label="Dettagli di ${escapeHtml(title)}">i</button>` : ''}</div>
      <div class="cb-slide__body"><strong>${escapeHtml(title)}</strong>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}${desc ? `<p>${escapeHtml(desc)}</p>` : ''}</div>
      <button type="button" class="cb-slide__choose" tabindex="-1" aria-hidden="true" ${attr}="${escapeHtml(id)}"></button>
    </article>`;
  };
  const staticCard = (options, changeAttr, changeText) => `<div class="cb-pick-left">${slide({ ...options, selected: true, attr: 'data-cb-selected-card' }).replace('class="cb-slide ', 'class="cb-slide is-focused is-static ')}<button type="button" class="cb__ghost" ${changeAttr}>${changeText}</button></div>`;
  const slider = (key, slides) => `<div class="cb-slider"><button type="button" class="cb-slider__nav" data-cb-slider-prev aria-label="Precedente">‹</button><div class="cb-slider__track" data-cb-slider="${key}">${slides}</div><span class="cb-slider__count" data-cb-slider-count aria-live="polite"></span><button type="button" class="cb-slider__nav" data-cb-slider-next aria-label="Successivo">›</button></div>`;
  const selectedBar = (label, name, attr, text) => `<div class="cb-selected-bar"><span>${escapeHtml(label)}</span><strong>${escapeHtml(name)}</strong><button type="button" class="cb__ghost" ${attr}>${text}</button></div>`;
  const manualFilters = (rows) => `<div class="cb-filters">${filterBox()}<label class="cb-filter"><span>Manuale</span><select data-cb-filter-source><option value="">Tutti</option>${[...new Set(rows.map((row) => row.source).filter(Boolean))].sort().map((code) => `<option value="${escapeHtml(code)}">${escapeHtml(catalogSourceLabel(code))}</option>`).join('')}</select></label></div>`;
  const descriptionOf = (row) => cleanText(catalogDescription(row)).slice(0, 140);
  const filterBox = () => '<label class="cb-filter ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" data-cb-filter placeholder="Filtra per nome…"></label>';

  const asiEditor = (scope, resolution, choice, evaluation, title) => {
    if (!resolution || resolution.status === 'empty') return '';
    if (resolution.status === 'background') return '';
    if (resolution.status === 'not-applicable') return '';
    const option = evaluation.option;
    const radios = resolution.options.length > 1
      ? `<div class="cb-options">${resolution.options.map((entry) => `<label class="cb-pill"><input type="radio" name="cb-asi-${scope}" data-cb-asi-option="${scope}" value="${escapeHtml(entry.id)}" ${option?.id === entry.id ? 'checked' : ''}><span>${escapeHtml(entry.label)}</span></label>`).join('')}</div>` : '';
    const fixed = option && Object.keys(option.fixed).length ? `<p class="cb-note">${Object.entries(option.fixed).map(([key, value]) => `${ABILITY_LABELS_IT[key]} ${signed(value)}`).join(' · ')}</p>` : '';
    const picks = option ? option.picks.map((pick, pickIndex) => {
      const slots = pick.type === 'weighted' ? pick.weights.length : pick.count;
      const selected = choice.picks?.[pickIndex] || [];
      return `<div class="cb-picks">${Array.from({ length: slots }, (_, slot) => `<label><span>${signed(pick.type === 'weighted' ? pick.weights[slot] : pick.amount)}</span><select data-cb-asi-pick="${scope}" data-pick="${pickIndex}" data-slot="${slot}"><option value="">Scegli…</option>${pick.from.map((key) => `<option value="${key}" ${selected[slot] === key ? 'selected' : ''}>${ABILITY_LABELS_IT[key]}</option>`).join('')}</select></label>`).join('')}</div>`;
    }).join('') : '';
    const messages = [...resolution.warnings, ...evaluation.errors];
    return `<section class="cb-panel"><header><h3>${escapeHtml(title)}</h3></header>${messages.length ? `<ul class="cb-warnings">${messages.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>` : ''}${radios}${fixed}${picks}</section>`;
  };

  return {
    version: () => `<div class="cb-start"><section class="cb-panel cb-start__identity"><header><h3>Identità</h3></header>
      <div class="cb-name"><span class="ui-field__label">Nome del personaggio</span><div class="cb-name__row"><input class="ui-control" data-cb-name value="${escapeHtml(state.name)}" placeholder="Es. Aria Lunargento" autocomplete="off">
        <div class="cb-name__random"><button type="button" class="cb__ghost" data-cb-random-name="f" title="Nome casuale femminile" aria-label="Nome casuale femminile"><b class="cb-gender cb-gender--f" aria-hidden="true">♀</b><span>Casuale</span></button><button type="button" class="cb__ghost" data-cb-random-name="m" title="Nome casuale maschile" aria-label="Nome casuale maschile"><b class="cb-gender cb-gender--m" aria-hidden="true">♂</b><span>Casuale</span></button></div></div></div>
      <div class="cb-field cb-field--small"><span>Livello di classe</span><span class="number-stepper"><button type="button" class="number-stepper__button" data-cb-level-step="-1" ${state.level <= 1 ? 'disabled' : ''} aria-label="Diminuisci livello">−</button><input type="number" data-cb-level min="1" max="20" value="${state.level}"><button type="button" class="number-stepper__button" data-cb-level-step="1" ${state.level >= 20 ? 'disabled' : ''} aria-label="Aumenta livello">+</button></span></div>
      <div class="cb-field"><span>Allineamento</span><div class="cb-align-grid">${ALIGNMENTS.map((entry) => `<button type="button" class="cb-align ${state.alignment === entry ? 'is-selected' : ''}" data-cb-alignment-card="${escapeHtml(entry)}" aria-pressed="${state.alignment === entry}">${escapeHtml(entry)}</button>`).join('')}</div></div>
    </section>
    <section class="cb-panel cb-start__rules"><header><h3>Regole</h3></header>
      <section class="cb-manuals">
        <div class="cb-choices">
          ${['2014', '2024'].map((version) => `<button type="button" class="cb-rule ${state.version === version ? 'is-selected' : ''}" data-cb-version="${version}" aria-pressed="${state.version === version ? 'true' : 'false'}"><span class="cb-rule__check" aria-hidden="true">✓</span><span class="cb-rule__edition">D&amp;D</span><strong>${version}</strong><small>${state.version === version ? 'Selezionata' : 'Seleziona'}</small></button>`).join('')}
        ${state.version ? `<button type="button" class="ui-choice-card ${state.filterSources ? 'is-selected' : ''}" data-cb-filter-sources role="switch" aria-checked="${state.filterSources ? 'true' : 'false'}">
          <span class="ui-choice-card__check" aria-hidden="true">✓</span>
          <span class="ui-choice-card__text"><strong>Filtra manuali concessi</strong><small>${state.filterSources ? `${state.sources ? state.sources.size : 0} su ${state.availableSources.length} manuali attivi` : 'Tutti i manuali sono inclusi'}</small></span>
        </button>` : ''}
        </div>
        ${state.filterSources && state.availableSources.length ? `<div class="cb-manuals__panel">
          <div class="cb-manuals__actions"><button type="button" class="cb__ghost" data-cb-sources-all="1">Seleziona tutti</button><button type="button" class="cb__ghost" data-cb-sources-all="0">Deseleziona tutti</button></div>
          <div class="cb-manuals__grid">${state.availableSources.map((entry) => {
    const label = catalogSourceLabel(entry.code);
    const title = label.replace(/\s*\([^)]*\)$/, '');
    const checked = state.sources?.has(entry.code);
    return `<label class="cb-tile ${checked ? 'is-on' : ''}"><input type="checkbox" data-cb-source-toggle="${escapeHtml(entry.code)}" ${checked ? 'checked' : ''}><span class="cb-tile__check" aria-hidden="true">✓</span><span class="cb-tile__text"><strong>${escapeHtml(title)}</strong><small title="${escapeHtml(breakdownLabel(entry.breakdown))}">${escapeHtml(String(entry.code).toUpperCase())} · ${entry.count} ${entry.count === 1 ? 'contenuto' : 'contenuti'}</small></span></label>`;
  }).join('')}</div>
          <p class="cb-note">Classi, sottoclassi, specie e background dei manuali deselezionati non verranno proposti.</p>
        </div>` : ''}
      </section></section></div>`,

    class: () => {
      const classCard = (row) => ({ id: row.id, title: catalogName(row), sub: manualOf(row), desc: descriptionOf(row), image: row.image_url, source: row.source, detail: 'classes' });
      if (state.classId && state.classDetails) {
        const selectedRow = (state.options?.classes || []).find((entry) => String(entry.id) === String(state.classId)) || state.classDetails;
        const minLevel = state.classDetails.subclass_selection_level || 1;
        const subclasses = (state.classDetails.subclasses || []).filter(sourceAllowed);
        let side;
        if (!state.classDetails.subclasses?.length) side = '<p class="cb-note">Questa classe non prevede archetipi.</p>';
        else if (state.level < minLevel) side = `<p class="cb-note">L’archetipo si sceglie dal livello ${minLevel}: il personaggio è di livello ${state.level}, potrai sceglierlo in seguito.</p>`;
        else if (!subclasses.length) side = '<p class="cb-empty">Nessun archetipo disponibile con i manuali selezionati.</p>';
        else side = slider('subclass', subclasses.map((entry) => slide({ id: entry.id, title: catalogName(entry), sub: manualOf(entry), desc: descriptionOf(entry), image: entry.image_url, selected: state.subclass?.id === entry.id, attr: 'data-cb-subclass', detail: 'subclasses' })).join(''));
        return `<div class="cb-split cb-split--pick">${staticCard(classCard(selectedRow), 'data-cb-class-change', '← Cambia classe')}<div class="cb-pick-right">${side}</div></div>`;
      }
      const classes = optionList('classes');
      return classes.length
        ? slider('class', classes.map((row) => slide({ ...classCard(row), selected: state.classId === row.id, attr: 'data-cb-class' })).join(''))
        : '<p class="cb-empty">Nessuna classe disponibile per questa versione.</p>';
    },

    species: () => {
      const speciesSub = (row) => [manualOf(row), row.size, Number(row.speed) ? `${Math.round(Number(row.speed) * 0.3 * 10) / 10} m` : ''].filter(Boolean).join(' · ');
      const speciesCard = (row) => ({ id: row.id, title: catalogName(row), sub: speciesSub(row), desc: descriptionOf(row), image: row.image_url, source: row.source, size: row.size, detail: 'species' });
      if (state.speciesId && state.speciesSources) {
        const variants = state.speciesSources.variants || [];
        const selectedRow = (state.options?.species || []).find((entry) => String(entry.id) === String(state.speciesId)) || state.speciesSources.species;
        const side = variants.length
          ? slider('variant', [
            slide({ id: '', title: 'Nessuna sottospecie', sub: 'Facoltativa', selected: !state.variantId, attr: 'data-cb-variant' }),
            ...variants.map((entry) => slide({ id: entry.id, title: catalogName(entry), sub: manualOf(entry), desc: descriptionOf(entry), image: entry.image_url, selected: state.variantId === entry.id, attr: 'data-cb-variant', detail: 'species-variants' }))
          ].join(''))
          : '<p class="cb-note">Questa specie non ha sottospecie.</p>';
        return `<div class="cb-split cb-split--pick">${staticCard(speciesCard(selectedRow), 'data-cb-species-change', '← Cambia specie')}<div class="cb-pick-right">${side}</div></div>`;
      }
      const species = optionList('species');
      const sizes = [...new Set(species.map((row) => row.size).filter(Boolean))].sort();
      const filters = manualFilters(species).replace('</div>', `<label class="cb-filter"><span>Taglia</span><select data-cb-filter-size><option value="">Tutte</option>${sizes.map((size) => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('')}</select></label></div>`);
      return filters + (species.length
        ? slider('species', species.map((row) => slide({ ...speciesCard(row), selected: state.speciesId === row.id, attr: 'data-cb-species' })).join(''))
        : '<p class="cb-empty">Nessuna specie disponibile per questa versione.</p>');
    },

    abilities: () => {
      const data = derived();
      const abilityState = state.abilities;
      const baseCheck = validateBaseScores(abilityState);
      const remainingPoints = POINT_BUY_BUDGET - pointBuySpent(abilityState.pointBuy);
      const remainingAsi = asiRemaining(data.asiPoints, state.asi);
      const used = new Set(ABILITY_KEYS.map((key) => Number(abilityState.standard[key])).filter(Boolean));
      const control = (key) => {
        if (abilityState.mode === 'pointbuy') {
          const value = abilityState.pointBuy[key];
          return `<span class="number-stepper"><button type="button" class="number-stepper__button" data-cb-pb="${key}" data-dir="-1" ${value <= POINT_BUY_MIN ? 'disabled' : ''}>−</button><span class="number-stepper__value"><b>${value}</b><small>costo ${POINT_BUY_COST[value]}</small></span><button type="button" class="number-stepper__button" data-cb-pb="${key}" data-dir="1" ${canIncreasePointBuy(abilityState.pointBuy, key) ? '' : 'disabled'}>+</button></span>`;
        }
        if (abilityState.mode === 'standard') {
          return `<select data-cb-std="${key}"><option value="">—</option>${STANDARD_ARRAY.map((value) => `<option value="${value}" ${Number(abilityState.standard[key]) === value ? 'selected' : ''} ${used.has(value) && Number(abilityState.standard[key]) !== value ? 'disabled' : ''}>${value}</option>`).join('')}</select>`;
        }
        return `<input type="number" min="3" max="18" data-cb-manual="${key}" value="${abilityState.manual[key]}">`;
      };
      const rows = ABILITY_KEYS.map((key) => {
        const final = data.totals.final[key];
        const asi = state.asi[key] || 0;
        return `<tr><th>${ABILITY_LABELS_IT[key]}</th><td>${control(key)}</td><td>${data.speciesEval?.applied[key] ? signed(data.speciesEval.applied[key]) : '—'}</td><td>${data.backgroundEval.applied[key] ? signed(data.backgroundEval.applied[key]) : '—'}</td>
          <td>${data.asiPoints ? `<span class="number-stepper"><button type="button" class="number-stepper__button" data-cb-asi="${key}" data-dir="-1" ${asi <= 0 ? 'disabled' : ''}>−</button><span class="number-stepper__value"><b>${asi}</b></span><button type="button" class="number-stepper__button" data-cb-asi="${key}" data-dir="1" ${canAddAsi(data.asiPoints, state.asi, data.totals.preAsi, key) ? '' : 'disabled'}>+</button></span>` : '—'}</td>
          <td><strong class="cb-total">${final || '—'}</strong> <small>${final ? signed(abilityModifier(final)) : ''}</small></td></tr>`;
      }).join('');
      const featsPanel = data.featSlots ? `<section class="cb-panel cb-panel--feats"><header><h3>Talenti</h3><small>${state.feats.length}/${data.featSlots} scelti · ogni talento al posto di un aumento vale 2 punti</small></header>
        <label class="cb-filter ui-field ui-search-field cb-feat-search"><span class="ui-field__label">Cerca talento</span><input class="ui-control ui-control--search" type="search" data-cb-feat-search placeholder="Cerca per nome o categoria…"></label>
        <div class="cb-feat-slots">${Array.from({ length: data.featSlots }, (_, slot) => {
        const options = state.featOptions.rows.filter((row) => String(row.id) === String(state.feats[slot]) || !state.feats.includes(row.id));
        return `<label class="cb-field"><span>${data.bonusFeat && slot === 0 ? 'Talento della specie' : 'Talento al posto di +2'}</span><select data-cb-feat="${slot}"><option value="">${state.featOptions.version ? 'Nessuno' : 'Caricamento…'}</option>${options.map((row) => `<option value="${escapeHtml(row.id)}" ${String(state.feats[slot]) === String(row.id) ? 'selected' : ''}>${escapeHtml(catalogName(row))}${row.category ? ` · ${escapeHtml(row.category)}` : ''}</option>`).join('')}</select></label>`;
      }).join('')}</div></section>` : '';
      return `<div class="cb-abilities-layout"><section class="cb-panel cb-abilities-table"><div class="cb-tabs">${[['pointbuy', 'Point buy'], ['standard', 'Standard array'], ['manual', 'Manuale']].map(([mode, label]) => `<button type="button" class="${abilityState.mode === mode ? 'is-active' : ''}" data-cb-mode="${mode}">${label}</button>`).join('')}</div>
        <div class="cb-chips">${abilityState.mode === 'pointbuy' ? `<span class="cb-chip">Punti: <b>${remainingPoints}</b> / ${POINT_BUY_BUDGET}</span>` : ''}${abilityState.mode === 'standard' ? `<span class="cb-chip">Valori: ${STANDARD_ARRAY.join(', ')}</span>` : ''}${data.asiPoints ? `<span class="cb-chip cb-chip--accent">Aumenti di classe: <b>${remainingAsi}</b> / ${data.asiPoints}</span>` : ''}${state.asiLevels.fromCatalog ? '' : '<span class="cb-chip cb-chip--muted">Livelli di aumento standard</span>'}</div>
        ${baseCheck.errors?.length && abilityState.mode !== 'standard' ? `<ul class="cb-warnings">${baseCheck.errors.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>` : ''}
        <div class="cb-table-wrap"><table class="cb-table ui-table ui-table--centered"><thead><tr><th>Caratteristica</th><th>Base</th><th>Specie</th><th>Background</th><th>Classe</th><th>Totale</th></tr></thead><tbody>${rows}</tbody></table></div>
        ${data.asiPoints && remainingAsi > 0 ? `<p class="cb-note">Hai ancora ${remainingAsi} punti di aumento di classe da assegnare (massimo ${20} per caratteristica).</p>` : ''}
        </section><div class="cb-abilities-extras">${featsPanel}
        ${asiEditor('species', data.speciesResolution, state.speciesChoice, data.speciesEval || { errors: [], option: null }, 'Incrementi della specie')}
        ${asiEditor('background', data.backgroundResolution, state.backgroundChoice, data.backgroundEval, 'Incrementi del background')}</div></div>`;
    },

    background: () => {
      const backgrounds = optionList('backgrounds');
      return manualFilters(backgrounds) + (backgrounds.length
        ? slider('background', backgrounds.map((row) => slide({ id: row.id, title: catalogName(row), sub: manualOf(row), desc: descriptionOf(row), image: row.image_url, selected: state.backgroundId === row.id, attr: 'data-cb-background', source: row.source, detail: 'backgrounds' })).join(''))
        : '<p class="cb-empty">Nessun background disponibile per questa versione.</p>');
    },

    skills: () => {
      const data = derived();
      const saves = state.classDetails ? extractClassSaves(state.classDetails) : [];
      const other = extractOtherProficiencies({ classRecord: state.classDetails, speciesRecord: state.speciesSources?.species, backgroundRecord: state.background });
      const taken = new Set(data.skillSelection.selected);
      const group = (title, choices, picksKey, source) => choices.map((choice, index) => {
        const picks = state[picksKey][index] || [];
        return `<section class="cb-panel"><header><h3>${escapeHtml(title)}</h3><small>${picks.length}/${choice.count} scelte</small></header><div class="cb-chips cb-chips--select">${choice.from.map((key) => {
          const checked = picks.includes(key);
          const locked = !checked && (taken.has(key) || picks.length >= choice.count);
          return `<label class="ui-choice-chip cb-pill ${locked ? 'is-locked' : ''}"><input type="checkbox" data-cb-skill="${source}" data-index="${index}" value="${key}" ${checked ? 'checked' : ''} ${locked ? 'disabled' : ''}><span>${escapeHtml(skillLabel(key))}</span></label>`;
        }).join('')}</div></section>`;
      }).join('');
      const assigned = [
        ...saves.map((key) => `<span class="cb-assigned-chip cb-assigned-chip--save"><b>TS</b>${escapeHtml(ABILITY_LABELS_IT[key])}</span>`),
        ...data.skillSelection.fixed.map((key) => `<span class="cb-assigned-chip cb-assigned-chip--skill"><b>◆</b>${escapeHtml(skillLabel(key))}</span>`)
      ].join('') || '<span class="cb-empty">Nessuna competenza assegnata automaticamente.</span>';
      const proficiencyPanel = (title, icon, values, modifier = '') => `<section class="cb-panel cb-proficiency-panel ${modifier}"><header><h3><span aria-hidden="true">${icon}</span>${escapeHtml(title)}</h3><small>${values.length}</small></header><div class="cb-chips">${values.length ? values.map((value) => `<span class="cb-proficiency-chip">${escapeHtml(value)}</span>`).join('') : '<span class="cb-empty">Nessuna</span>'}</div></section>`;
      return `<div class="cb-intro"><h2>Competenze</h2><p>Le competenze imposte da classe e background sono già assegnate; scegli le restanti dai gruppi indicati.</p></div>
        <section class="cb-panel cb-assigned-panel"><header><h3>Già assegnate</h3><small>Tiri salvezza e abilità</small></header><div class="cb-assigned-list">${assigned}</div></section>
        <div class="cb-proficiency-grid">${proficiencyPanel('Armi', '⚔', other.weapons, 'cb-proficiency-panel--weapons')}${proficiencyPanel('Strumenti', '⚒', other.tools, 'cb-proficiency-panel--tools')}${proficiencyPanel('Lingue', '✦', other.languages, 'cb-proficiency-panel--languages')}</div>
        ${group('Dalla classe', data.classSkills.choices, 'classPicks', 'class')}${group('Dal background', data.backgroundSkills.choices, 'backgroundPicks', 'background')}
        ${!data.classSkills.choices.length && !data.backgroundSkills.choices.length ? '<p class="cb-note">Nessuna scelta di competenza richiesta dai dati del catalogo.</p>' : ''}
        ${data.skillSelection.errors.length ? `<ul class="cb-warnings">${[...new Set(data.skillSelection.errors)].map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>` : ''}`;
    },

    equipment: () => {
      const eq = state.equipment;
      const resolution = resolveEquipment(eq.sources, eq.selection);
      const itemName = (item) => item.name_it || item.name || 'Oggetto';
      const itemById = (id) => eq.items.find((item) => String(item.id) === String(id));
      const ackBox = (entry) => `<label class="ui-choice-chip cb-pill"><input type="checkbox" data-cb-eq-ack="${escapeHtml(entry.entryId)}" ${eq.selection.acknowledged[entry.entryId] ? 'checked' : ''}><span>Aggiungerò manualmente</span></label>`;
      const entryControl = (entry) => {
        if (entry.kind === 'item') {
          const button = `<button type="button" class="cb-chip cb-chip--skill cb-eq-item" data-cb-eq-item="${escapeHtml(entry.itemId)}">${escapeHtml(entryLabel(entry))}</button>`;
          return entry.bundle?.length ? `<div class="seq-pack">${button}${renderBundleSection(entry.bundle)}</div>` : button;
        }
        if (entry.kind === 'currency') return `<span class="cb-chip">${escapeHtml(entryLabel(entry))}</span>`;
        if (entry.kind === 'category') {
          const options = categoryOptions(entryEquipmentType(entry), eq.items);
          const picked = eq.selection.categoryPicks[entry.entryId] || '';
          if (!options.supported || !options.items.length) {
            return `<span class="cb-chip cb-chip--warn">${escapeHtml(entryLabel(entry))}: nessun oggetto selezionabile nel catalogo</span>${ackBox(entry)}`;
          }
          return `<label class="cb-eq-pick"><span>${escapeHtml(entryLabel(entry))}${options.approximate ? ' (filtro approssimato)' : ''}</span><select data-cb-eq-pick="${escapeHtml(entry.entryId)}"><option value="">Scegli…</option>${options.items.map((item) => `<option value="${escapeHtml(item.id)}" ${String(item.id) === picked ? 'selected' : ''}>${escapeHtml(itemName(item))}</option>`).join('')}</select></label>`;
        }
        const label = { missing: 'non ancora presente nel catalogo', ambiguous: 'corrispondenza non confermata', structured: 'voce speciale da gestire', unresolved: 'non risolta' }[entry.kind] || 'non risolta';
        return `<span class="cb-chip cb-chip--warn">${escapeHtml(entryLabel(entry))}: ${label}</span>${ackBox(entry)}`;
      };
      const groupHtml = (group) => {
        if (group.isChoice && group.options.length > 1) {
          return `<div class="cb-eq-group"><small>Scegli una opzione</small>${group.options.map((option) => `<label class="cb-eq-option ${eq.selection.alternatives[group.groupId] === option.optionId ? 'is-selected' : ''}"><input type="radio" name="cb-eq-${escapeHtml(group.groupId)}" data-cb-eq-alt="${escapeHtml(group.groupId)}" value="${escapeHtml(option.optionId)}" ${eq.selection.alternatives[group.groupId] === option.optionId ? 'checked' : ''}><b>${escapeHtml(option.code.toUpperCase() || '•')}</b><span class="cb-eq-entries">${option.entries.map(entryControl).join('')}</span></label>`).join('')}</div>`;
        }
        const entries = group.options.flatMap((option) => option.entries);
        return entries.length ? `<div class="cb-eq-group"><small>Sempre inclusi</small><div class="cb-eq-entries">${entries.map(entryControl).join('')}</div></div>` : '';
      };
      const sourceHtml = (source, activeGroup = null, showGold = true, navigation = '') => {
        const gold = eq.selection.goldAlt[source.sourceId];
        const goldOn = gold !== undefined && gold !== null;
        const average = averageGoldFromFormula(source.goldAlternative);
        const goldBlock = showGold && source.goldAlternative ? `<div class="cb-eq-gold"><label class="ui-choice-chip cb-pill"><input type="checkbox" data-cb-eq-gold="${escapeHtml(source.sourceId)}" ${goldOn ? 'checked' : ''}><span>Usa l’alternativa in denaro (${escapeHtml(source.goldAlternative)} mo)</span></label>${goldOn ? `<label class="cb-eq-pick"><span>Monete d’oro</span><input type="number" min="0" data-cb-eq-gold-amount="${escapeHtml(source.sourceId)}" value="${gold}"></label>${average ? `<button type="button" class="cb__ghost" data-cb-eq-gold-avg="${escapeHtml(source.sourceId)}" data-avg="${average}">Usa la media (${average})</button>` : ''}` : ''}</div>` : '';
        const groups = activeGroup ? [activeGroup] : source.groups;
        return `<section class="cb-panel"><header><h3>${source.type === 'class' ? 'Classe' : 'Background'}: ${escapeHtml(source.ownerName)}</h3></header>${navigation}${goldBlock}${goldOn ? '<p class="cb-note">Hai scelto il denaro: le altre scelte di questa sorgente non sono necessarie.</p>' : groups.map(groupHtml).join('') || '<p class="cb-empty">Nessun oggetto previsto.</p>'}</section>`;
      };
      const finalItems = resolution.items.map((entry) => `<span class="cb-chip cb-chip--skill">${escapeHtml(itemById(entry.sharedItemId) ? itemName(itemById(entry.sharedItemId)) : 'Oggetto')}${entry.quantity > 1 ? ` ×${entry.quantity}` : ''}</span>`).join('');
      const finalPanel = `<section class="cb-panel"><header><h3>Dotazione finale</h3><small>${resolution.coinsCp ? escapeHtml(formatCoins(resolution.coinsCp)) : ''}</small></header><div class="cb-chips">${finalItems || '<span class="cb-empty">Nessun oggetto ancora selezionato</span>'}</div>${resolution.skipped.length ? `<p class="cb-note">Da gestire manualmente: ${resolution.skipped.map((entry) => escapeHtml(entry.label)).join(', ')}</p>` : ''}</section>`;
      const errorBlock = eq.error ? `<p class="cb-warnings cb-eq__error">Dotazione iniziale non disponibile dal catalogo${typeof eq.error === 'string' ? ` (${escapeHtml(eq.error)})` : ''}: potrai aggiungere gli oggetti dall’inventario.</p>` : '';
      const equipmentSteps = eq.sources.flatMap((source) => (source.groups?.length ? source.groups : [null]).map((group, groupIndex) => ({ source, group, groupIndex })));
      const sourceIndex = Math.max(0, Math.min(equipmentSteps.length - 1, Number(eq.step) || 0));
      const activeStep = equipmentSteps[sourceIndex];
      const stepper = equipmentSteps.length > 1 ? `<nav class="cb-eq-stepper" aria-label="Scelte equipaggiamento"><button class="cb-eq-stepper__nav" type="button" data-cb-eq-step="-1" ${sourceIndex === 0 ? 'disabled' : ''} aria-label="Scelta precedente">‹</button><span><small>Scelta ${sourceIndex + 1} di ${equipmentSteps.length}</small><strong>${activeStep?.source.type === 'class' ? 'Classe' : 'Background'} · ${escapeHtml(activeStep?.source.ownerName || '')}</strong></span><button class="cb-eq-stepper__nav" type="button" data-cb-eq-step="1" ${sourceIndex >= equipmentSteps.length - 1 ? 'disabled' : ''} aria-label="Scelta successiva">›</button></nav>` : '';
      return `${errorBlock}<div class="cb-eq"><div class="cb-eq-sources">${activeStep ? sourceHtml(activeStep.source, activeStep.group, activeStep.groupIndex === 0, stepper) : (eq.error ? '' : '<p class="cb-empty">Nessuna dotazione iniziale nel catalogo per questa classe o background.</p>')}</div><aside class="cb-eq-final">${finalPanel}</aside></div>`;
    },

    features: () => {
      const features = state.features;
      if (!features.loadedKey) return '<p class="cb-empty">Caricamento delle abilità…</p>';
      const single = (row) => ({ '*': row ? catalogName(row) : '' });
      const names = {
        class: single(state.classDetails), subclass: single(state.subclass), species: single(state.speciesSources?.species),
        variant: single(state.speciesSources?.variant), background: single(state.background),
        feat: Object.fromEntries(state.featOptions.rows.map((row) => [String(row.id), catalogName(row)]))
      };
      const order = ['class', 'subclass', 'species', 'variant', 'background', 'feat'];
      const rank = (origin) => (order.indexOf(origin.kind) < 0 ? order.length : order.indexOf(origin.kind));
      const badge = (origin) => `<em class="cb-origin cb-origin--${origin.kind}">${escapeHtml(origin.label)}${origin.name ? ` · ${escapeHtml(origin.name)}` : ''}</em>`;
      const rows = [
        ...state.feats.map((id) => ({ origin: { kind: 'feat', label: 'Talento', name: names.feat[String(id)] || '' }, level: 1, title: names.feat[String(id)] || 'Talento', text: 'Talento scelto nella creazione' })),
        ...grantsUpToLevel(features.progression, state.level).map((grant) => ({ origin: grantOrigin(grant, names), level: Number(grant.unlock_level) || 1, title: catalogName(grant.entity), text: cleanText(catalogDescription(grant.entity, grant.notes || '')).slice(0, 120) }))
      ].sort((x, y) => rank(x.origin) - rank(y.origin) || x.level - y.level);
      const grantList = rows.length ? `<ul class="cb-feature-list">${rows.map((row) => `<li><b>Lv. ${row.level}</b><span><strong>${escapeHtml(row.title)}</strong>${badge(row.origin)}${row.text ? `<small>${escapeHtml(row.text)}</small>` : ''}</span></li>`).join('')}</ul>` : '<p class="cb-empty">Nessuna abilità automatica per questo livello.</p>';
      const groupsHtml = (features.progression?.choiceGroups || []).filter((group) => !isSpellGroup(group)).map((group) => {
        const limit = choiceCountAtLevel(group, state.level);
        if (!limit) return '';
        const picked = features.choices[group.id] || [];
        return `<section class="cb-panel"><header><h3>${escapeHtml(catalogName(group))}</h3><small>${picked.length}/${limit} scelte</small></header>${badge(grantOrigin(group, names))}<div class="cb-chips cb-chips--select">${group.options.map((option) => {
          const checked = picked.includes(String(option.id));
          const locked = !checked && picked.length >= limit;
          return `<label class="ui-choice-chip cb-pill ${locked ? 'is-locked' : ''}"><input type="checkbox" data-cb-feature-option="${escapeHtml(group.id)}" value="${escapeHtml(option.id)}" ${checked ? 'checked' : ''}><span>${escapeHtml(optionLabel(option))}</span></label>`;
        }).join('')}</div></section>`;
      }).join('');
      return `<div class="cb-split cb-split--features"><section class="cb-panel"><header><h3>Abilità ricevute</h3><small>Verranno convertite nelle abilità della scheda</small></header>${features.error ? '<p class="cb-warnings">Catalogo delle abilità non disponibile.</p>' : ''}${grantList}</section><div class="cb-split__side">${groupsHtml || '<p class="cb-note">Nessuna scelta di abilità richiesta a questo livello.</p>'}</div></div>`;
    },

    spells: () => {
      const spells = state.spells;
      if (!spells.loadedKey) return '<p class="cb-empty">Caricamento degli incantesimi…</p>';
      const data = derived();
      const profile = getSpellcastingProfile(state.classDetails, state.level, data.totals.final);
      const single = (row) => ({ '*': row ? catalogName(row) : '' });
      const names = {
        class: single(state.classDetails), subclass: single(state.subclass), species: single(state.speciesSources?.species),
        variant: single(state.speciesSources?.variant), background: single(state.background),
        feat: Object.fromEntries(state.featOptions.rows.map((row) => [String(row.id), catalogName(row)]))
      };
      const badge = (origin) => `<em class="cb-origin cb-origin--${origin.kind}">${escapeHtml(origin.label)}${origin.name ? ` · ${escapeHtml(origin.name)}` : ''}</em>`;
      const granted = grantedSpells(state.features.progression, state.level);
      const groups = (state.features.progression?.choiceGroups || []).filter(isSpellGroup).filter((group) => choiceCountAtLevel(group, state.level));
      const grantedIds = new Set(granted.map((grant) => String(grant.entity.id)));
      const grantedList = granted.length
        ? `<ul class="cb-feature-list">${granted.map((grant) => `<li><b>${Number(grant.entity.level) ? `${grant.entity.level}°` : 'Trucc.'}</b><span><strong>${escapeHtml(catalogName(grant.entity))}</strong>${badge(grantOrigin(grant, names))}</span></li>`).join('')}</ul>`
        : '<p class="cb-empty">Nessun incantesimo concesso automaticamente.</p>';
      const groupsHtml = groups.map((group) => {
        const limit = choiceCountAtLevel(group, state.level);
        const picked = state.features.choices[group.id] || [];
        return `<section class="cb-panel"><header><h3>${escapeHtml(catalogName(group))}</h3><small>${picked.length}/${limit} scelte</small></header>${badge(grantOrigin(group, names))}<div class="cb-chips cb-chips--select">${group.options.map((option) => {
          const checked = picked.includes(String(option.id));
          const locked = !checked && picked.length >= limit;
          return `<label class="ui-choice-chip cb-pill ${locked ? 'is-locked' : ''}"><input type="checkbox" data-cb-feature-option="${escapeHtml(group.id)}" value="${escapeHtml(option.id)}" ${checked ? 'checked' : ''}><span>${escapeHtml(optionLabel(option))}</span></label>`;
        }).join('')}</div></section>`;
      }).join('');
      const slotsText = Object.entries(profile.slots).map(([level, amount]) => `${level}°: ${amount}`).join(' · ');
      const summary = profile.isCaster
        ? `<div class="cb-chips">${profile.ability ? `<span class="cb-chip cb-chip--accent">Caratteristica: ${escapeHtml(ABILITY_LABELS_IT[profile.ability] || profile.ability)}</span>` : ''}<span class="cb-chip">${profile.canPrepare ? 'Incantesimi preparati' : 'Incantesimi conosciuti'}: ${profile.pickCount}</span><span class="cb-chip">Trucchetti: ${profile.cantrips}</span>${slotsText ? `<span class="cb-chip cb-chip--muted">Slot ${escapeHtml(slotsText)}</span>` : ''}</div>`
        : '<p class="cb-note">La classe scelta non lancia incantesimi: restano solo quelli concessi da specie, talenti o archetipo.</p>';
      const picker = (kind, title, limit, rows) => {
        const picked = spells.picks[kind];
        const available = rows.filter((row) => !grantedIds.has(String(row.id))).sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0) || catalogName(a).localeCompare(catalogName(b), 'it'));
        const cards = available.map((row) => {
          const checked = picked.includes(String(row.id));
          const locked = !checked && picked.length >= limit;
          const level = Number(row.level) || 0;
          return `<label class="cb-spell-card ${checked ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}" data-cb-spell-name="${escapeHtml(catalogName(row).toLowerCase())}"><input type="checkbox" data-cb-spell-pick="${kind}" value="${escapeHtml(row.id)}" ${checked ? 'checked' : ''} ${locked ? 'disabled' : ''}><span class="cb-spell-card__check" aria-hidden="true">✓</span><span><small>${level ? `${level}° livello` : 'Trucchetto'}</small><strong>${escapeHtml(catalogName(row))}</strong></span></label>`;
        }).join('');
        return `<section class="cb-panel cb-spell-picker"><header><h3>${title}</h3><small>${picked.length}/${limit}</small></header>${cards ? `<div class="cb-spell-slider"><button type="button" data-cb-spell-nav="${kind}" data-dir="-1" aria-label="Precedente">‹</button><div class="cb-spell-slider__track" data-cb-spell-track="${kind}">${cards}</div><button type="button" data-cb-spell-nav="${kind}" data-dir="1" aria-label="Successivo">›</button></div>` : '<p class="cb-empty">Nessun incantesimo disponibile.</p>'}</section>`;
      };
      const lists = profile.isCaster
        ? `${spells.error ? '<p class="cb-warnings">Archivio degli incantesimi non disponibile.</p>' : ''}${profile.cantrips ? picker('cantrips', 'Trucchetti', profile.cantrips, spells.rows.filter((row) => Number(row.level) === 0)) : ''}${profile.pickCount ? picker('prepared', profile.canPrepare ? 'Incantesimi preparati' : 'Incantesimi conosciuti', profile.pickCount, spells.rows.filter((row) => Number(row.level) > 0)) : ''}`
        : '';
      const search = profile.isCaster ? '<label class="cb-filter ui-field ui-search-field cb-spell-search"><span class="ui-field__label">Cerca incantesimo</span><input class="ui-control ui-control--search" type="search" data-cb-spell-search placeholder="Filtra per nome…"></label>' : '';
      return `<div class="cb-cols3"><div class="cb-col"><section class="cb-panel"><header><h3>Già noti</h3><small>Concessi da classe, archetipo, specie, background e talenti</small></header>${summary}${grantedList}</section>${groupsHtml}</div>${profile.isCaster ? `<div class="cb-col">${search}${lists}</div>` : ''}</div>`;
    },

    summary: () => {
      const data = derived();
      const hitDie = parseHitDie(state.classDetails);
      const find = (list, id) => (state.options?.[list] || []).find((entry) => String(entry.id) === String(id));
      const mini = (label, row, extra = '') => {
        const name = row ? catalogName(row) : '—';
        const image = sanitizeImageUrl(row?.image_url);
        return `<div class="cb-mini"><span class="cb-mini__media">${image ? `<img src="${image}" alt="">` : `<b>${escapeHtml(String(name).slice(0, 2))}</b>`}</span><span class="cb-mini__text"><small>${label}</small><strong>${escapeHtml(name)}</strong>${extra ? `<em>${escapeHtml(extra)}</em>` : ''}</span></div>`;
      };
      const minis = [
        mini('Classe', find('classes', state.classId) || state.classDetails, `Livello ${state.level}${hitDie ? ` · d${hitDie}` : ''}`),
        state.subclass ? mini('Archetipo', state.subclass) : '',
        mini('Specie', find('species', state.speciesId) || state.speciesSources?.species),
        state.speciesSources?.variant ? mini('Sottospecie', state.speciesSources.variant) : '',
        mini('Background', find('backgrounds', state.backgroundId) || state.background)
      ].join('');
      const scores = ABILITY_KEYS.map((key) => `<div><small>${ABILITY_LABELS_IT[key]}</small><strong>${data.totals.final[key]}</strong><em>${signed(abilityModifier(data.totals.final[key]))}</em></div>`).join('');
      const chips = (items, cls = 'cb-chip--skill') => items.length ? items.map((text) => `<span class="cb-chip ${cls}">${escapeHtml(text)}</span>`).join('') : '<span class="cb-empty">Nessuno</span>';
      const resolution = resolveEquipment(state.equipment.sources, state.equipment.selection);
      const nameOf = (id) => { const item = state.equipment.items.find((entry) => String(entry.id) === String(id)); return item ? (item.name_it || item.name) : 'Oggetto'; };
      const equipment = resolution.items.map((entry) => `${nameOf(entry.sharedItemId)}${entry.quantity > 1 ? ` ×${entry.quantity}` : ''}`);
      const feats = state.feats.map((id) => { const row = state.featOptions.rows.find((entry) => String(entry.id) === String(id)); return row ? catalogName(row) : 'Talento'; });
      const progression = state.features.progression;
      const featureCount = grantsUpToLevel(progression, state.level).length;
      const picked = Object.values(state.features.choices || {}).flat().length;
      const cantrips = state.spells.picks.cantrips.length;
      const prepared = state.spells.picks.prepared.length;
      const spellGrants = grantedSpells(progression, state.level).length;
      const pending = data.asiPoints && asiRemaining(data.asiPoints, state.asi) > 0;
      return `<div class="cb-summary-grid">
        <section class="cb-sum-hero"><div><small>Personaggio</small><h3>${escapeHtml(state.name || 'Senza nome')}</h3><span>D&amp;D ${state.version}${state.alignment ? ` · ${escapeHtml(state.alignment)}` : ''}</span></div><div class="cb-minis">${minis}</div></section>
        <section class="cb-panel"><header><h3>Caratteristiche</h3></header><div class="cb-scores">${scores}</div>${pending ? `<p class="cb-warnings">Hai ancora ${asiRemaining(data.asiPoints, state.asi)} punti di aumento di classe non assegnati.</p>` : ''}</section>
        <section class="cb-panel"><header><h3>Competenze</h3><small>${data.skillSelection.selected.length}</small></header><div class="cb-chips">${chips(data.skillSelection.selected.map(skillLabel))}</div></section>
        <section class="cb-panel"><header><h3>Abilità e talenti</h3><small>${featureCount + picked + feats.length}</small></header><div class="cb-chips">${chips([`${featureCount} abilità automatiche`, ...(picked ? [`${picked} scelte`] : []), ...feats], 'cb-chip--accent')}</div></section>
        <section class="cb-panel"><header><h3>Incantesimi</h3><small>${cantrips + prepared + spellGrants}</small></header><div class="cb-chips">${chips([`${spellGrants} concessi`, `${cantrips} trucchetti`, `${prepared} preparati/conosciuti`], 'cb-chip--save')}</div></section>
        <section class="cb-panel cb-sum-wide"><header><h3>Equipaggiamento</h3><small>${resolution.coinsCp ? escapeHtml(formatCoins(resolution.coinsCp)) : ''}</small></header><div class="cb-chips">${chips(equipment)}</div></section>
      </div>`;
    }
  };
}
