import '../../../styles/features/compendium.css';
import { COMPENDIUM_PAGE_SIZE, COMPENDIUM_TABS, COMPENDIUM_VERSIONS, SPELL_LEVEL_OPTIONS } from './compendium.constants.js';
import { buildCompendiumShell, buildHead, buildPagination, buildPlaceholderRow, buildRows, buildToolbar } from './compendium.view.js';
import { deleteSharedItem, searchSharedItems, updateSharedItem } from '../library/services/itemLibrary.service.js';
import { SPELL_CASTER_CLASSES } from '../library/library.constants.js';
import { removeSharedSpellAndAssignments, searchSharedSpells, updateSharedSpell } from '../home/services/spellbook.repository.js';
import { searchCatalog } from '../dndCatalog/services/catalog.repository.js';
import { getCatalog } from '../dndCatalog/dndCatalog.model.js';
import { openEquipmentItemDetail } from '../home/shortcuts/inventory/itemDetail.controller.js';
import { openItemModal } from '../home/shortcuts/inventory/modals.js';
import { openSpellQuickDetailModal } from '../home/shortcuts/spells/quickDetail/quickDetail.controller.js';
import { openSpellDrawer } from '../home/shortcuts/spells/drawer/drawer.controller.js';
import { buildLibrarySpellPayload, syncDeletedLibrarySpell, syncUpdatedLibrarySpell } from '../library/librarySpells.controller.js';
import { createToast, openConfirmModal } from '../../shared/ui/components.js';
import { itemCategories } from '../home/shortcuts/inventory/inventory.constants.js';
import { formatWeight, getCategoryLabel, getInventoryItemValueDisplay } from '../home/shortcuts/inventory/utils.js';
import { normalizeSpellSchool, spellSchoolsEqual } from '../home/shortcuts/spells/spells.model.js';
import { spellSchoolLabels } from '../../shared/constants/spells.js';
import { catalogName, catalogSourceLabel } from '../../shared/domain/catalog.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { ABILITY_LABELS_IT } from '../../shared/constants/character.js';
import { describeOption, extractClassSaves, resolveSpeciesAsi, speedInMeters } from '../characterBuilder/characterBuilder.model.js';

const VERSION_OPTIONS = COMPENDIUM_VERSIONS.map(({ value, label }) => ({ value, label }));
const SPELL_VERSION_OPTIONS = VERSION_OPTIONS.filter((option) => option.value);
const SPELL_CLASS_OPTIONS = SPELL_CASTER_CLASSES.map(([value, label]) => ({ value, label }));
const SPELL_SCHOOL_OPTIONS = [{ value: '', label: 'Tutte' }, ...spellSchoolLabels.map((school) => ({ value: school, label: school }))];
const ITEM_CATEGORY_OPTIONS = itemCategories.map(({ value, label }) => ({ value, label }));
const TRAIT_OPTIONS = [{ value: 'concentration', label: 'Concentrazione' }, { value: 'ritual', label: 'Rituale' }];
const spellCache = new Map();

const dash = (value) => (value === null || value === undefined || value === '' ? '—' : escapeHtml(value));
const listText = (value) => dash(Array.isArray(value) ? value.join(', ') : value);

async function loadAllPages(search, pageSize) {
  const first = await search({ page: 1, pageSize });
  const rows = [...(first.items || [])];
  const total = Number(first.total) || rows.length;
  for (let page = 2; rows.length < total; page += 1) {
    const next = await search({ page, pageSize });
    if (!next.items?.length) break;
    rows.push(...next.items);
  }
  return rows;
}

function loadSpells(version) {
  if (!spellCache.has(version)) {
    spellCache.set(version, loadAllPages((options) => searchSharedSpells({ ...options, rulesVersion: version }), 50).catch((error) => {
      spellCache.delete(version);
      throw error;
    }));
  }
  return spellCache.get(version);
}

const nameCell = (row, image) => {
  const src = sanitizeImageUrl(image);
  return `<span class="compendium-name">${src ? `<img src="${src}" alt="" loading="lazy" />` : ''}<strong>${escapeHtml(catalogName(row, 'Senza nome'))}</strong></span>`;
};

