import { createToast, openFormModal } from '../../../shared/ui/components.js';
import { showShortcutLoader } from '../shortcuts/shared/shortcutUi.js';
import { escapeHtml, sanitizeImageUrl } from '../../../shared/utils/html.js';
import { catalogName } from '../../../shared/domain/catalog.js';
import { searchCatalog } from '../../dndCatalog/services/catalog.repository.js';
import { getCatalog } from '../../dndCatalog/dndCatalog.model.js';
import { createCompanion } from '../shortcuts/familiars/services/familiars.repository.js';

const BEAST_TYPES = ['beast', 'bestia'];
const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const beastCache = new Map();

const firstNumber = (...values) => values.map(Number).find((value) => Number.isFinite(value) && value !== 0) ?? null;

/** "1/4" -> 0.25, "2" -> 2; unknown values sort last. */
export function crValue(value) {
  if (value === null || value === undefined || value === '') return Number.POSITIVE_INFINITY;
  const text = String(value).trim();
  if (text.includes('/')) {
    const [top, bottom] = text.split('/').map(Number);
    return bottom ? top / bottom : Number.POSITIVE_INFINITY;
  }
  const number = Number(text);
  return Number.isFinite(number) ? number : Number.POSITIVE_INFINITY;
}

/** Challenge rating of a catalog row: column first, then the stored stat block. */
export function crOf(row) {
  const original = row?.stat_block && typeof row.stat_block === 'object' ? row.stat_block : {};
  const rules = original['5etools'] || original.five_etools || {};
  const raw = row?.challenge_rating ?? original.cr ?? original.challenge_rating ?? rules.cr;
  return raw && typeof raw === 'object' ? raw.cr ?? null : raw ?? null;
}

export function formatCr(value) {
  const number = crValue(value);
  if (!Number.isFinite(number)) return '—';
  return number === 0.125 ? '1/8' : number === 0.25 ? '1/4' : number === 0.5 ? '1/2' : String(number);
}

/** Highest challenge rating a druid can assume at the given level (null = no limit applies). */
export function maxWildShapeCr(character) {
  const data = character?.data || {};
  const className = String(data.class_name || data.class_archetype || '').toLowerCase();
  if (!/druid/.test(className)) return null;
  const level = Number(data.level) || 1;
  if (level < 2) return 0;
  if (/luna|moon/.test(String(data.archetype || '').toLowerCase())) return Math.max(1, Math.floor(level / 3));
  return level >= 8 ? 1 : level >= 4 ? 0.5 : 0.25;
}

async function loadAllCreatures(version) {
  const key = `all:${version}`;
  if (!beastCache.has(key)) {
    beastCache.set(key, (async () => {
      const catalog = getCatalog('creatures');
      const rows = new Map();
      let collected = 0;
      for (let page = 1; page <= 10; page += 1) {
        const result = await searchCatalog(catalog, { rulesVersion: version, page, pageSize: 100 });
        result.items.forEach((row) => rows.set(row.id, row));
        collected += result.items.length;
        if (!result.items.length || collected >= result.total) break;
      }
      return [...rows.values()];
    })().catch((error) => { beastCache.delete(key); throw error; }));
  }
  return beastCache.get(key);
}

async function loadBeasts(version, source = 'beasts') {
  if (source === 'all') return loadAllCreatures(version);
  if (!beastCache.has(version)) {
    beastCache.set(version, (async () => {
      const catalog = getCatalog('creatures');
      const rows = new Map();
      for (const creatureType of BEAST_TYPES) {
        let collected = 0;
        for (let page = 1; page <= 10; page += 1) {
          const result = await searchCatalog(catalog, { creatureType, rulesVersion: version, page, pageSize: 100 });
          result.items.forEach((row) => rows.set(row.id, row));
          collected += result.items.length;
          if (!result.items.length || collected >= result.total) break;
        }
      }
      if (!rows.size) {
        // The type column may use other labels: read the whole bestiary and keep the beasts.
        let collected = 0;
        for (let page = 1; page <= 10; page += 1) {
          const result = await searchCatalog(catalog, { rulesVersion: version, page, pageSize: 100 });
          result.items.forEach((row) => {
            const type = JSON.stringify([row.creature_type, row.stat_block?.type, row.stat_block?.creature_type]).toLowerCase();
            if (/beast|bestia/.test(type)) rows.set(row.id, row);
          });
          collected += result.items.length;
          if (!result.items.length || collected >= result.total) break;
        }
      }
      return [...rows.values()].sort((a, b) => crValue(crOf(a)) - crValue(crOf(b)) || catalogName(a).localeCompare(catalogName(b), 'it'));
    })().catch((error) => {
      beastCache.delete(version);
      throw error;
    }));
  }
  return beastCache.get(version);
}

