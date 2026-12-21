import { supabase } from '../database/supabase.js';

export const STATIC_CATALOG_TABLES = [
  'shared_classes', 'shared_subclasses', 'shared_species', 'shared_species_variants',
  'shared_backgrounds', 'shared_features', 'shared_feats', 'shared_fighting_styles',
  'shared_spells', 'shared_items', 'shared_creatures',
  'shared_grants', 'shared_choice_groups', 'shared_choice_options', 'shared_choice_progression',
  'shared_resource_pools', 'shared_resource_providers', 'shared_resource_actions'
];

const DB_NAME = 'dnd-static-catalogs';
const DB_VERSION = 1;
const STORE_NAME = 'catalogs';
const snapshots = new Map();
let databasePromise = null;
let bootPromise = null;

function openDatabase() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: 'table' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}

async function readStoredCatalogs() {
  const database = await openDatabase();
  if (!database) return [];
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function storeCatalog(entry) {
  snapshots.set(entry.table, entry);
  const database = await openDatabase();
  if (!database) return;
  await new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(entry);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function fetchRevisions() {
  const { data, error } = await supabase.from('catalog_revisions').select('table_name,revision,updated_at');
  if (error) {
    if (['42P01', 'PGRST205'].includes(error.code)) return null;
    throw error;
  }
  return new Map((data || []).map((entry) => [entry.table_name, String(entry.revision)]));
}

async function downloadTable(table) {
  const rows = [];
  for (let page = 0; page < 100; page += 1) {
    const { data, error } = await supabase.from(table).select('*').order('id', { ascending: true }).range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    rows.push(...(data || []));
    if ((data || []).length < 1000) break;
  }
  return rows;
}

export function getCatalogSnapshot(table) {
  return snapshots.get(table)?.rows || null;
}

export function hasCatalogSnapshot(table) {
  return snapshots.has(table);
}

export async function upsertCatalogRows(table, rows = []) {
  const current = snapshots.get(table);
  if (!current) return;
  const byId = new Map(current.rows.map((row) => [String(row.id), row]));
  (Array.isArray(rows) ? rows : [rows]).filter(Boolean).forEach((row) => byId.set(String(row.id), row));
  await storeCatalog({ ...current, cachedAt: new Date().toISOString(), rows: [...byId.values()] });
}

export async function removeCatalogRows(table, ids = []) {
  const current = snapshots.get(table);
  if (!current) return;
  const removed = new Set((Array.isArray(ids) ? ids : [ids]).map(String));
  await storeCatalog({ ...current, cachedAt: new Date().toISOString(), rows: current.rows.filter((row) => !removed.has(String(row.id))) });
}

export async function refreshCatalogTable(table, { revision = null } = {}) {
  if (!STATIC_CATALOG_TABLES.includes(table)) return null;
  const rows = await downloadTable(table);
  await storeCatalog({ table, revision: String(revision ?? Date.now()), cachedAt: new Date().toISOString(), rows });
  globalThis.window?.dispatchEvent?.(new CustomEvent('app:catalog-updated', { detail: { table, count: rows.length } }));
  return rows;
}

async function synchronize(revisions) {
  const queue = STATIC_CATALOG_TABLES.filter((table) => {
    const local = snapshots.get(table);
    if (!local) return true;
    return revisions && revisions.has(table) && String(local.revision) !== String(revisions.get(table));
  });
  const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
    while (queue.length) {
      const table = queue.shift();
      try { await refreshCatalogTable(table, { revision: revisions?.get(table) ?? 'unversioned' }); }
      catch (error) {
        // Optional catalogs may not exist on older installations. One missing
        // table must not prevent the rest of the application from starting.
        if (!['42P01', 'PGRST205'].includes(error?.code)) console.warn(`Cache catalogo ${table} non aggiornata`, error);
      }
    }
  });
  await Promise.all(workers);
}

export function bootCatalogEngine() {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    const stored = await readStoredCatalogs().catch(() => []);
    stored.forEach((entry) => snapshots.set(entry.table, entry));
    if (!navigator.onLine) return { source: 'local', tables: snapshots.size };
    const revisions = await fetchRevisions().catch((error) => {
      console.warn('Revisioni catalogo non disponibili', error);
      return null;
    });
    await synchronize(revisions);
    return { source: revisions ? 'versioned' : 'local-fallback', tables: snapshots.size };
  })();
  return bootPromise;
}

export function queryCatalogRows(table, {
  query = '', queryFields = ['name', 'name_it'], equals = {}, contains = {}, includes = {}, overlaps = {},
  orderBy = 'name', ascending = true, from = 0, to = null
} = {}) {
  const snapshot = getCatalogSnapshot(table);
  if (!snapshot) return null;
  const needle = String(query || '').trim().toLocaleLowerCase('it');
  let rows = snapshot.filter((row) => {
    if (needle && !queryFields.some((field) => String(row?.[field] || '').toLocaleLowerCase('it').includes(needle))) return false;
    if (Object.entries(equals).some(([field, value]) => value !== '' && value !== null && value !== undefined && String(row?.[field]) !== String(value))) return false;
    if (Object.entries(contains).some(([field, value]) => value && !String(row?.[field] || '').toLocaleLowerCase('it').includes(String(value).toLocaleLowerCase('it')))) return false;
    if (Object.entries(includes).some(([field, values]) => values?.length && !values.map(String).includes(String(row?.[field])))) return false;
    if (Object.entries(overlaps).some(([field, values]) => values?.length && !(Array.isArray(row?.[field]) && row[field].some((value) => values.map(String).includes(String(value)))))) return false;
    return true;
  });
  rows = [...rows].sort((left, right) => {
    const leftValue = left?.[orderBy];
    const rightValue = right?.[orderBy];
    const comparison = Number.isFinite(Number(leftValue)) && Number.isFinite(Number(rightValue))
      ? Number(leftValue) - Number(rightValue)
      : String(leftValue || '').localeCompare(String(rightValue || ''), 'it');
    return comparison * (ascending ? 1 : -1);
  });
  const total = rows.length;
  const end = to === null ? rows.length : Number(to) + 1;
  return { rows: rows.slice(Math.max(0, Number(from) || 0), end), total };
}
