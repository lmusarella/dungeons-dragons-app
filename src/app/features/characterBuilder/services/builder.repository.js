import { BASE_COLUMNS, LIST_COLUMNS, MISSING_COLUMN, SOURCE_TABLES } from '../characterBuilder.constants.js';
import { supabase } from '../../../core/database/supabase.js';
import { catalogName } from '../../../shared/domain/catalog.js';
import { queryCatalogRows } from '../../../core/catalogCache/catalogBootEngine.js';

function missingColumnName(error) {
  const text = String(error?.message || '');
  return text.match(/column (?:[\w]+\.)*([a-z_]+) does not exist/i)?.[1] || text.match(/Could not find the '([a-z_]+)' column/i)?.[1] || null;
}

/**
 * Elenco leggero di una tabella. Se una colonna opzionale non esiste nel database, viene tolta dalla select
 * e la richiesta ripetuta: così le altre (source, size, ...) restano disponibili per card e filtri.
 */
async function listTable(table, version, client = supabase) {
  if (client === supabase) {
    const local = queryCatalogRows(table, { equals: { rules_version: version }, orderBy: 'name' });
    if (local) return local.rows.sort((x, y) => catalogName(x).localeCompare(catalogName(y), 'it'));
  }
  let columns = (LIST_COLUMNS[table] || BASE_COLUMNS).split(',');
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const result = await client.from(table).select(columns.join(',')).eq('rules_version', version).order('name', { ascending: true });
    if (!result.error) return (result.data || []).sort((x, y) => catalogName(x).localeCompare(catalogName(y), 'it'));
    const missing = MISSING_COLUMN.includes(result.error.code) ? missingColumnName(result.error) : null;
    if (!missing || !columns.includes(missing) || ['id', 'name', 'rules_version'].includes(missing)) throw result.error;
    console.warn(`Colonna ${table}.${missing} assente: omessa dall'elenco`);
    columns = columns.filter((column) => column !== missing);
  }
  return [];
}

/** Conta, per manuale, le righe di una tabella (paginato): serve a mostrare numeri reali nel filtro dei manuali. */
async function countBySource(table, version, client = supabase) {
  const counts = new Map();
  if (client === supabase) {
    const local = queryCatalogRows(table, { equals: { rules_version: version } });
    if (local) {
      local.rows.forEach((row) => { if (row.source) counts.set(String(row.source), (counts.get(String(row.source)) || 0) + 1); });
      return counts;
    }
  }
  for (let page = 0; page < 20; page += 1) {
    const { data, error } = await client.from(table).select('source').eq('rules_version', version).order('id', { ascending: true }).range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    (data || []).forEach((row) => { if (row.source) counts.set(String(row.source), (counts.get(String(row.source)) || 0) + 1); });
    if ((data || []).length < 1000) break;
  }
  return counts;
}


async function loadSourceStats(version, client = supabase) {
  const results = await Promise.allSettled(SOURCE_TABLES.map(([, table]) => countBySource(table, version, client)));
  const stats = new Map();
  results.forEach((result, index) => {
    if (result.status === 'rejected') { console.error(`Conteggio manuali non disponibile per ${SOURCE_TABLES[index][1]}`, result.reason); return; }
    result.value.forEach((count, code) => {
      const entry = stats.get(code) || { code, count: 0, breakdown: {} };
      entry.count += count;
      entry.breakdown[SOURCE_TABLES[index][0]] = count;
      stats.set(code, entry);
    });
  });
  return [...stats.values()].sort((a, b) => a.code.localeCompare(b.code));
}

const optionsCache = new Map();

/** Classi, specie e background di una versione delle regole (colonne leggere, niente dati pesanti). */
export function loadBuilderOptions(version, client = supabase) {
  if (!optionsCache.has(version)) {
    const request = Promise.allSettled([listTable('shared_classes', version, client), listTable('shared_species', version, client), listTable('shared_backgrounds', version, client), loadSourceStats(version, client)])
      .then(([classes, species, backgrounds, sources]) => {
        [classes, species, backgrounds].forEach((entry, index) => { if (entry.status === 'rejected') console.error(`Elenco ${['classi', 'specie', 'background'][index]} non caricato`, entry.reason); });
        const value = (entry) => (entry.status === 'fulfilled' ? entry.value : []);
        return {
          classes: value(classes), species: value(species), backgrounds: value(backgrounds),
          availableSources: value(sources),
          errors: [classes, species, backgrounds].filter((entry) => entry.status === 'rejected').length
        };
      });
    optionsCache.set(version, request);
  }
  return optionsCache.get(version);
}

export async function loadBackgroundRecord(id, version, client = supabase) {
  if (client === supabase) {
    const local = queryCatalogRows('shared_backgrounds', { equals: { id, rules_version: version } });
    if (local) return local.rows[0] || null;
  }
  const { data, error } = await client.from('shared_backgrounds').select('*').eq('id', id).eq('rules_version', version).limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

/** Feats available for a rules version (compact list for the wizard selector). */
export async function loadFeats(version, client = supabase) {
  if (client === supabase) {
    const local = queryCatalogRows('shared_feats', { equals: { rules_version: version }, orderBy: 'name' });
    if (local) return local.rows.sort((x, y) => catalogName(x).localeCompare(catalogName(y), 'it'));
  }
  let columns = ['id', 'name', 'name_it', 'category', 'prerequisites', 'source', 'rules_version'];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const { data, error } = await client.from('shared_feats').select(columns.join(',')).eq('rules_version', version).order('name', { ascending: true });
    if (!error) return (data || []).sort((x, y) => catalogName(x).localeCompare(catalogName(y), 'it'));
    const missing = MISSING_COLUMN.includes(error.code) ? missingColumnName(error) : null;
    if (!missing || !columns.includes(missing) || ['id', 'name', 'rules_version'].includes(missing)) throw error;
    console.warn(`Colonna shared_feats.${missing} assente: omessa dall'elenco dei talenti`);
    columns = columns.filter((column) => column !== missing);
  }
  return [];
}