function readSpeeds(original, localized, rules) {
  const metric = original.speeds || localized.speeds;
  if (metric && typeof metric === 'object') return { walk: null, fly: null, climb: null, burrow: null, swim: null, ...metric };
  const raw = rules.speed ?? original.speed ?? localized.speed;
  const toMeters = (value) => {
    const feet = Number(typeof value === 'object' ? value?.number : value);
    return Number.isFinite(feet) ? Math.round(feet * 0.3 * 2) / 2 : null;
  };
  if (raw && typeof raw === 'object') {
    return { walk: toMeters(raw.walk), fly: toMeters(raw.fly), climb: toMeters(raw.climb), burrow: toMeters(raw.burrow), swim: toMeters(raw.swim) };
  }
  return { walk: toMeters(raw) };
}

export function creatureToStatBlock(row) {
  const original = row.stat_block && typeof row.stat_block === 'object' ? row.stat_block : {};
  const localized = row.stat_block_it && typeof row.stat_block_it === 'object' ? row.stat_block_it : {};
  const rules = original['5etools'] || original.five_etools || {};
  const abilitySource = original.abilities || localized.abilities || rules;
  const abilities = Object.fromEntries(ABILITY_KEYS.map((key) => [key, Number(abilitySource?.[key]) || 10]));
  const armorClass = firstNumber(row.armor_class, original.armor_class, original.ac, Array.isArray(rules.ac) ? (rules.ac[0]?.ac ?? rules.ac[0]) : rules.ac);
  const hitPoints = firstNumber(row.hit_points, original.hit_points, typeof original.hp === 'object' ? original.hp?.average : original.hp, rules.hp?.average) || 1;
  return {
    image_url: row.image_url || '',
    shared_creature_id: row.id,
    armor_class: armorClass,
    abilities,
    hp: { current: hitPoints, max: hitPoints, temp: 0 },
    speeds: readSpeeds(original, localized, rules),
    attacks: Array.isArray(original.attacks) ? original.attacks : []
  };
}

const ABILITY_LABELS = { str: 'FOR', dex: 'DES', con: 'COS', int: 'INT', wis: 'SAG', cha: 'CAR' };

const SPEED_LABELS = { walk: 'Terra', fly: 'Volo', swim: 'Nuoto', climb: 'Scalata', burrow: 'Scavo' };

function slideMarkup({ value, name, image, cr, size, hp, ac, speed, speeds, abilities, saved, selected }) {
  const src = sanitizeImageUrl(image);
  const speedCards = Object.entries(SPEED_LABELS).filter(([key]) => Number(speeds?.[key]) > 0).map(([key, label]) => `<span class="beast-ac beast-speed"><small>${label}</small><b>${escapeHtml(speeds[key])} m</b></span>`).join('');
  const abilityCards = abilities ? Object.entries(ABILITY_LABELS).map(([key, label]) => `<span><small>${label}</small><b>${escapeHtml(abilities[key])}</b></span>`).join('') : '';
  return `<label class="beast-slide ${selected ? 'is-selected' : ''}" data-beast-slide data-beast-name="${escapeHtml(String(name).toLowerCase())}">
    <input class="beast-slide__radio" type="radio" name="wild_shape_choice" value="${escapeHtml(value)}" ${selected ? 'checked' : ''} required>
    <span class="beast-slide__media">${src ? `<img src="${src}" alt="" draggable="false">` : `<b aria-hidden="true">${escapeHtml(String(name).slice(0, 2))}</b>`}<em class="beast-slide__cr">${saved ? 'Salvata' : `Grado sfida ${escapeHtml(formatCr(cr))}`}</em><i class="beast-slide__check" aria-hidden="true">✓</i></span>
    <span class="beast-slide__body"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(size || 'Bestia')}</small>
      <span class="beast-hp" role="img" aria-label="Punti ferita ${escapeHtml(hp)}"><i></i><b>${escapeHtml(hp)} PF</b></span>
      <span class="beast-slide__facts"><span class="beast-slide__cards"><span class="beast-ac"><small>CA</small><b>${escapeHtml(ac ?? '—')}</b></span>${speedCards}</span><span class="beast-slide__abilities">${abilityCards}</span></span></span>
  </label>`;
}

