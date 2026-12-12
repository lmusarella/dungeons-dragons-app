import { abilityModifier } from '../../shared/utils/resourceFormula.js';
import { ABILITY_KEYS, ABILITY_LABELS_IT, skillList } from '../../shared/constants/character.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { catalogDescription, catalogName, catalogSourceLabel } from '../../shared/domain/catalog.js';
import { entryLabel } from '../startingEquipment/startingEquipment.view.js';
import { renderBundleSection } from '../startingEquipment/bundle.view.js';
import { averageGoldFromFormula, categoryOptions, entryEquipmentType, formatCoins, resolveEquipment } from '../startingEquipment/startingEquipment.model.js';
import { ALIGNMENTS, BREAKDOWN_LABELS, POINT_BUY_BUDGET, POINT_BUY_COST, POINT_BUY_MIN, STANDARD_ARRAY } from './characterBuilder.constants.js';
import { grantsUpToLevel, choiceCountAtLevel, optionLabel } from './characterBuilder.features.js';
import { asiRemaining, canAddAsi, canIncreasePointBuy, extractClassSaves, parseHitDie, pointBuySpent, validateBaseScores } from './characterBuilder.model.js';

export function buildCharacterBuilderView() {
  return '<section class="cb"><nav class="cb__steps" data-cb-steps></nav><div class="cb__body" data-cb-body></div><footer class="cb__footer"><span class="cb__footer-actions"><button type="button" class="cb__ghost" data-cb-cancel>Annulla</button><button type="button" class="cb__ghost" data-cb-back>← Indietro</button></span><span class="cb__hint" data-cb-hint></span><button type="button" class="cb__primary" data-cb-next>Avanti →</button></footer></section>';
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
      <div class="cb-slide__media">${src ? `<img src="${src}" alt="" draggable="false">` : `<b aria-hidden="true">${escapeHtml(String(title).slice(0, 2))}</b>`}${selected ? '<em>Scelta</em>' : ''}</div>
      <div class="cb-slide__body"><strong>${escapeHtml(title)}</strong>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}${desc ? `<p>${escapeHtml(desc)}</p>` : ''}</div>
      <div class="cb-slide__actions"><button type="button" class="cb__primary" ${attr}="${escapeHtml(id)}">${selected ? 'Selezionata' : 'Scegli'}</button>${detail ? `<button type="button" class="cb__ghost" data-cb-detail="${escapeHtml(detail)}:${escapeHtml(id)}">Dettagli</button>` : ''}</div>
    </article>`;
  };
  const slider = (key, slides) => `<div class="cb-slider"><button type="button" class="cb-slider__nav" data-cb-slider-prev aria-label="Precedente">‹</button><div class="cb-slider__track" data-cb-slider="${key}">${slides}</div><button type="button" class="cb-slider__nav" data-cb-slider-next aria-label="Successivo">›</button></div>`;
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
    version: () => `<div class="cb-intro"><h2>Regole e identità</h2><p>Scegli la versione delle regole, il nome, l’allineamento e il livello. Cambiare versione in seguito azzera le scelte successive.</p></div>
      <div class="cb-row"><label class="ui-field"><span class="ui-field__label">Nome del personaggio</span><input class="ui-control" data-cb-name value="${escapeHtml(state.name)}" placeholder="Es. Aria Lunargento" autocomplete="off"></label>
      <label class="cb-field cb-field--medium"><span>Allineamento</span><select data-cb-alignment><option value="">Non definito</option>${ALIGNMENTS.map((entry) => `<option value="${escapeHtml(entry)}" ${state.alignment === entry ? 'selected' : ''}>${escapeHtml(entry)}</option>`).join('')}</select></label>
      <div class="cb-field cb-field--small"><span>Livello di classe</span><span class="number-stepper"><button type="button" class="number-stepper__button" data-cb-level-step="-1" ${state.level <= 1 ? 'disabled' : ''} aria-label="Diminuisci livello">−</button><input type="number" data-cb-level min="1" max="20" value="${state.level}"><button type="button" class="number-stepper__button" data-cb-level-step="1" ${state.level >= 20 ? 'disabled' : ''} aria-label="Aumenta livello">+</button></span></div></div>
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
      </section>`,

    class: () => {
      const classCard = (row, extra = {}) => card({ id: row.id, title: catalogName(row), sub: manualOf(row), source: row.source, desc: descriptionOf(row), image: row.image_url, selected: state.classId === row.id, attr: 'data-cb-class', detail: 'classes', ...extra });
      if (state.classId && state.classDetails) {
        const row = (state.options?.classes || []).find((entry) => String(entry.id) === String(state.classId)) || state.classDetails;
        const minLevel = state.classDetails.subclass_selection_level || 1;
        const subclasses = (state.classDetails.subclasses || []).filter(sourceAllowed);
        let subclassBlock = '';
        if (state.classDetails.subclasses?.length) {
          subclassBlock = state.level < minLevel
            ? `<p class="cb-note">La sottoclasse si sceglie dal livello ${minLevel}. Il personaggio è di livello ${state.level}: potrai sceglierla in seguito.</p>`
            : `<section class="cb-panel cb-panel--variant"><header><h3>Sottoclasse di ${escapeHtml(catalogName(state.classDetails))}</h3><small>Obbligatoria dal livello ${minLevel}</small></header><div class="cb-grid">${subclasses.map((entry) => card({ id: entry.id, title: catalogName(entry), sub: manualOf(entry), desc: descriptionOf(entry), image: entry.image_url, selected: state.subclass?.id === entry.id, attr: 'data-cb-subclass', detail: 'subclasses' })).join('') || '<p class="cb-empty">Nessuna sottoclasse disponibile con i manuali selezionati.</p>'}</div></section>`;
        }
        return `<div class="cb-split"><div class="cb-selected"><div class="cb-grid">${classCard(row, { attr: 'data-cb-class-selected', selected: true })}</div><button type="button" class="cb__ghost" data-cb-class-change>← Cambia classe</button></div><div class="cb-split__side">${subclassBlock || '<p class="cb-note">Questa classe non richiede ulteriori scelte.</p>'}</div></div>`;
      }
      const classes = optionList('classes');
      const manuals = [...new Set(classes.map((row) => row.source).filter(Boolean))].sort();
      return `<div class="cb-filters">${filterBox()}<label class="cb-filter"><span>Manuale</span><select data-cb-filter-source><option value="">Tutti</option>${manuals.map((code) => `<option value="${escapeHtml(code)}">${escapeHtml(catalogSourceLabel(code))}</option>`).join('')}</select></label></div>
      ${classes.length ? slider('class', classes.map((row) => slide({ id: row.id, title: catalogName(row), sub: manualOf(row), desc: descriptionOf(row), image: row.image_url, selected: state.classId === row.id, attr: 'data-cb-class', source: row.source, detail: 'classes' })).join('')) : '<p class="cb-empty">Nessuna classe disponibile per questa versione.</p>'}`;
    },

    species: () => {
      const speciesCard = (row, extra = {}) => card({ id: row.id, title: catalogName(row), sub: [manualOf(row), row.size, Number(row.speed) ? `${Math.round(Number(row.speed) * 0.3 * 10) / 10} m` : ''].filter(Boolean).join(' · '), source: row.source, size: row.size, image: row.image_url, selected: state.speciesId === row.id, attr: 'data-cb-species', detail: 'species', ...extra });
      if (state.speciesId && state.speciesSources) {
        const row = (state.options?.species || []).find((entry) => String(entry.id) === String(state.speciesId)) || state.speciesSources.species;
        const variants = state.speciesSources.variants || [];
        const variantBlock = variants.length ? `<section class="cb-panel cb-panel--variant"><header><h3>Sottorazza di ${escapeHtml(catalogName(state.speciesSources.species))}</h3><small>Facoltativa</small></header><div class="cb-grid">${card({ id: '', title: 'Nessuna sottorazza', compact: true, selected: !state.variantId, attr: 'data-cb-variant' })}${variants.map((entry) => card({ id: entry.id, title: catalogName(entry), sub: manualOf(entry), compact: true, selected: state.variantId === entry.id, attr: 'data-cb-variant', detail: 'species-variants' })).join('')}</div></section>` : '';
        return `<div class="cb-split"><div class="cb-selected"><div class="cb-grid">${speciesCard(row, { attr: 'data-cb-species-selected', selected: true })}</div><button type="button" class="cb__ghost" data-cb-species-change>← Cambia specie</button></div><div class="cb-split__side">${variantBlock || '<p class="cb-note">Questa specie non ha sottorazze.</p>'}</div></div>`;
      }
      const species = optionList('species');
      const sizes = [...new Set(species.map((row) => row.size).filter(Boolean))].sort();
      const manuals = [...new Set(species.map((row) => row.source).filter(Boolean))].sort();
      return `<div class="cb-filters">${filterBox()}
        <label class="cb-filter"><span>Manuale</span><select data-cb-filter-source><option value="">Tutti</option>${manuals.map((code) => `<option value="${escapeHtml(code)}">${escapeHtml(catalogSourceLabel(code))}</option>`).join('')}</select></label>
        <label class="cb-filter"><span>Taglia</span><select data-cb-filter-size><option value="">Tutte</option>${sizes.map((size) => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('')}</select></label></div>
      ${species.length ? slider('species', species.map((row) => slide({ id: row.id, title: catalogName(row), sub: [manualOf(row), row.size, Number(row.speed) ? `${Math.round(Number(row.speed) * 0.3 * 10) / 10} m` : ''].filter(Boolean).join(' · '), desc: descriptionOf(row), image: row.image_url, selected: state.speciesId === row.id, attr: 'data-cb-species', source: row.source, size: row.size, detail: 'species' })).join('')) : '<p class="cb-empty">Nessuna specie disponibile per questa versione.</p>'}`;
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
      return `<div class="cb-intro"><h2>Punteggi di caratteristica</h2></div>
        <div class="cb-tabs">${[['pointbuy', 'Point buy'], ['standard', 'Standard array'], ['manual', 'Manuale']].map(([mode, label]) => `<button type="button" class="${abilityState.mode === mode ? 'is-active' : ''}" data-cb-mode="${mode}">${label}</button>`).join('')}</div>
        <div class="cb-chips">${abilityState.mode === 'pointbuy' ? `<span class="cb-chip">Punti: <b>${remainingPoints}</b> / ${POINT_BUY_BUDGET}</span>` : ''}${abilityState.mode === 'standard' ? `<span class="cb-chip">Valori: ${STANDARD_ARRAY.join(', ')}</span>` : ''}${data.asiPoints ? `<span class="cb-chip cb-chip--accent">Aumenti di classe: <b>${remainingAsi}</b> / ${data.asiPoints}</span>` : ''}${state.asiLevels.fromCatalog ? '' : '<span class="cb-chip cb-chip--muted">Livelli di aumento standard</span>'}</div>
        ${baseCheck.errors?.length && abilityState.mode !== 'standard' ? `<ul class="cb-warnings">${baseCheck.errors.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>` : ''}
        <div class="cb-table-wrap"><table class="cb-table ui-table ui-table--centered"><thead><tr><th>Caratteristica</th><th>Base</th><th>Specie</th><th>Background</th><th>Classe</th><th>Totale</th></tr></thead><tbody>${rows}</tbody></table></div>
        ${data.asiPoints && remainingAsi > 0 ? `<p class="cb-note">Hai ancora ${remainingAsi} punti di aumento di classe da assegnare (massimo ${20} per caratteristica).</p>` : ''}
        ${data.featSlots ? `<section class="cb-panel cb-panel--feats"><header><h3>Talenti</h3><small>${state.feats.length}/${data.featSlots} scelti · ogni talento al posto di un aumento vale 2 punti</small></header><div class="cb-feat-slots">${Array.from({ length: data.featSlots }, (_, slot) => {
          const options = state.featOptions.rows.filter((row) => String(row.id) === String(state.feats[slot]) || !state.feats.includes(row.id));
          return `<label class="cb-field"><span>${data.bonusFeat && slot === 0 ? 'Talento della specie' : 'Talento al posto di +2'}</span><select data-cb-feat="${slot}"><option value="">${state.featOptions.version ? 'Nessuno' : 'Caricamento…'}</option>${options.map((row) => `<option value="${escapeHtml(row.id)}" ${String(state.feats[slot]) === String(row.id) ? 'selected' : ''}>${escapeHtml(catalogName(row))}${row.category ? ` · ${escapeHtml(row.category)}` : ''}</option>`).join('')}</select></label>`;
        }).join('')}</div></section>` : ''}
        ${asiEditor('species', data.speciesResolution, state.speciesChoice, data.speciesEval || { errors: [], option: null }, 'Incrementi della specie')}
        ${asiEditor('background', data.backgroundResolution, state.backgroundChoice, data.backgroundEval, 'Incrementi del background')}`;
    },

    background: () => {
      const data = derived();
      return `<div class="cb-intro"><h2>Scegli il background</h2></div><div class="cb-filters">${filterBox()}<label class="cb-filter"><span>Manuale</span><select data-cb-filter-source><option value="">Tutti</option>${[...new Set(optionList('backgrounds').map((row) => row.source).filter(Boolean))].sort().map((code) => `<option value="${escapeHtml(code)}">${escapeHtml(catalogSourceLabel(code))}</option>`).join('')}</select></label></div>
      <div class="cb-grid" data-cb-cards>${optionList('backgrounds').map((row) => card({ id: row.id, title: catalogName(row), sub: manualOf(row), source: row.source, compact: true, selected: state.backgroundId === row.id, attr: 'data-cb-background', detail: 'backgrounds' })).join('') || '<p class="cb-empty">Nessun background disponibile per questa versione.</p>'}</div>`;
    },

    skills: () => {
      const data = derived();
      const saves = state.classDetails ? extractClassSaves(state.classDetails) : [];
      const taken = new Set(data.skillSelection.selected);
      const group = (title, choices, picksKey, source) => choices.map((choice, index) => {
        const picks = state[picksKey][index] || [];
        return `<section class="cb-panel"><header><h3>${escapeHtml(title)}</h3><small>${picks.length}/${choice.count} scelte</small></header><div class="cb-chips cb-chips--select">${choice.from.map((key) => {
          const checked = picks.includes(key);
          const locked = !checked && (taken.has(key) || picks.length >= choice.count);
          return `<label class="ui-choice-chip cb-pill ${locked ? 'is-locked' : ''}"><input type="checkbox" data-cb-skill="${source}" data-index="${index}" value="${key}" ${checked ? 'checked' : ''} ${locked ? 'disabled' : ''}><span>${escapeHtml(skillLabel(key))}</span></label>`;
        }).join('')}</div></section>`;
      }).join('');
      return `<div class="cb-intro"><h2>Competenze</h2><p>Le competenze imposte da classe e background sono già assegnate; scegli le restanti dai gruppi indicati.</p></div>
        <section class="cb-panel"><header><h3>Già assegnate</h3></header><div class="cb-chips">${saves.map((key) => `<span class="cb-chip cb-chip--save">TS ${ABILITY_LABELS_IT[key]}</span>`).join('')}${data.skillSelection.fixed.map((key) => `<span class="cb-chip cb-chip--skill">${escapeHtml(skillLabel(key))}</span>`).join('') || (saves.length ? '' : '<span class="cb-empty">Nessuna</span>')}</div></section>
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
      const sourceHtml = (source) => {
        const gold = eq.selection.goldAlt[source.sourceId];
        const goldOn = gold !== undefined && gold !== null;
        const average = averageGoldFromFormula(source.goldAlternative);
        const goldBlock = source.goldAlternative ? `<div class="cb-eq-gold"><label class="ui-choice-chip cb-pill"><input type="checkbox" data-cb-eq-gold="${escapeHtml(source.sourceId)}" ${goldOn ? 'checked' : ''}><span>Usa l’alternativa in denaro (${escapeHtml(source.goldAlternative)} mo)</span></label>${goldOn ? `<label class="cb-eq-pick"><span>Monete d’oro</span><input type="number" min="0" data-cb-eq-gold-amount="${escapeHtml(source.sourceId)}" value="${gold}"></label>${average ? `<button type="button" class="cb__ghost" data-cb-eq-gold-avg="${escapeHtml(source.sourceId)}" data-avg="${average}">Usa la media (${average})</button>` : ''}` : ''}</div>` : '';
        return `<section class="cb-panel"><header><h3>${source.type === 'class' ? 'Classe' : 'Background'}: ${escapeHtml(source.ownerName)}</h3></header>${goldBlock}${goldOn ? '<p class="cb-note">Scegliendo il denaro rinunci all’equipaggiamento di questa sorgente.</p>' : source.groups.map(groupHtml).join('') || '<p class="cb-empty">Nessun oggetto previsto.</p>'}</section>`;
      };
      const finalItems = resolution.items.map((entry) => `<span class="cb-chip cb-chip--skill">${escapeHtml(itemById(entry.sharedItemId) ? itemName(itemById(entry.sharedItemId)) : 'Oggetto')}${entry.quantity > 1 ? ` ×${entry.quantity}` : ''}</span>`).join('');
      return `<div class="cb-intro"><h2>Equipaggiamento iniziale</h2><p>Scegli le alternative previste da classe e background. Gli oggetti verranno aggiunti all’inventario senza essere equipaggiati.</p></div>
        ${eq.error ? `<p class="cb-warnings">Dotazione iniziale non disponibile dal catalogo${typeof eq.error === 'string' ? ` (${escapeHtml(eq.error)})` : ''}: potrai aggiungere gli oggetti dall’inventario.</p>` : ''}
        ${eq.sources.map(sourceHtml).join('') || (eq.error ? '' : '<p class="cb-empty">Nessuna dotazione iniziale nel catalogo per questa classe o background.</p>')}
        <section class="cb-panel"><header><h3>Dotazione finale</h3><small>${resolution.coinsCp ? escapeHtml(formatCoins(resolution.coinsCp)) : ''}</small></header><div class="cb-chips">${finalItems || '<span class="cb-empty">Nessun oggetto ancora selezionato</span>'}</div>${resolution.skipped.length ? `<p class="cb-note">Da gestire manualmente: ${resolution.skipped.map((entry) => escapeHtml(entry.label)).join(', ')}</p>` : ''}</section>`;
    },

    features: () => {
      const features = state.features;
      if (!features.loadedKey) return '<p class="cb-empty">Caricamento delle abilità…</p>';
      const grants = grantsUpToLevel(features.progression, state.level);
      const groups = features.progression?.choiceGroups || [];
      const grantList = grants.length ? `<ul class="cb-feature-list">${grants.map((grant) => `<li><b>Lv. ${Number(grant.unlock_level) || 1}</b><span><strong>${escapeHtml(catalogName(grant.entity))}</strong><small>${escapeHtml(cleanText(catalogDescription(grant.entity, grant.notes || '')).slice(0, 110))}</small></span></li>`).join('')}</ul>` : '<p class="cb-empty">Nessuna abilità automatica per questo livello.</p>';
      const groupsHtml = groups.map((group) => {
        const limit = choiceCountAtLevel(group, state.level);
        if (!limit) return '';
        const picked = features.choices[group.id] || [];
        return `<section class="cb-panel"><header><h3>${escapeHtml(catalogName(group))}</h3><small>${picked.length}/${limit} scelte</small></header><div class="cb-chips cb-chips--select">${group.options.map((option) => {
          const checked = picked.includes(String(option.id));
          const locked = !checked && picked.length >= limit;
          return `<label class="ui-choice-chip cb-pill ${locked ? 'is-locked' : ''}"><input type="checkbox" data-cb-feature-option="${escapeHtml(group.id)}" value="${escapeHtml(option.id)}" ${checked ? 'checked' : ''}><span>${escapeHtml(optionLabel(option))}</span></label>`;
        }).join('')}</div></section>`;
      }).join('');
      return `<div class="cb-split cb-split--features"><section class="cb-panel"><header><h3>Abilità del personaggio</h3><small>Verranno convertite nelle abilità della scheda</small></header>${features.error ? '<p class="cb-warnings">Catalogo delle abilità non disponibile.</p>' : ''}${grantList}</section><div class="cb-split__side">${groupsHtml || '<p class="cb-note">Nessuna scelta di abilità richiesta a questo livello.</p>'}</div></div>`;
    },

    summary: () => {
      const data = derived();
      const rows = ABILITY_KEYS.map((key) => `<div><small>${ABILITY_LABELS_IT[key]}</small><strong>${data.totals.final[key]}</strong><em>${signed(abilityModifier(data.totals.final[key]))}</em></div>`).join('');
      const hitDie = parseHitDie(state.classDetails);
      return `<div class="cb-intro"><h2>Riepilogo</h2><p>Controlla le scelte: potrai modificare ogni dettaglio dalla scheda del personaggio.</p></div>
        <section class="cb-panel"><dl class="cb-summary"><div><dt>Nome</dt><dd>${escapeHtml(state.name)}</dd></div><div><dt>Regole</dt><dd>D&amp;D ${state.version}</dd></div><div><dt>Classe</dt><dd>${escapeHtml(catalogName(state.classDetails))} ${state.level}${state.subclass ? ` · ${escapeHtml(catalogName(state.subclass))}` : ''}</dd></div><div><dt>Specie</dt><dd>${escapeHtml(catalogName(state.speciesSources?.species))}${state.speciesSources?.variant ? ` (${escapeHtml(catalogName(state.speciesSources.variant))})` : ''}</dd></div><div><dt>Background</dt><dd>${escapeHtml(catalogName(state.background))}</dd></div>${hitDie ? `<div><dt>Dado vita</dt><dd>d${hitDie}</dd></div>` : ''}</dl></section>
        <section class="cb-panel"><header><h3>Caratteristiche</h3></header><div class="cb-scores">${rows}</div></section>
        <section class="cb-panel"><header><h3>Competenze</h3></header><div class="cb-chips">${data.skillSelection.selected.map((key) => `<span class="cb-chip cb-chip--skill">${escapeHtml(skillLabel(key))}</span>`).join('') || '<span class="cb-empty">Nessuna</span>'}</div></section>
        ${(() => {
    const resolution = resolveEquipment(state.equipment.sources, state.equipment.selection);
    const nameOf = (id) => { const item = state.equipment.items.find((entry) => String(entry.id) === String(id)); return item ? (item.name_it || item.name) : 'Oggetto'; };
    return `<section class="cb-panel"><header><h3>Equipaggiamento</h3><small>${resolution.coinsCp ? escapeHtml(formatCoins(resolution.coinsCp)) : ''}</small></header><div class="cb-chips">${resolution.items.map((entry) => `<span class="cb-chip cb-chip--skill">${escapeHtml(nameOf(entry.sharedItemId))}${entry.quantity > 1 ? ` ×${entry.quantity}` : ''}</span>`).join('') || '<span class="cb-empty">Nessuno</span>'}</div></section>`;
  })()}
        ${data.asiPoints && asiRemaining(data.asiPoints, state.asi) > 0 ? `<p class="cb-warnings">Hai ancora ${asiRemaining(data.asiPoints, state.asi)} punti di aumento di classe non assegnati.</p>` : ''}`;
    }
  };
}
