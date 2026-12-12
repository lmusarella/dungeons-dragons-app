import { createToast, openFormModal } from '../../../shared/ui/components.js';
import { escapeHtml } from '../../../shared/utils/html.js';
import { catalogName } from '../../../shared/domain/catalog.js';
import { searchCatalog } from '../../dndCatalog/services/catalog.repository.js';
import { getCatalog } from '../../dndCatalog/dndCatalog.model.js';
import { createCompanion } from '../shortcuts/familiars/services/familiars.repository.js';

const BEAST_TYPES = ['beast', 'bestia'];
const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const beastCache = new Map();

const firstNumber = (...values) => values.map(Number).find((value) => Number.isFinite(value) && value !== 0) ?? null;

async function loadBeasts(version) {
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
      return [...rows.values()].sort((a, b) => catalogName(a).localeCompare(catalogName(b), 'it'));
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

const choiceMarkup = (value, title, detail) => `<label class="wild-shape-picker__choice"><input type="radio" name="wild_shape_choice" value="${escapeHtml(value)}" required /><span class="wild-shape-picker__icon" aria-hidden="true">♞</span><span class="wild-shape-picker__copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(detail)}</small></span><i aria-hidden="true">✓</i></label>`;

/** Lets the player pick a saved form or any beast of the monster catalog (filtered by rules version). */
export async function pickWildShapeForm({ character, forms, normalizeStatBlock }) {
  const rulesVersion = String(character.data?.rules_version || character.system || '2014').includes('2024') ? '2024' : '2014';
  const state = { version: rulesVersion, query: '', beasts: [], loading: true, error: false };
  const content = document.createElement('div');
  content.className = 'wild-shape-picker wild-shape-picker--catalog';
  content.innerHTML = `
    <p class="wild-shape-picker__intro">Scegli la forma da assumere: una forma già salvata oppure una bestia del catalogo dei mostri. La trasformazione parte con tutti i suoi punti ferita.</p>
    <div class="wild-shape-catalog__toolbar">
      <label class="ui-field"><span class="ui-field__label">Regole</span><select class="ui-control ui-select" data-wild-version><option value="2014" ${rulesVersion === '2014' ? 'selected' : ''}>2014</option><option value="2024" ${rulesVersion === '2024' ? 'selected' : ''}>2024</option></select></label>
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca bestia</span><input class="ui-control ui-control--search" type="search" placeholder="Es. Lupo, Orso…" data-wild-search /></label>
    </div>
    <div class="wild-shape-picker__grid wild-shape-catalog__list" role="radiogroup" aria-label="Forme disponibili" data-wild-list></div>`;
  const list = content.querySelector('[data-wild-list]');
  const render = () => {
    const query = state.query.trim().toLocaleLowerCase('it');
    const saved = forms.filter((form) => !query || String(form.name).toLocaleLowerCase('it').includes(query));
    const beasts = state.beasts.filter((row) => !query || catalogName(row).toLocaleLowerCase('it').includes(query));
    const savedMarkup = saved.length
      ? `<p class="wild-shape-catalog__group">Forme salvate</p>${saved.map((form) => choiceMarkup(`companion:${form.id}`, form.name, `${Math.max(Number(normalizeStatBlock(form.stat_block).hp.max) || 1, 1)} PF`)).join('')}`
      : '';
    let catalogMarkup;
    if (state.loading) catalogMarkup = '<p class="wild-shape-catalog__status">Caricamento bestie…</p>';
    else if (state.error) catalogMarkup = '<p class="wild-shape-catalog__status">Catalogo dei mostri non disponibile.</p>';
    else if (!beasts.length) catalogMarkup = '<p class="wild-shape-catalog__status">Nessuna bestia trovata.</p>';
    else {
      catalogMarkup = `<p class="wild-shape-catalog__group">Bestie ${state.version} · ${beasts.length}</p>${beasts.map((row) => {
        const block = creatureToStatBlock(row);
        const detail = [row.challenge_rating ? `GS ${row.challenge_rating}` : '', row.size || '', `${block.hp.max} PF`, block.armor_class ? `CA ${block.armor_class}` : ''].filter(Boolean).join(' · ');
        return choiceMarkup(`creature:${row.id}`, catalogName(row, 'Bestia'), detail);
      }).join('')}`;
    }
    list.innerHTML = savedMarkup + catalogMarkup;
  };
  const load = async () => {
    state.loading = true;
    state.error = false;
    render();
    try {
      state.beasts = await loadBeasts(state.version);
    } catch (error) {
      console.error('Caricamento bestie non riuscito', error);
      state.error = true;
    }
    state.loading = false;
    render();
  };
  content.querySelector('[data-wild-version]').addEventListener('change', (event) => {
    state.version = event.target.value;
    void load();
  });
  content.querySelector('[data-wild-search]').addEventListener('input', (event) => {
    state.query = event.target.value;
    render();
  });
  render();
  void load();

  const formData = await openFormModal({
    title: 'Scegli forma selvatica',
    submitLabel: 'Trasformati',
    content,
    cardClass: ['modal-card--form', 'modal-card--wild-shape', 'modal-card--scrollable']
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
      kind: 'animal',
      rules_version: row.rules_version || state.version,
      stat_block: creatureToStatBlock(row)
    });
  } catch (error) {
    console.error('Creazione forma dal catalogo non riuscita', error);
    createToast('Impossibile creare la forma dalla bestia scelta', 'error');
    return null;
  }
}