/** Lets the player pick a saved form or a beast of the monster catalog, by rules version and challenge rating. */
export async function pickWildShapeForm({ character, forms, normalizeStatBlock, source = 'beasts', title = 'Trasformazione', submitLabel = 'Trasformati', kind: companionKind = 'animal' }) {
  const rulesVersion = String(character.data?.rules_version || character.system || '2014').includes('2024') ? '2024' : '2014';
  const cap = source === 'all' ? null : maxWildShapeCr(character);
  const MAX_SLIDES = 60;
  const state = { version: rulesVersion, query: '', cr: '', capOnly: cap !== null, beasts: [], loading: true, error: false, selected: '' };
  const content = document.createElement('div');
  content.className = 'beast-picker';
  content.innerHTML = `
    <div class="beast-picker__toolbar">
      <div class="token-picker__tabs" role="tablist"><button type="button" role="tab" data-wild-version="2014">Bestiario 2014</button><button type="button" role="tab" data-wild-version="2024">Bestiario 2024</button></div>
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca bestia</span><input class="ui-control ui-control--search" type="search" placeholder="Es. Lupo, Orso…" data-wild-search></label>
      ${cap !== null ? `<label class="ui-choice-chip beast-picker__cap"><input type="checkbox" data-wild-cap checked><span>Solo grado sfida consentito (≤ ${escapeHtml(formatCr(cap))})</span></label>` : ''}
    </div>
    <div class="beast-picker__body">
    <nav class="beast-cr-list" data-wild-cr-list aria-label="Grado sfida"></nav>
    <div class="beast-slider">
      <button type="button" class="beast-slider__nav" data-beast-prev aria-label="Precedente">‹</button>
      <div class="beast-slider__track" data-beast-track></div>
      <button type="button" class="beast-slider__nav" data-beast-next aria-label="Successivo">›</button>
      <span class="beast-slider__count" data-beast-count aria-live="polite"></span>
    </div>
    </div>`;
  const track = content.querySelector('[data-beast-track]');
  const counter = content.querySelector('[data-beast-count]');
  const totalHolder = { value: 0 };
  const centerOf = (slide) => slide.offsetLeft + slide.offsetWidth / 2;
  const visibleSlides = () => [...track.querySelectorAll('[data-beast-slide]')].filter((slide) => !slide.hidden);
  const goTo = (slide, behavior = 'smooth') => track.scrollTo({ left: centerOf(slide) - track.clientWidth / 2, behavior });
  const updateFocus = () => {
    const center = track.scrollLeft + track.clientWidth / 2;
    const slides = visibleSlides();
    const nearest = slides.reduce((best, slide) => (!best || Math.abs(centerOf(slide) - center) < Math.abs(centerOf(best) - center) ? slide : best), null);
    track.querySelectorAll('[data-beast-slide]').forEach((slide) => slide.classList.toggle('is-focused', slide === nearest));
    counter.textContent = nearest ? `${slides.indexOf(nearest) + 1} / ${slides.length}${totalHolder.value > slides.length ? ` (di ${totalHolder.value}: affina con GS o ricerca)` : ''}` : '0';
  };

  const render = () => {
    const query = state.query.trim().toLowerCase();
    const matchesQuery = (name) => !query || String(name).toLowerCase().includes(query);
    const saved = forms.filter((form) => matchesQuery(form.name)).map((form) => {
      const block = normalizeStatBlock(form.stat_block);
      return { value: `companion:${form.id}`, name: form.name, image: block.image_url, cr: null, size: '', hp: Math.max(Number(block.hp.max) || 1, 1), ac: block.armor_class, speed: block.speeds?.walk, speeds: block.speeds, abilities: block.abilities, saved: true };
    });
    const beasts = state.beasts
      .filter((row) => matchesQuery(catalogName(row))
        && (!state.capOnly || cap === null || !Number.isFinite(crValue(crOf(row))) || crValue(crOf(row)) <= cap)
        && (!state.cr || formatCr(crOf(row)) === state.cr))
      .map((row) => {
        const block = creatureToStatBlock(row);
        return { value: `creature:${row.id}`, name: catalogName(row, 'Bestia'), image: row.image_url, cr: crOf(row), size: row.size || '', hp: block.hp.max, ac: block.armor_class, speed: block.speeds?.walk, speeds: block.speeds, abilities: block.abilities, saved: false };
      });
    const total = { value: saved.length + beasts.length }.value;
    totalHolder.value = total;
    const entries = [...saved, ...beasts.slice(0, MAX_SLIDES)].map((entry) => ({ ...entry, selected: entry.value === state.selected }));
    // Vertical list of challenge ratings with how many beasts each one holds (after search and cap).
    const crBase = state.beasts.filter((row) => matchesQuery(catalogName(row)) && (!state.capOnly || cap === null || !Number.isFinite(crValue(crOf(row))) || crValue(crOf(row)) <= cap));
    const crCounts = new Map();
    crBase.forEach((row) => crCounts.set(formatCr(crOf(row)), (crCounts.get(formatCr(crOf(row))) || 0) + 1));
    const crKeys = [...crCounts.keys()].sort((x, y) => crValue(x === '—' ? null : x) - crValue(y === '—' ? null : y));
    content.querySelector('[data-wild-cr-list]').innerHTML = [['', 'Tutti', crBase.length], ...crKeys.map((key) => [key, key === '—' ? '?' : key, crCounts.get(key)])]
      .map(([value, label, count]) => `<button type="button" class="beast-cr ${state.cr === value ? 'is-selected' : ''}" data-wild-cr="${escapeHtml(value)}" aria-pressed="${state.cr === value}"><span><small>Grado sfida</small><strong>${escapeHtml(label)}</strong></span><em>${count}</em></button>`).join('');
    if (state.loading && !entries.length) track.innerHTML = '';
    else if (state.error && !entries.length) track.innerHTML = '<p class="beast-slider__status">Catalogo dei mostri non disponibile.</p>';
    else if (!entries.length) track.innerHTML = '<p class="beast-slider__status">Nessuna bestia disponibile con questi filtri.</p>';
    else track.innerHTML = entries.map(slideMarkup).join('');
    counter.textContent = entries.length ? `1 / ${entries.length}${total > entries.length ? ` (di ${total}: affina con GS o ricerca)` : ''}` : '0';
    window.requestAnimationFrame(() => {
      const slides = visibleSlides();
      const first = slides.find((slide) => slide.classList.contains('is-selected')) || slides[0];
      if (first) { goTo(first, 'auto'); window.setTimeout(updateFocus, 30); }
    });
  };
  const load = async () => {
    state.loading = true;
    state.error = false;
    render();
    const hideLoader = showShortcutLoader(content, 'Caricamento delle bestie');
    try {
      state.beasts = await loadBeasts(state.version, source);
    } catch (error) {
      console.error('Caricamento bestie non riuscito', error);
      state.error = true;
    }
    state.loading = false;
    render();
    hideLoader();
  };

  let scrollTimer = null;
  track.addEventListener('scroll', () => { window.clearTimeout(scrollTimer); scrollTimer = window.setTimeout(updateFocus, 90); }, { passive: true });
  // A side card is first brought to the centre; the centred one is the one that gets picked.
  track.addEventListener('click', (event) => {
    const slide = event.target.closest('[data-beast-slide]');
    if (!slide) return;
    if (!slide.classList.contains('is-focused')) { event.preventDefault(); goTo(slide); return; }
    state.selected = slide.querySelector('input').value;
    track.querySelectorAll('[data-beast-slide]').forEach((entry) => entry.classList.toggle('is-selected', entry === slide));
  });
  const step = (direction) => { const slides = visibleSlides(); const index = slides.findIndex((slide) => slide.classList.contains('is-focused')); if (slides[index + direction]) goTo(slides[index + direction]); };
  content.querySelector('[data-beast-prev]').addEventListener('click', () => step(-1));
  content.querySelector('[data-beast-next]').addEventListener('click', () => step(1));
  const syncVersionTabs = () => content.querySelectorAll('[data-wild-version]').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.wildVersion === state.version));
  content.querySelectorAll('[data-wild-version]').forEach((tab) => tab.addEventListener('click', () => { if (state.version === tab.dataset.wildVersion) return; state.version = tab.dataset.wildVersion; state.cr = ''; syncVersionTabs(); void load(); }));
  syncVersionTabs();
  content.querySelector('[data-wild-cr-list]').addEventListener('click', (event) => {
    const button = event.target.closest('[data-wild-cr]');
    if (!button) return;
    state.cr = button.dataset.wildCr;
    render();
  });
  content.querySelector('[data-wild-search]').addEventListener('input', (event) => { state.query = event.target.value; render(); });
  content.querySelector('[data-wild-cap]')?.addEventListener('change', (event) => { state.capOnly = event.target.checked; render(); });
  render();
  window.setTimeout(() => { void load(); }, 0);

  const formData = await openFormModal({
    title,
    submitLabel,
    content,
    cardClass: ['modal-card--form', 'modal-card--wild-shape', 'modal-card--shortcut-size'],
    showCloseButton: true
  });
  const [kind, id] = String(formData?.get('wild_shape_choice') || '').split(':');
  if (kind === 'companion') return forms.find((form) => String(form.id) === id) || null;
  if (kind !== 'creature') return null;
  const row = state.beasts.find((entry) => String(entry.id) === id);
  if (!row) return null;
  const existing = forms.find((form) => String(form.stat_block?.shared_creature_id) === String(row.id));
  if (existing) return existing;
  try {
    return await createCompanion({
      user_id: character.user_id,
      character_id: character.id,
      name: catalogName(row, 'Bestia'),
      kind: companionKind,
      rules_version: row.rules_version || state.version,
      stat_block: creatureToStatBlock(row)
    });
  } catch (error) {
    console.error('Creazione forma dal catalogo non riuscita', error);
    createToast('Impossibile creare la forma dalla bestia scelta', 'error');
    return null;
  }
}