const paginate = (rows, page) => ({ rows: rows.slice((page - 1) * COMPENDIUM_PAGE_SIZE, page * COMPENDIUM_PAGE_SIZE), total: rows.length });
const mergedRules = (row, key) => {
  const merged = { ...(row?.resolved_data || {}), ...(row?.data || {}), ...(row?.[key] || {}) };
  return merged['5etools'] && typeof merged['5etools'] === 'object' ? { ...merged, ...merged['5etools'] } : merged;
};
const SAVE_KEY_BY_NAME = { str: 'str', strength: 'str', forza: 'str', dex: 'dex', dexterity: 'dex', destrezza: 'dex', con: 'con', constitution: 'con', costituzione: 'con', int: 'int', intelligence: 'int', intelligenza: 'int', wis: 'wis', wisdom: 'wis', saggezza: 'wis', cha: 'cha', charisma: 'cha', carisma: 'cha' };
const classSaves = (row) => {
  const data = mergedRules(row, 'class_data');
  let keys = extractClassSaves({ ...row, class_data: data });
  if (!keys.length) {
    const raw = row.saving_throws ?? row.saving_throw_proficiencies ?? data.saving_throws ?? data.savingThrows ?? data.saving_throw_proficiencies ?? data.proficiency;
    const values = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[,;]/) : raw && typeof raw === 'object' ? Object.entries(raw).filter(([, enabled]) => enabled === true).map(([key]) => key) : [];
    keys = values.map((value) => SAVE_KEY_BY_NAME[String(value).trim().toLocaleLowerCase('it')]).filter(Boolean);
  }
  return [...new Set(keys)].map((key) => ABILITY_LABELS_IT[key] || key);
};
const speciesSpeed = (row) => {
  const data = mergedRules(row, 'species_data');
  const nested = numericDistance(data.speed?.walk ?? data.speed);
  const speed = speedInMeters({ ...row, speed_m: row.speed_m ?? data.speed_m, speed: row.speed ?? nested });
  return Number.isFinite(speed) ? `${String(speed).replace('.', ',')} m` : '—';
};
const numericDistance = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') { const match = value.match(/\d+(?:[.,]\d+)?/); return match ? Number(match[0].replace(',', '.')) : null; }
  if (value && typeof value === 'object') return numericDistance(value.number ?? value.value ?? value.distance ?? value.amount);
  return null;
};
const speciesDarkvision = (row) => {
  if (Number.isFinite(Number(row.darkvision_range_m))) return `${Number(row.darkvision_range_m)} m`;
  const data = mergedRules(row, 'species_data');
  let feet = numericDistance(data.darkvision ?? row.darkvision);
  if (!feet) {
    const text = JSON.stringify(data.senses ?? row.senses ?? '');
    const match = text.match(/darkvision[^0-9]*(\d+(?:[.,]\d+)?)/i);
    feet = match ? Number(match[1].replace(',', '.')) : null;
  }
  return feet ? `${Math.round(feet * .3 * 10) / 10} m` : '—';
};
const speciesAbilityIncrease = (row) => {
  if (String(row.rules_version) !== '2014') return '—';
  const species = { ...row, species_data: mergedRules(row, 'species_data') };
  const resolution = resolveSpeciesAsi({ species, rulesVersion: row.rules_version });
  if (resolution.options?.length) return [...new Set(resolution.options.map(describeOption))].join(' oppure ');
  const raw = row.ability_increases ?? species.species_data.ability_increases;
  if (raw && typeof raw === 'object') return Object.entries(raw).map(([key, value]) => `${ABILITY_LABELS_IT[key] || key} +${Number(value) || value}`).join(' · ') || '—';
  return '—';
};
const itemValue = (row) => {
  const value = getInventoryItemValueDisplay({ ...row, qty: 1 });
  if (!value.copper) return '—';
  return `<span class="compendium-coin-value"><span class="coin-avatar coin-avatar--${escapeHtml(value.key)}" aria-hidden="true"><img src="${import.meta.env.BASE_URL}icons/${escapeHtml(value.icon)}" alt="" loading="lazy"></span><strong>${escapeHtml(value.amount)}</strong><small>${escapeHtml(value.unitLabel)}</small></span>`;
};

