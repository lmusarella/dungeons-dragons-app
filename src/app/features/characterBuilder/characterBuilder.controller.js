import { POINT_BUY_BUDGET, POINT_BUY_MAX, POINT_BUY_MIN, STEPS } from './characterBuilder.constants.js';
import { buildCharacterBuilderView, buildBuilderSteps, createBuilderStepViews } from './characterBuilder.view.js';
import { navigate } from '../../core/router/router.js';
import { getState, setActiveCharacter, setState } from '../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../shared/ui/components.js';
import { createCharacter } from '../home/services/character.repository.js';
import { ABILITY_KEYS } from '../../shared/constants/character.js';
import { getClassDetails, getClassFeatureLevels, getSpeciesAsiSources } from '../dndCatalog/services/catalogRelations.repository.js';
import { loadBackgroundRecord, loadBuilderOptions, loadFeats } from './services/builder.repository.js';
import { asiPointsAfterFeats, choiceCountAtLevel, featSlots, featuresComplete, grantsBonusFeat, selectedOptionIds } from './characterBuilder.features.js';
import { randomCharacterName } from './characterBuilder.names.js';
import { getSpellcastingProfile, grantedSpells, isSpellGroup, spellEntry, spellsComplete } from './characterBuilder.spells.js';
import { searchSharedSpells } from '../home/services/spellbook.repository.js';
import { getCharacterProgression } from '../dndCatalog/services/catalogRelations.repository.js';
import { syncCatalogResources } from '../home/shortcuts/resources/catalogResourceSync.js';
import {
  buildSpeciesAsiRecord, emptyAsi, evaluateAsiChoice, reconcileAsiChoice, resolveBackgroundAsi, resolveSpeciesAsi,
  asiLevelsFromFeatures, asiPointsForLevel, buildCharacterPayload, canAddAsi,
  computeAbilityTotals, defaultBaseScores, extractBackgroundSkills, extractClassSkills,
  pointBuySpent, resolveBaseScores, resolveSkillSelection, validateBaseScores
} from './characterBuilder.model.js';
import { getSharedItemsByIds, listSharedItemsByCategories } from '../library/services/itemLibrary.service.js';
import { openEquipmentItemDetail } from '../home/shortcuts/inventory/itemDetail.controller.js';
import { applyStartingEquipmentOnce, buildStartingEquipmentRecord, fetchStartingEquipment } from '../startingEquipment/startingEquipment.controller.js';
import { categoryFilter, entryEquipmentType, resolveEquipment } from '../startingEquipment/startingEquipment.model.js';
import { bindBundleItems } from '../startingEquipment/bundle.view.js';
import '../../../styles/features/characterBuilder.css';

function createState() {
  return {
    step: 0, maxStep: 0, loading: false, version: null, name: '', level: 1,
    options: null, classId: null, classDetails: null, asiLevels: { levels: [], fromCatalog: false }, subclass: null,
    speciesId: null, variantId: null, speciesSources: null, speciesChoice: { optionId: null, picks: [] },
    background: null, backgroundId: null, backgroundChoice: { optionId: null, picks: [] },
    abilities: { mode: 'pointbuy', pointBuy: defaultBaseScores(), standard: {}, manual: Object.fromEntries(ABILITY_KEYS.map((key) => [key, 10])) },
    asi: {}, classPicks: [], backgroundPicks: [], filter: '', sources: null, availableSources: [], filterSources: false, alignment: '',
    features: { loadedKey: null, progression: null, choices: {}, error: false }, spells: { loadedKey: null, rows: [], error: false, picks: { cantrips: [], prepared: [] } }, feats: [], featOptions: { version: null, rows: [] }, sliderFocus: {},
    equipment: { key: null, sources: [], items: [], error: false, step: 0, selection: { alternatives: {}, categoryPicks: {}, goldAlt: {}, acknowledged: {} } }
  };
}