const TAB_CONFIG = {
  items: {
    initial: () => ({ query: '', categories: new Set(), page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca un oggetto…' },
      { type: 'chips', key: 'categories', label: 'Categoria', options: ITEM_CATEGORY_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => `<span class="compendium-name">${sanitizeImageUrl(row.image_url) ? `<img src="${sanitizeImageUrl(row.image_url)}" alt="" loading="lazy" />` : '<i aria-hidden="true">◇</i>'}<strong>${escapeHtml(row.name)}</strong></span>` },
      { label: 'Categoria', render: (row) => escapeHtml(getCategoryLabel(row.category)) },
      { label: 'Valore', className: 'ui-table__number', render: itemValue },
      { label: 'Peso', className: 'ui-table__number', render: (row) => (Number(row.weight) ? escapeHtml(formatWeight(row.weight, 'kg')) : '—') },
      { label: 'Proprietà', render: (row) => [row.is_magic ? '<span class="compendium-tag compendium-tag--magic">Magico</span>' : '', row.equipable ? '<span class="compendium-tag">Equipaggiabile</span>' : ''].join('') || '—' }
    ],
    fetch: async (state) => {
      const result = await searchSharedItems({ query: state.query, categories: [...state.categories], page: state.page, pageSize: COMPENDIUM_PAGE_SIZE });
      return { rows: result.items, total: result.total };
    },
    open: (row) => openEquipmentItemDetail(row, { weightUnit: 'kg', catalogMode: true })
  },
  spells: {
    initial: () => ({ query: '', version: '2014', school: '', level: new Set(), classes: new Set(), traits: new Set(), page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca un incantesimo…' },
      { type: 'select', key: 'version', label: 'Regole', options: SPELL_VERSION_OPTIONS },
      { type: 'select', key: 'school', label: 'Scuola', options: SPELL_SCHOOL_OPTIONS },
      { type: 'chips', key: 'level', label: 'Livello', options: SPELL_LEVEL_OPTIONS },
      { type: 'chips', key: 'classes', label: 'Classe', options: SPELL_CLASS_OPTIONS },
      { type: 'chips', key: 'traits', label: 'Tratti', options: TRAIT_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => `<strong>${escapeHtml(row.name)}</strong>` },
      { label: 'Liv.', className: 'ui-table__number', render: (row) => (Number(row.level) === 0 ? 'T' : escapeHtml(row.level)) },
      { label: 'Scuola', render: (row) => dash(normalizeSpellSchool(row.school)) },
      { label: 'Lancio', render: (row) => dash(row.cast_time) },
      { label: 'Gittata', render: (row) => dash(row.range) },
      { label: 'Durata', render: (row) => dash(row.duration) },
      { label: 'Classi', render: (row) => listText((row.caster_classes || []).map((entry) => String(entry).replace(/^./, (letter) => letter.toUpperCase()))) },
      { label: 'Tratti', render: (row) => [row.concentration ? '<span class="compendium-tag">C</span>' : '', row.ritual ? '<span class="compendium-tag">R</span>' : ''].join('') || '—' }
    ],
    fetch: async (state) => {
      const query = state.query.trim().toLocaleLowerCase('it');
      const rows = (await loadSpells(state.version))
        .filter((spell) => !query || String(spell.name || '').toLocaleLowerCase('it').includes(query))
        .filter((spell) => !state.school || spellSchoolsEqual(spell.school, state.school))
        .filter((spell) => !state.level.size || state.level.has(String(Number(spell.level) || 0)))
        .filter((spell) => !state.classes.size || (Array.isArray(spell.caster_classes) && spell.caster_classes.some((entry) => state.classes.has(String(entry).toLowerCase()))))
        .filter((spell) => !state.traits.has('concentration') || spell.concentration)
        .filter((spell) => !state.traits.has('ritual') || spell.ritual)
        .sort((a, b) => (Number(a.level) - Number(b.level)) || String(a.name).localeCompare(String(b.name), 'it'));
      return paginate(rows, state.page);
    },
    open: (row) => openSpellQuickDetailModal(null, { ...row, kind: Number(row.level) === 0 ? 'cantrip' : 'spell', is_ritual: Boolean(row.ritual) }, null, {})
  },
  classes: {
    initial: () => ({ query: '', version: '', page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca una classe…' },
      { type: 'select', key: 'version', label: 'Regole', options: VERSION_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => nameCell(row, row.image_url) },
      { label: 'Dado vita', render: (row) => dash(row.hit_die && (String(row.hit_die).toLowerCase().startsWith('d') ? String(row.hit_die).toUpperCase() : `D${row.hit_die}`)) },
      { label: 'Caratteristiche principali', render: (row) => listText(row.primary_abilities) },
      { label: 'Tiri salvezza', render: (row) => listText(classSaves(row)) },
      { label: 'Fonte', render: (row) => dash(catalogSourceLabel(row.source)) },
      { label: 'Regole', className: 'ui-table__number', render: (row) => dash(row.rules_version) }
    ],
    fetch: async (state) => {
      const result = await searchCatalog(getCatalog('classes'), { query: state.query, rulesVersion: state.version, page: state.page, pageSize: COMPENDIUM_PAGE_SIZE });
      return { rows: result.items, total: result.total };
    },
    open: async (row) => (await import('../dndCatalog/dndCatalog.controller.js')).openCatalogRecord('classes', row)
  },
  species: {
    initial: () => ({ query: '', version: '', page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca una razza…' },
      { type: 'select', key: 'version', label: 'Regole', options: VERSION_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => nameCell(row, row.image_url) },
      { label: 'Taglia', render: (row) => dash(row.size) },
      { label: 'Velocità', className: 'ui-table__number', render: (row) => escapeHtml(speciesSpeed(row)) },
      { label: 'Scurovisione', className: 'ui-table__number', render: (row) => escapeHtml(speciesDarkvision(row)) },
      { label: 'Incrementi', render: (row) => escapeHtml(speciesAbilityIncrease(row)) },
      { label: 'Fonte', render: (row) => dash(catalogSourceLabel(row.source)) },
      { label: 'Regole', className: 'ui-table__number', render: (row) => dash(row.rules_version) }
    ],
    fetch: async (state) => {
      const result = await searchCatalog(getCatalog('species'), { query: state.query, rulesVersion: state.version, page: state.page, pageSize: COMPENDIUM_PAGE_SIZE });
      return { rows: result.items, total: result.total };
    },
    open: async (row) => (await import('../dndCatalog/dndCatalog.controller.js')).openCatalogRecord('species', row)
  },
  backgrounds: {
    initial: () => ({ query: '', version: '', page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca un background…' },
      { type: 'select', key: 'version', label: 'Regole', options: VERSION_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => nameCell(row, row.image_url) },
      { label: 'Competenze', render: (row) => listText(row.skill_proficiencies || row.proficiencies) },
      { label: 'Talento di origine', render: (row) => dash(row.origin_feat?.name_it || row.origin_feat?.name || row.origin_feat) },
      { label: 'Fonte', render: (row) => dash(catalogSourceLabel(row.source)) },
      { label: 'Regole', className: 'ui-table__number', render: (row) => dash(row.rules_version) }
    ],
    fetch: async (state) => { const result = await searchCatalog(getCatalog('backgrounds'), { query: state.query, rulesVersion: state.version, page: state.page, pageSize: COMPENDIUM_PAGE_SIZE }); return { rows: result.items, total: result.total }; },
    open: async (row) => (await import('../dndCatalog/dndCatalog.controller.js')).openCatalogRecord('backgrounds', row)
  },
  feats: {
    initial: () => ({ query: '', version: '', page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca un talento…' },
      { type: 'select', key: 'version', label: 'Regole', options: VERSION_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => nameCell(row, row.image_url) },
      { label: 'Categoria', render: (row) => dash(row.category || row.feat_type) },
      { label: 'Prerequisiti', render: (row) => listText(row.prerequisites) },
      { label: 'Fonte', render: (row) => dash(catalogSourceLabel(row.source)) },
      { label: 'Regole', className: 'ui-table__number', render: (row) => dash(row.rules_version) }
    ],
    fetch: async (state) => { const result = await searchCatalog(getCatalog('feats'), { query: state.query, rulesVersion: state.version, page: state.page, pageSize: COMPENDIUM_PAGE_SIZE }); return { rows: result.items, total: result.total }; },
    open: async (row) => (await import('../dndCatalog/dndCatalog.controller.js')).openCatalogRecord('feats', row)
  },
  'fighting-styles': {
    initial: () => ({ query: '', version: '', page: 1 }),
    filters: [
      { type: 'search', label: 'Cerca', placeholder: 'Cerca uno stile…' },
      { type: 'select', key: 'version', label: 'Regole', options: VERSION_OPTIONS }
    ],
    columns: [
      { label: 'Nome', render: (row) => nameCell(row, row.image_url) },
      { label: 'Descrizione', render: (row) => dash(row.description_it || row.description) },
      { label: 'Fonte', render: (row) => dash(catalogSourceLabel(row.source)) },
      { label: 'Regole', className: 'ui-table__number', render: (row) => dash(row.rules_version) }
    ],
    fetch: async (state) => { const result = await searchCatalog(getCatalog('fighting-styles'), { query: state.query, rulesVersion: state.version, page: state.page, pageSize: COMPENDIUM_PAGE_SIZE }); return { rows: result.items, total: result.total }; },
    open: async (row) => (await import('../dndCatalog/dndCatalog.controller.js')).openCatalogRecord('fighting-styles', row)
  }
};

export function renderCompendium(host, { initialTab = COMPENDIUM_TABS[0].key, canManageCatalog = false } = {}) {
  host.innerHTML = buildCompendiumShell(COMPENDIUM_TABS);
  const toolbar = host.querySelector('[data-compendium-toolbar]');
  const status = host.querySelector('[data-compendium-status]');
  const head = host.querySelector('[data-compendium-head]');
  const body = host.querySelector('[data-compendium-body]');
  const pagination = host.querySelector('[data-compendium-pagination]');
  const scroller = host.querySelector('[data-compendium-scroll]');
  const states = Object.fromEntries(Object.entries(TAB_CONFIG).map(([key, config]) => [key, config.initial()]));
  const listCache = new Map();
  const signatureOf = (state) => JSON.stringify(state, (_key, value) => (value instanceof Set ? [...value].sort() : value));
  let activeKey = null;
  let rows = [];
  let sequence = 0;
  let searchTimer = null;

  const load = async () => {
    const config = TAB_CONFIG[activeKey];
    const state = states[activeKey];
    const run = ++sequence;
    const signature = signatureOf(state);
    const cached = listCache.get(activeKey);
    // Switching tabs with unchanged filters reuses the list already retrieved.
    const reusable = cached?.signature === signature ? cached.result : null;
    if (!reusable) {
      body.innerHTML = buildPlaceholderRow(config.columns.length, '<span class="compendium-loader" role="status"><i aria-hidden="true"></i>Caricamento…</span>');
      pagination.innerHTML = '';
    }
    try {
      const result = reusable || await config.fetch(state);
      if (run !== sequence) return;
      listCache.set(activeKey, { signature, result });
      const pages = Math.max(1, Math.ceil(result.total / COMPENDIUM_PAGE_SIZE));
      if (state.page > pages) {
        state.page = pages;
        listCache.delete(activeKey);
        await load();
        return;
      }
      rows = result.rows;
      status.textContent = `${result.total} ${result.total === 1 ? 'risultato' : 'risultati'}`;
      body.innerHTML = rows.length
        ? buildRows(config.columns, rows)
        : buildPlaceholderRow(config.columns.length, '<span class="compendium-empty">Nessun risultato. Modifica ricerca o filtri.</span>');
      const from = (state.page - 1) * COMPENDIUM_PAGE_SIZE + 1;
      pagination.innerHTML = buildPagination({ page: state.page, pages, from, to: from + rows.length - 1, total: result.total });
      scroller.scrollTop = 0;
    } catch (error) {
      if (run !== sequence) return;
      console.error('Caricamento compendio non riuscito', error);
      status.textContent = '';
      listCache.delete(activeKey);
      body.innerHTML = buildPlaceholderRow(config.columns.length, '<span class="compendium-empty compendium-empty--error">Contenuti non disponibili. <button type="button" class="cb__ghost" data-compendium-retry>Riprova</button></span>');
    }
  };

  const refreshTab = async (key) => {
    listCache.delete(key);
    if (key === 'spells') spellCache.clear();
    if (activeKey === key) await load();
  };

  const editItem = async (item) => openItemModal(null, item, [], async (payload) => {
    await updateSharedItem(item.id, payload);
    createToast('Oggetto aggiornato', 'success');
    await refreshTab('items');
  }, { catalogMode: true });

  const deleteItem = async (item) => {
    if (!await openConfirmModal({ title: 'Elimina oggetto', message: `Eliminare “${item.name}” dal compendio? Gli oggetti già copiati nei personaggi resteranno disponibili.`, confirmLabel: 'Elimina' })) return;
    await deleteSharedItem(item.id);
    createToast('Oggetto eliminato dal compendio', 'success');
    await refreshTab('items');
  };

  const editSpell = async (spell) => openSpellDrawer(null, async (updated) => {
    const row = await updateSharedSpell(spell.id, buildLibrarySpellPayload({ ...spell, ...updated }));
    await syncUpdatedLibrarySpell(spell.id, row);
    createToast('Incantesimo aggiornato', 'success');
    await refreshTab('spells');
  }, { ...spell, kind: Number(spell.level) === 0 ? 'cantrip' : 'spell', is_ritual: Boolean(spell.ritual) }, { catalogMode: true });

  const deleteSpell = async (spell) => {
    if (!await openConfirmModal({ title: 'Elimina incantesimo', message: `Eliminare “${spell.name}” dal compendio e dalle schede collegate?`, confirmLabel: 'Elimina' })) return;
    await removeSharedSpellAndAssignments(spell.id);
    await syncDeletedLibrarySpell(spell.id);
    createToast('Incantesimo eliminato', 'success');
    await refreshTab('spells');
  };

  const openRow = (row) => {
    if (activeKey === 'items') return openEquipmentItemDetail(row, {
      weightUnit: 'kg', catalogMode: true,
      onEdit: canManageCatalog ? () => editItem(row) : null,
      onRemove: canManageCatalog ? () => deleteItem(row) : null,
      removeLabel: 'Elimina'
    });
    if (activeKey === 'spells') return openSpellQuickDetailModal(null, { ...row, kind: Number(row.level) === 0 ? 'cantrip' : 'spell', is_ritual: Boolean(row.ritual) }, null,
      canManageCatalog ? { onEdit: () => editSpell(row), onDelete: () => deleteSpell(row) } : {});
    return TAB_CONFIG[activeKey].open(row);
  };

  const activate = (key) => {
    activeKey = key;
    const config = TAB_CONFIG[key];
    host.querySelectorAll('[data-compendium-tab]').forEach((tab) => {
      const selected = tab.dataset.compendiumTab === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    toolbar.innerHTML = buildToolbar(config.filters, states[key]);
    head.innerHTML = buildHead(config.columns);
    status.textContent = '';
    void load();
  };

  host.querySelector('.compendium__tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-compendium-tab]');
    if (tab && tab.dataset.compendiumTab !== activeKey) activate(tab.dataset.compendiumTab);
  });
  toolbar.addEventListener('input', (event) => {
    if (!event.target.matches('[data-compendium-search]')) return;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      states[activeKey].query = event.target.value;
      states[activeKey].page = 1;
      void load();
    }, 250);
  });
  toolbar.addEventListener('change', (event) => {
    const select = event.target.closest('[data-compendium-select]');
    if (!select) return;
    states[activeKey][select.dataset.compendiumSelect] = select.value;
    states[activeKey].page = 1;
    void load();
  });
  toolbar.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-compendium-chip]');
    if (!chip) return;
    const selection = states[activeKey][chip.dataset.compendiumChip];
    if (selection.has(chip.dataset.value)) selection.delete(chip.dataset.value);
    else selection.add(chip.dataset.value);
    chip.setAttribute('aria-pressed', String(selection.has(chip.dataset.value)));
    states[activeKey].page = 1;
    void load();
  });
  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('[data-compendium-page]');
    if (!button || button.disabled) return;
    states[activeKey].page += button.dataset.compendiumPage === 'next' ? 1 : -1;
    void load();
  });
  body.addEventListener('click', (event) => {
    if (event.target.closest('[data-compendium-retry]')) {
      void load();
      return;
    }
    const row = event.target.closest('[data-compendium-row]');
    if (row) void openRow(rows[Number(row.dataset.compendiumRow)]);
  });
  body.addEventListener('keydown', (event) => {
    if (!['Enter', ' '].includes(event.key)) return;
    const row = event.target.closest('[data-compendium-row]');
    if (!row) return;
    event.preventDefault();
    void openRow(rows[Number(row.dataset.compendiumRow)]);
  });

  activate(initialTab);
  return () => window.clearTimeout(searchTimer);
}