export async function renderCharacterBuilder(container) {
  const state = createState();
  const { user } = getState();
  container.innerHTML = buildCharacterBuilderView();
  const body = container.querySelector('[data-cb-body]');
  const stepsNav = container.querySelector('[data-cb-steps]');
  const hint = container.querySelector('[data-cb-hint]');
  const titleEl = container.querySelector('[data-cb-title]');
  const descriptionEl = container.querySelector('[data-cb-desc]');
  const nextButton = document.querySelector('[data-footer-wizard="next"]');
  const backButton = document.querySelector('[data-footer-wizard="back"]');
  const chooseButton = document.querySelector('[data-footer-wizard="choose"]');
  const cancelButton = container.querySelector('[data-cb-cancel]');

  const derived = () => {
    const speciesResolution = state.speciesSources
      ? resolveSpeciesAsi({ species: state.speciesSources.species, variant: state.speciesSources.variant, variants: state.speciesSources.variants, copyChain: state.speciesSources.copyChain, rulesVersion: state.version })
      : null;
    const backgroundResolution = resolveBackgroundAsi({ background: state.background, rulesVersion: state.version });
    const speciesEval = speciesResolution ? evaluateAsiChoice(speciesResolution, state.speciesChoice) : null;
    const backgroundEval = evaluateAsiChoice(backgroundResolution, state.backgroundChoice);
    const base = resolveBaseScores(state.abilities);
    const totals = computeAbilityTotals({ base, species: speciesEval?.applied || emptyAsi(), background: backgroundEval.applied, asi: state.asi });
    const classSkills = state.classDetails ? extractClassSkills(state.classDetails) : { fixed: [], choices: [] };
    const backgroundSkills = state.background ? extractBackgroundSkills(state.background) : { fixed: [], choices: [] };
    const skillSelection = resolveSkillSelection({ classSkills, backgroundSkills, classPicks: state.classPicks, backgroundPicks: state.backgroundPicks });
    const rawAsiPoints = asiPointsForLevel(state.asiLevels.levels, state.level);
    const bonusFeat = grantsBonusFeat({ species: state.speciesSources?.species, variant: state.speciesSources?.variant, version: state.version });
    const slots = featSlots({ asiPoints: rawAsiPoints, bonusFeat });
    const asiPoints = asiPointsAfterFeats({ asiPoints: rawAsiPoints, feats: state.feats, bonusFeat });
    return { featSlots: slots, bonusFeat, speciesResolution, backgroundResolution, speciesEval, backgroundEval, base, totals, classSkills, backgroundSkills, skillSelection, asiPoints };
  };

  const subclassAvailable = () => Boolean(state.classDetails?.subclasses?.length) && state.level >= (state.classDetails.subclass_selection_level || 1);

  const spellProfile = () => getSpellcastingProfile(state.classDetails, state.level, derived().totals.final);
  const spellAvailability = () => ({ cantrips: state.spells.rows.filter((row) => Number(row.level) === 0).length, prepared: state.spells.rows.filter((row) => Number(row.level) > 0).length });
  const spellsDone = () => spellsComplete({
    profile: spellProfile(), picks: { ...state.spells.picks, available: spellAvailability() },
    groups: (state.features.progression?.choiceGroups || []).filter(isSpellGroup), choices: state.features.choices, level: state.level, choiceCount: choiceCountAtLevel
  });

  const validate = (key) => {
    const data = derived();
    switch (key) {
      case 'version':
        if (!state.version) return 'Scegli la versione delle regole.';
        if (!state.name.trim()) return 'Inserisci il nome del personaggio.';
        if (!(state.level >= 1 && state.level <= 20)) return 'Il livello deve essere tra 1 e 20.';
        return null;
      case 'class':
        if (!state.classId) return 'Scegli una classe.';
        return !subclassAvailable() || state.subclass ? null : 'Scegli una sottoclasse.';
      case 'species': return state.speciesId ? null : 'Scegli una specie.';
      case 'abilities': {
        const base = validateBaseScores(state.abilities);
        if (!base.valid) return base.errors[0] || 'Completa la distribuzione dei punteggi.';
        if (data.speciesResolution?.options.length && !data.speciesEval.complete) return 'Completa gli incrementi di caratteristica della specie.';
        if (data.backgroundResolution.options.length && !data.backgroundEval.complete) return 'Completa gli incrementi di caratteristica del background.';
        return null;
      }
      case 'background': return state.backgroundId ? null : 'Scegli un background.';
      case 'skills': return data.skillSelection.complete ? null : 'Completa le scelte di competenza.';
      case 'spells': return state.spells.loadedKey && !spellsDone() ? 'Completa le scelte di incantesimi richieste.' : null;
      case 'features': return state.features.loadedKey && !featuresComplete({ choiceGroups: (state.features.progression?.choiceGroups || []).filter((group) => !isSpellGroup(group)) }, state.features.choices, state.level) ? 'Completa le scelte di abilità richieste.' : null;
      case 'equipment': return resolveEquipment(state.equipment.sources, state.equipment.selection).complete ? null : 'Completa le scelte dell’equipaggiamento iniziale.';
      default: return null;
    }
  };

  const renderers = createBuilderStepViews(state, derived);

  const render = () => {
    const key = STEPS[state.step].key;
    const previousKey = body.dataset.step;
    const previousScrollTop = body.scrollTop;
    const error = validate(key);
    stepsNav.innerHTML = buildBuilderSteps(state, STEPS);
    body.dataset.step = key;
    titleEl.textContent = STEPS[state.step].title;
    descriptionEl.textContent = STEPS[state.step].description;
    body.innerHTML = renderers[key]();
    const last = state.step === STEPS.length - 1;
    backButton.disabled = state.step === 0;
    nextButton.querySelector('strong').textContent = last ? 'Crea personaggio' : 'Avanti';
    nextButton.disabled = state.loading || Boolean(error);
    hint.textContent = state.loading ? '' : error || '';
    bindBody(key);
    // Le card degli slider si selezionano direttamente: nessuna CTA duplicata nel footer.
    if (chooseButton) chooseButton.style.display = 'none';
    bindSlider();
    if (previousKey === key && previousScrollTop > 0) requestAnimationFrame(() => { body.scrollTop = previousScrollTop; });
  };

  const busy = async (task) => {
    state.loading = true;
    nextButton.disabled = true;
    backButton.disabled = true;
    setGlobalLoading(true);
    try { await task(); } catch (error) { createToast(error?.message || 'Operazione non riuscita', 'error'); } finally { setGlobalLoading(false); state.loading = false; render(); }
  };

  const resetFromVersion = () => {
    Object.assign(state, { options: null, classId: null, classDetails: null, asiLevels: { levels: [], fromCatalog: false }, subclass: null, speciesId: null, variantId: null, speciesSources: null, speciesChoice: { optionId: null, picks: [] }, background: null, backgroundId: null, backgroundChoice: { optionId: null, picks: [] }, asi: {}, classPicks: [], backgroundPicks: [] });
  };

  const loadEquipment = async () => {
    const key = `${state.classId}|${state.backgroundId}`;
    if (state.equipment.key === key) return;
    await busy(async () => {
      let sources = [];
      let error = false;
      try { sources = await fetchStartingEquipment({ classId: state.classId, backgroundId: state.backgroundId }); } catch (cause) { console.error('Dotazione iniziale non caricata', cause); error = cause?.message || true; }
      const entries = sources.flatMap((source) => source.groups.flatMap((group) => group.options.flatMap((option) => option.entries)));
      const categories = [...new Set(entries.filter((entry) => entry.kind === 'category').flatMap((entry) => categoryFilter(entryEquipmentType(entry))?.categories || []))];
      const items = categories.length ? await listSharedItemsByCategories(categories).catch(() => []) : [];
      const missingIds = [...new Set(entries.filter((entry) => entry.kind === 'item').map((entry) => entry.itemId))].filter((id) => !items.some((item) => String(item.id) === id));
      const extra = missingIds.length ? await getSharedItemsByIds(missingIds).catch(() => []) : [];
      state.equipment = { key, sources, items: [...items, ...extra], error, step: 0, selection: { alternatives: {}, categoryPicks: {}, goldAlt: {}, acknowledged: {} } };
    });
  };

  const featuresKey = () => [state.feats.join(','), state.classId, state.subclass?.id, state.speciesId, state.variantId, state.backgroundId, state.level, state.version].join('|');

  const loadFeatures = async () => {
    const key = featuresKey();
    if (state.features.loadedKey === key) return;
    await busy(async () => {
      let progression = { automaticGrants: [], choiceGroups: [] };
      let error = false;
      try {
        progression = await getCharacterProgression({
          classId: state.classId, subclassId: state.subclass?.id, speciesId: state.speciesId, speciesVariantId: state.variantId,
          backgroundId: state.backgroundId, featIds: state.feats, level: state.level, classLevel: state.level, rulesVersion: state.version
        });
      } catch (cause) { console.error('Abilità del catalogo non caricate', cause); error = true; }
      state.features = { loadedKey: key, progression, choices: {}, error };
    });
  };

  const loadSpells = async () => {
    if (state.features.loadedKey !== featuresKey()) await loadFeatures();
    const key = `${featuresKey()}|spells`;
    if (state.spells.loadedKey === key) return;
    await busy(async () => {
      const profile = spellProfile();
      let rows = [];
      let error = false;
      if (profile.isCaster && profile.casterKey) {
        try {
          for (let level = 0; level <= profile.maxLevel; level += 1) {
            let page = 1;
            let result;
            do {
              result = await searchSharedSpells({ casterClasses: [profile.casterKey], rulesVersion: state.version, level, page, pageSize: 50 });
              rows.push(...result.items);
              page += 1;
            } while (result.page * result.pageSize < result.total);
          }
          rows = rows.filter((row) => String(row.rules_version || state.version) === state.version);
        } catch (cause) { console.error('Lista incantesimi non caricata', cause); error = true; rows = []; }
      }
      state.spells = { loadedKey: key, rows, error, picks: { cantrips: [], prepared: [] } };
    });
  };

  const loadFeatOptions = async () => {
    const data = derived();
    if (!data.featSlots || state.featOptions.version === state.version) return;
    try { state.featOptions = { version: state.version, rows: await loadFeats(state.version) }; render(); } catch (cause) { console.error('Talenti non caricati', cause); state.featOptions = { version: state.version, rows: [] }; }
  };

  const refreshSpeciesChoice = () => {
    const resolution = derived().speciesResolution;
    state.speciesChoice = resolution ? reconcileAsiChoice(resolution, {}) : { optionId: null, picks: [] };
  };

  const goTo = (index) => {
    state.step = Math.max(0, Math.min(STEPS.length - 1, index));
    state.maxStep = Math.max(state.maxStep, state.step);
    render();
    if (['equipment', 'summary'].includes(STEPS[state.step].key)) void loadEquipment();
    if (STEPS[state.step].key === 'abilities') void loadFeatOptions();
    if (STEPS[state.step].key === 'features') void loadFeatures();
    if (STEPS[state.step].key === 'spells') void loadSpells();
    container.querySelector('.cb__body')?.scrollTo?.({ top: 0 });
  };

  function bindBody(key) {
    const on = (selector, event, handler) => body.querySelectorAll(selector).forEach((element) => element.addEventListener(event, () => handler(element)));
    const bindFilter = () => {
      const input = body.querySelector('[data-cb-filter]');
      const sourceSelect = body.querySelector('[data-cb-filter-source]');
      const sizeSelect = body.querySelector('[data-cb-filter-size]');
      const apply = () => {
        const text = (input?.value || '').trim().toLowerCase();
        body.querySelectorAll('[data-cb-cards] [data-cb-filter-text], [data-cb-slider] [data-cb-filter-text]').forEach((cardElement) => {
          cardElement.hidden = (Boolean(text) && !cardElement.dataset.cbFilterText.includes(text))
            || (Boolean(sourceSelect?.value) && cardElement.dataset.cbSource !== sourceSelect.value)
            || (Boolean(sizeSelect?.value) && cardElement.dataset.cbSize !== sizeSelect.value);
        });
      };
      [input, sourceSelect, sizeSelect].forEach((control) => control?.addEventListener(control.tagName === 'INPUT' ? 'input' : 'change', () => { apply(); body.dispatchEvent(new Event('cb-refilter')); }));
    };
    if (key === 'version') {
      on('[data-cb-version]', 'click', async (element) => {
        const version = element.dataset.cbVersion;
        if (version === state.version) return;
        state.version = version;
        resetFromVersion();
        await busy(async () => {
          state.options = await loadBuilderOptions(version);
          state.availableSources = state.options.availableSources || [];
          state.sources = state.filterSources ? new Set(state.availableSources.map((entry) => entry.code)) : null;
        });
      });
      body.querySelector('[data-cb-name]')?.addEventListener('input', (event) => { state.name = event.target.value; const error = validate('version'); nextButton.disabled = Boolean(error); hint.textContent = error || ''; });
      on('[data-cb-alignment-card]', 'click', (element) => { state.alignment = state.alignment === element.dataset.cbAlignmentCard ? '' : element.dataset.cbAlignmentCard; render(); });
      on('[data-cb-random-name]', 'click', (element) => { state.name = randomCharacterName(element.dataset.cbRandomName); render(); });
      const setLevel = (value) => {
        state.level = Math.min(20, Math.max(1, Number(value) || 1));
        if (state.classDetails && !subclassAvailable()) state.subclass = null;
        state.asi = {};
        state.feats = [];
        render();
      };
      body.querySelector('[data-cb-level]')?.addEventListener('change', (event) => setLevel(event.target.value));
      on('[data-cb-level-step]', 'click', (element) => setLevel(state.level + Number(element.dataset.cbLevelStep)));
      on('[data-cb-filter-sources]', 'click', () => {
        state.filterSources = !state.filterSources;
        state.sources = state.filterSources ? new Set(state.availableSources.map((entry) => entry.code)) : null;
        render();
      });
      on('[data-cb-source-toggle]', 'change', (element) => {
        const next = new Set(state.sources || []);
        if (element.checked) next.add(element.dataset.cbSourceToggle); else next.delete(element.dataset.cbSourceToggle);
        state.sources = next;
        render();
      });
      on('[data-cb-sources-all]', 'click', (element) => {
        state.sources = element.dataset.cbSourcesAll === '1' ? new Set(state.availableSources.map((entry) => entry.code)) : new Set();
        render();
      });
    }
    if (key === 'class') {
      bindFilter();
      on('[data-cb-class]', 'click', async (element) => {
        const id = element.dataset.cbClass;
        if (id === state.classId) return;
        await busy(async () => {
          state.classId = id;
          state.subclass = null;
          state.classPicks = [];
          state.asi = {};
          state.classDetails = await getClassDetails(id, state.version);
          const levelRows = await getClassFeatureLevels(id, state.version).catch(() => []);
          state.asiLevels = asiLevelsFromFeatures(levelRows);
        });
      });
      on('[data-cb-class-change]', 'click', () => {
        Object.assign(state, { classId: null, classDetails: null, subclass: null, classPicks: [], asi: {}, asiLevels: { levels: [], fromCatalog: false } });
        render();
      });
      on('[data-cb-subclass]', 'click', (element) => { state.subclass = state.classDetails.subclasses.find((row) => String(row.id) === element.dataset.cbSubclass) || null; render(); });
    }
    if (key === 'species') {
      bindFilter();
      on('[data-cb-species]', 'click', async (element) => {
        if (element.dataset.cbSpecies === state.speciesId) return;
        await busy(async () => {
          state.speciesId = element.dataset.cbSpecies;
          state.variantId = null;
          state.speciesSources = await getSpeciesAsiSources(state.speciesId, null, state.version);
          refreshSpeciesChoice();
        });
      });
      on('[data-cb-species-change]', 'click', () => {
        Object.assign(state, { speciesId: null, variantId: null, speciesSources: null, speciesChoice: { optionId: null, picks: [] } });
        render();
      });
      on('[data-cb-variant]', 'click', async (element) => {
        await busy(async () => {
          state.variantId = element.dataset.cbVariant || null;
          state.speciesSources = await getSpeciesAsiSources(state.speciesId, state.variantId, state.version);
          refreshSpeciesChoice();
        });
      });
    }

    on('[data-cb-detail]', 'click', async (element) => {
      const [catalogKey, id] = element.dataset.cbDetail.split(':');
      setGlobalLoading(true);
      try {
        const { openCatalogDetailById } = await import('../dndCatalog/dndCatalog.controller.js');
        await openCatalogDetailById(catalogKey, id);
      } catch (error) {
        console.error('Dettaglio non disponibile', error);
        createToast(error?.message || 'Dettaglio non disponibile', 'error');
      } finally { setGlobalLoading(false); }
    });
    if (key === 'abilities') {
      on('[data-cb-mode]', 'click', (element) => { state.abilities.mode = element.dataset.cbMode; render(); });
      on('[data-cb-pb]', 'click', (element) => {
        const ability = element.dataset.cbPb;
        const next = state.abilities.pointBuy[ability] + Number(element.dataset.dir);
        if (next < POINT_BUY_MIN || next > POINT_BUY_MAX) return;
        const candidate = { ...state.abilities.pointBuy, [ability]: next };
        if (pointBuySpent(candidate) > POINT_BUY_BUDGET) return;
        state.abilities.pointBuy = candidate;
        render();
      });
      on('[data-cb-std]', 'change', (element) => { state.abilities.standard = { ...state.abilities.standard, [element.dataset.cbStd]: Number(element.value) || undefined }; render(); });
      on('[data-cb-manual]', 'change', (element) => { state.abilities.manual = { ...state.abilities.manual, [element.dataset.cbManual]: Math.min(18, Math.max(3, Number(element.value) || 10)) }; render(); });
      on('[data-cb-asi]', 'click', (element) => {
        const ability = element.dataset.cbAsi;
        const data = derived();
        const direction = Number(element.dataset.dir);
        if (direction > 0 && !canAddAsi(data.asiPoints, state.asi, data.totals.preAsi, ability)) return;
        state.asi = { ...state.asi, [ability]: Math.max(0, (state.asi[ability] || 0) + direction) };
        render();
      });
    }
    if (key === 'abilities') {
      on('[data-cb-feat-search]', 'input', (element) => {
        const query = element.value.trim().toLocaleLowerCase('it');
        body.querySelectorAll('[data-cb-feat] option').forEach((option) => {
          if (!option.value || option.selected) option.hidden = false;
          else option.hidden = Boolean(query) && !option.textContent.toLocaleLowerCase('it').includes(query);
        });
      });
      on('[data-cb-feat]', 'change', (element) => {
        const slot = Number(element.dataset.cbFeat);
        const next = [...state.feats];
        if (element.value) next[slot] = element.value; else next.splice(slot, 1);
        state.feats = next.filter(Boolean);
        state.asi = {};
        render();
      });
    }
    if (key === 'spells') {
      on('[data-cb-spell-pick]', 'change', (element) => {
        const kind = element.dataset.cbSpellPick;
        const profile = spellProfile();
        const limit = kind === 'cantrips' ? profile.cantrips : profile.pickCount;
        const current = state.spells.picks[kind];
        const next = element.checked ? [...current, element.value] : current.filter((value) => value !== element.value);
        state.spells.picks = { ...state.spells.picks, [kind]: next.length > limit ? next.slice(next.length - limit) : next };
        render();
      });
      body.querySelector('[data-cb-spell-search]')?.addEventListener('input', (event) => {
        const text = event.target.value.trim().toLowerCase();
        body.querySelectorAll('[data-cb-spell-name]').forEach((label) => { label.hidden = Boolean(text) && !label.dataset.cbSpellName.includes(text); });
      });
      on('[data-cb-spell-nav]', 'click', (element) => {
        const track = body.querySelector(`[data-cb-spell-track="${CSS.escape(element.dataset.cbSpellNav)}"]`);
        if (track) track.scrollBy({ left: Number(element.dataset.dir) * Math.max(220, track.clientWidth * .72), behavior: 'smooth' });
      });
    }
    if (key === 'features' || key === 'spells') {
      on('[data-cb-feature-option]', 'change', (element) => {
        const groupId = element.dataset.cbFeatureOption;
        const group = (state.features.progression?.choiceGroups || []).find((entry) => String(entry.id) === groupId);
        const limit = choiceCountAtLevel(group, state.level);
        const current = state.features.choices[groupId] || [];
        let next = element.checked ? [...current, element.value] : current.filter((value) => value !== element.value);
        if (next.length > limit) next = next.slice(next.length - limit);
        state.features.choices = { ...state.features.choices, [groupId]: next };
        render();
      });
    }
    if (key === 'abilities') {
      ['species', 'background'].forEach((scope) => {
        const choiceKey = scope === 'species' ? 'speciesChoice' : 'backgroundChoice';
        const resolution = () => (scope === 'species' ? derived().speciesResolution : derived().backgroundResolution);
        on(`[data-cb-asi-option="${scope}"]`, 'change', (element) => { state[choiceKey] = reconcileAsiChoice(resolution(), { optionId: element.value, picks: [] }); render(); });
        on(`[data-cb-asi-pick="${scope}"]`, 'change', (element) => {
          const option = (scope === 'species' ? derived().speciesEval : derived().backgroundEval)?.option;
          if (!option) return;
          const picks = option.picks.map((pick, index) => [...body.querySelectorAll(`[data-cb-asi-pick="${scope}"][data-pick="${index}"]`)].map((select) => select.value));
          state[choiceKey] = { optionId: option.id, picks };
          render();
        });
      });
    }
    if (key === 'background') {
      bindFilter();
      on('[data-cb-background]', 'click', async (element) => {
        if (element.dataset.cbBackground === state.backgroundId) return;
        await busy(async () => {
          state.backgroundId = element.dataset.cbBackground;
          state.background = await loadBackgroundRecord(state.backgroundId, state.version);
          state.backgroundPicks = [];
          const resolution = resolveBackgroundAsi({ background: state.background, rulesVersion: state.version });
          state.backgroundChoice = reconcileAsiChoice(resolution, {});
        });
      });
    }
    if (key === 'equipment' || key === 'summary') {
      bindBundleItems(body, async (id) => {
        const [child] = await getSharedItemsByIds([id]).catch(() => []);
        if (child) void openEquipmentItemDetail(child, { catalogMode: true, shortcutSize: true, showFooter: true });
      });
      on('[data-cb-eq-item]', 'click', async (element) => {
        const item = state.equipment.items.find((entry) => String(entry.id) === element.dataset.cbEqItem) || (await getSharedItemsByIds([element.dataset.cbEqItem]).catch(() => []))[0];
        if (item) void openEquipmentItemDetail(item, { catalogMode: true, shortcutSize: true, showFooter: true });
      });
    }
    if (key === 'equipment') {
      const selection = state.equipment.selection;
      on('[data-cb-eq-step]', 'click', (element) => {
        const stepCount = state.equipment.sources.reduce((total, source) => total + Math.max(1, source.groups?.length || 0), 0);
        const max = Math.max(0, stepCount - 1);
        state.equipment.step = Math.max(0, Math.min(max, state.equipment.step + Number(element.dataset.cbEqStep || 0)));
        render();
      });
      on('[data-cb-eq-alt]', 'change', (element) => { selection.alternatives = { ...selection.alternatives, [element.dataset.cbEqAlt]: element.value }; render(); });
      on('[data-cb-eq-pick]', 'change', (element) => { selection.categoryPicks = { ...selection.categoryPicks, [element.dataset.cbEqPick]: element.value || undefined }; render(); });
      on('[data-cb-eq-ack]', 'change', (element) => { selection.acknowledged = { ...selection.acknowledged, [element.dataset.cbEqAck]: element.checked }; render(); });
      on('[data-cb-eq-gold]', 'change', (element) => { selection.goldAlt = { ...selection.goldAlt, [element.dataset.cbEqGold]: element.checked ? 0 : null }; render(); });
      on('[data-cb-eq-gold-amount]', 'change', (element) => { selection.goldAlt = { ...selection.goldAlt, [element.dataset.cbEqGoldAmount]: Math.max(0, Math.floor(Number(element.value) || 0)) }; render(); });
      on('[data-cb-eq-gold-avg]', 'click', (element) => { selection.goldAlt = { ...selection.goldAlt, [element.dataset.cbEqGoldAvg]: Number(element.dataset.avg) }; render(); });
    }
    if (key === 'skills') {
      on('[data-cb-skill]', 'change', (element) => {
        const picksKey = element.dataset.cbSkill === 'class' ? 'classPicks' : 'backgroundPicks';
        const index = Number(element.dataset.index);
        const list = [...(state[picksKey][index] || [])];
        const next = element.checked ? [...list, element.value] : list.filter((value) => value !== element.value);
        const copy = [...state[picksKey]];
        copy[index] = next;
        state[picksKey] = copy;
        render();
      });
    }
  }

  const bindSlider = () => {
    const track = body.querySelector('[data-cb-slider]');
    if (!track) return;
    const stateKey = track.dataset.cbSlider;
    const visible = () => [...track.querySelectorAll('[data-cb-slide]')].filter((slide) => !slide.hidden);
    const centerOf = (slide) => slide.offsetLeft + slide.offsetWidth / 2;
    const goTo = (slide, behavior = 'smooth') => track.scrollTo({ left: centerOf(slide) - track.clientWidth / 2, behavior });
    const focus = () => {
      const center = track.scrollLeft + track.clientWidth / 2;
      const nearest = visible().reduce((best, slide) => (!best || Math.abs(centerOf(slide) - center) < Math.abs(centerOf(best) - center) ? slide : best), null);
      track.querySelectorAll('[data-cb-slide]').forEach((slide) => slide.classList.toggle('is-focused', slide === nearest));
      if (nearest) state.sliderFocus[stateKey] = nearest.dataset.cbSlide;
      const slides = visible();
      const counter = body.querySelector('[data-cb-slider-count]');
      if (counter) counter.textContent = nearest ? `${slides.indexOf(nearest) + 1} / ${slides.length}` : '0';
    };
    let timer = null;
    track.addEventListener('scroll', () => { window.clearTimeout(timer); timer = window.setTimeout(focus, 90); }, { passive: true });
    track.addEventListener('click', (event) => {
      const slide = event.target.closest('[data-cb-slide]');
      if (!slide || event.target.closest('.cb-slide__info')) return;
      if (!slide.classList.contains('is-focused')) goTo(slide);
      if (!event.target.closest('.cb-slide__choose')) slide.querySelector('.cb-slide__choose')?.click();
    }, true);
    const step = (direction) => { const slides = visible(); const index = slides.findIndex((slide) => slide.classList.contains('is-focused')); if (slides[index + direction]) goTo(slides[index + direction]); };
    body.querySelector('[data-cb-slider-prev]')?.addEventListener('click', () => step(-1));
    body.querySelector('[data-cb-slider-next]')?.addEventListener('click', () => step(1));
    body.addEventListener('cb-refilter', () => { const first = visible()[0]; if (first) { goTo(first, 'auto'); window.setTimeout(focus, 30); } });
    window.requestAnimationFrame(() => {
      const slides = visible();
      const remembered = slides.find((slide) => slide.dataset.cbSlide === state.sliderFocus[stateKey]) || slides.find((slide) => slide.classList.contains('is-selected')) || slides[0];
      if (remembered) { goTo(remembered, 'auto'); window.setTimeout(focus, 30); }
    });
  };

  const create = async () => {
    const data = derived();
    const speciesRecord = state.speciesSources?.species || null;
    const evaluation = data.speciesEval;
    const speciesAsiRecord = data.speciesResolution && evaluation
      ? buildSpeciesAsiRecord({ resolution: data.speciesResolution, choice: state.speciesChoice, evaluation, speciesId: state.speciesId, variantId: state.variantId })
      : null;
    const payload = buildCharacterPayload({
      userId: user.id, state, classRecord: state.classDetails, speciesRecord, backgroundRecord: state.background,
      finalScores: data.totals.final, skillSelection: data.skillSelection, speciesAsiRecord
    });
    const equipmentResolution = resolveEquipment(state.equipment.sources, state.equipment.selection);
    const equipmentRecord = buildStartingEquipmentRecord({ sources: state.equipment.sources, resolution: equipmentResolution, selection: state.equipment.selection });
    payload.data.starting_equipment = equipmentRecord;
    payload.data.catalog_choice_option_ids = selectedOptionIds(state.features.choices);
    const profile = spellProfile();
    const spellRows = new Map(state.spells.rows.map((row) => [String(row.id), row]));
    const spells = [
      ...grantedSpells(state.features.progression, state.level).map((grant) => spellEntry(grant.entity, 'always')),
      ...(state.features.progression?.choiceGroups || []).filter(isSpellGroup).flatMap((group) => (state.features.choices[group.id] || []).map((optionId) => group.options.find((option) => String(option.id) === String(optionId))?.entity).filter(Boolean).map((row) => spellEntry(row, 'always'))),
      ...state.spells.picks.cantrips.map((id) => spellRows.get(String(id))).filter(Boolean).map((row) => spellEntry(row, null)),
      ...state.spells.picks.prepared.map((id) => spellRows.get(String(id))).filter(Boolean).map((row) => spellEntry(row, 'prepared'))
    ];
    if (profile.isCaster || spells.length) {
      payload.data.is_spellcaster = true;
      payload.data.spellcasting = {
        ability: profile.ability,
        can_prepare: profile.canPrepare,
        known_limit: profile.canPrepare ? null : profile.knownLimit,
        prepared_limit: profile.canPrepare ? profile.preparedLimit : null,
        caster_classes: profile.casterKey ? [profile.casterKey] : [],
        slots_max: { ...profile.slots },
        slots: { ...profile.slots },
        recharge: profile.casterKey === 'warlock' ? 'short_rest' : 'long_rest',
        rules_version: state.version
      };
      payload.data.spells = spells;
    }
    payload.data.feats = state.feats.map((id) => { const row = state.featOptions.rows.find((entry) => String(entry.id) === String(id)); return { shared_feat_id: id, name: row ? (row.name_it || row.name) : '' }; });
    await busy(async () => {
      let created = await createCharacter(payload);
      try {
        const applied = await applyStartingEquipmentOnce(created, equipmentRecord);
        created = { ...created, data: { ...created.data, starting_equipment: applied } };
        if (applied.warnings?.length) createToast(`Equipaggiamento aggiunto. Alcuni contenuti non sono nel catalogo e vanno aggiunti a mano: ${applied.warnings.join('; ')}`);
      } catch (error) {
        console.error('Equipaggiamento iniziale non applicato', error);
        createToast(`Personaggio creato, ma l’equipaggiamento iniziale non è stato applicato completamente: ${error?.message || 'errore'}`, 'error');
        if (error?.record) created = { ...created, data: { ...created.data, starting_equipment: error.record } };
      }
      try { await syncCatalogResources(created); } catch (error) {
        console.error('Sincronizzazione abilità non riuscita', error);
        createToast('Personaggio creato, ma le abilità non sono state sincronizzate: usa «Sincronizza» dalle Abilità.', 'error');
      }
      const characters = [...getState().characters, created];
      setState({ characters });
      setActiveCharacter(created.id);
      createToast('Personaggio creato');
      navigate('home');
    });
  };

  cancelButton.onclick = () => navigate('characters');
  backButton.onclick = () => goTo(state.step - 1);
  nextButton.onclick = () => {
    if (validate(STEPS[state.step].key)) return;
    if (state.step === STEPS.length - 1) { void create(); return; }
    goTo(state.step + 1);
  };
  stepsNav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cb-go]');
    if (button && !button.disabled) goTo(Number(button.dataset.cbGo));
  });

  render();
}
