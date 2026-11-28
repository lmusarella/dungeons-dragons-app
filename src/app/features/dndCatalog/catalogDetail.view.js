import { CATALOG_LABELS_IT, EMPTY_VALUES, FLEX_HINT, KIND_LABELS, SPELL_BENEFIT_LABELS } from './dndCatalog.constants.js';
import { escapeHtml } from '../../shared/utils/html.js';
import { findFeatureRollTables, mechanicsText, resolveAdditionalSpells } from '../../shared/utils/featureMechanicsResolver.js';
import { catalogDescription, catalogName, catalogSourceLabel } from '../../shared/domain/catalog.js';
import { getCopyReference, resolveSpeciesAsi } from '../characterBuilder/characterBuilder.model.js';

export { CATALOG_LABELS_IT };


export function labelIt(code = '') {
  const key = String(code).trim().toLowerCase();
  if (['', 'null', 'undefined'].includes(key)) return '';
  return CATALOG_LABELS_IT[key] || key.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function present(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Sì' : 'No';
  if (Array.isArray(value)) return value.map(present).filter(Boolean).join(' · ');
  if (typeof value === 'object') return Object.entries(value).map(([key, entry]) => `${labelIt(key)}: ${present(entry)}`).filter((entry) => !entry.endsWith(': ')).join(' · ');
  return String(value);
}

function property(label, value, modifier = '') {
  const formatted = present(value);
  if (!formatted || EMPTY_VALUES.has(formatted)) return '';
  return `<div class="catalog-property ${modifier}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(formatted)}</dd></div>`;
}

function stat(label, value, detail = '') {
  const formatted = present(value);
  if (!formatted || EMPTY_VALUES.has(formatted)) return '';
  return `<article class="catalog-stat-card"><small>${escapeHtml(label)}</small><strong>${escapeHtml(formatted)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}</article>`;
}

function section(title, content, eyebrow = '') {
  if (!content?.trim()) return '';
  return `<section class="catalog-detail-section"><header>${eyebrow ? `<small>${escapeHtml(eyebrow)}</small>` : ''}<h3>${escapeHtml(title)}</h3></header>${content}</section>`;
}

function properties(values) {
  const content = values.filter(Boolean).join('');
  return content ? `<dl class="catalog-properties-grid">${content}</dl>` : '';
}

function dataSource(item, ...keys) {
  for (const key of keys) {
    const value = item?.[key];
    if (value && typeof value === 'object') return value;
  }
  return {};
}

function selectedStructuredProperties(data, keys) {
  return properties(keys.map(([key, label]) => property(label, data?.[key])));
}

function formatChallengeRating(value) {
  const number = Number(value);
  if (number === 0.125) return '1/8';
  if (number === 0.25) return '1/4';
  if (number === 0.5) return '1/2';
  return present(value);
}

function abilityModifier(score) {
  const value = Number(score);
  if (!Number.isFinite(value)) return '';
  const modifier = Math.floor((value - 10) / 2);
  return `${modifier >= 0 ? '+' : ''}${modifier}`;
}

function numericDistance(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const match = value.match(/-?\d+(?:[.,]\d+)?/);
    return match ? Number(match[0].replace(',', '.')) : null;
  }
  if (value && typeof value === 'object') return numericDistance(value.number ?? value.value ?? value.distance ?? value.amount);
  return null;
}

function speedCards(original, localized) {
  const localizedInMeters = String(localized?.speed_unit || '').toLowerCase() === 'm';
  const speeds = localizedInMeters ? localized?.speed : original?.speed;
  if (!speeds) return '';
  const entries = typeof speeds === 'object' && !Array.isArray(speeds) ? Object.entries(speeds) : [['walk', speeds]];
  return entries.map(([type, raw]) => {
    const distance = numericDistance(raw);
    if (distance === null) return property(labelIt(type), present(raw));
    const meters = localizedInMeters ? distance : Math.round(distance * 0.3 * 10) / 10;
    const condition = raw && typeof raw === 'object' ? raw.condition || raw.note : '';
    return stat(labelIt(type), `${meters} m`, condition || '');
  }).join('');
}

function listFrom(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return Object.entries(value).map(([name, entry]) => ({ name, value: entry }));
  return [value];
}

function actionText(entry) {
  if (!entry) return '';
  const values = entry.entries_it || entry.entries || entry.description_it || entry.description || entry.text || entry.value;
  return present(values);
}

function actionMechanics(entry) {
  const mechanics = [
    ['Bonus al tiro', entry?.attack_bonus ?? entry?.to_hit ?? entry?.hit_bonus],
    ['Portata / gittata', entry?.range_m ?? entry?.reach_m ?? entry?.range ?? entry?.reach],
    ['Danno', entry?.damage_dice ?? entry?.damage],
    ['Tipo di danno', entry?.damage_type ? labelIt(entry.damage_type) : ''],
    ['CD', entry?.dc ?? entry?.save_dc],
    ['Tiro salvezza', entry?.save_ability ? labelIt(entry.save_ability) : ''],
    ['Ricarica', entry?.recharge ?? entry?.uses]
  ].map(([label, value]) => property(label, value)).filter(Boolean).join('');
  return mechanics ? `<dl class="catalog-action-mechanics">${mechanics}</dl>` : '';
}

function actionSections(original, localized) {
  return [
    ['trait', 'Tratti speciali'], ['action', 'Azioni'], ['bonus', 'Azioni bonus'],
    ['reaction', 'Reazioni'], ['legendary', 'Azioni leggendarie']
  ].map(([key, title]) => {
    const originalEntries = listFrom(original?.[key]);
    const localizedEntries = listFrom(localized?.[key]);
    const count = Math.max(originalEntries.length, localizedEntries.length);
    if (!count) return '';
    const cards = Array.from({ length: count }, (_, index) => {
      const source = originalEntries[index] || {};
      const translated = localizedEntries[index] || {};
      const name = catalogName(translated, catalogName(source, source.name || title));
      const text = actionText(translated) || actionText(source);
      return `<article class="catalog-action-card"><header><strong>${escapeHtml(name)}</strong>${source.recharge ? `<span>${escapeHtml(present(source.recharge))}</span>` : ''}</header>${actionMechanics(source)}${text ? `<p>${escapeHtml(text)}</p>` : ''}</article>`;
    }).join('');
    return section(title, `<div class="catalog-action-list">${cards}</div>`);
  }).join('');
}

function renderCreature(item) {
  const original = item.stat_block && typeof item.stat_block === 'object' ? item.stat_block : {};
  const localized = item.stat_block_it && typeof item.stat_block_it === 'object' ? item.stat_block_it : {};
  const rules = original['5etools'] || original.five_etools || {};
  const abilities = original.abilities || localized.abilities || rules.abilities || {};
  const stats = [
    stat('Grado di Sfida', formatChallengeRating(item.challenge_rating ?? original.cr ?? rules.cr)),
    stat('Classe Armatura', item.armor_class ?? original.armor_class ?? original.ac ?? rules.ac),
    stat('Punti Ferita', item.hit_points ?? original.hit_points ?? original.hp ?? rules.hp?.average, rules.hp?.formula || ''),
    stat('Tipo', labelIt(item.creature_type || original.creature_type || original.type || '')),
    stat('Taglia', labelIt(item.size || original.size || '')),
    stat('Regole', item.rules_version)
  ].filter(Boolean).join('');
  const abilityCards = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((ability) => {
    const score = abilities?.[ability];
    return score === undefined ? '' : stat(labelIt(ability), score, abilityModifier(score));
  }).join('');
  const movement = speedCards(original, localized);
  const defenses = properties([
    property('Dadi Vita', rules.hp?.formula || original.hit_dice),
    property('Tiri salvezza', rules.save || original.saves),
    property('Abilità', rules.skill || original.skills),
    property('Vulnerabilità', rules.vulnerable || original.damage_vulnerabilities),
    property('Resistenze', rules.resist || original.damage_resistances),
    property('Immunità ai danni', rules.immune || original.damage_immunities),
    property('Immunità alle condizioni', rules.conditionImmune || original.condition_immunities),
    property('Sensi', rules.senses || original.senses),
    property('Percezione passiva', rules.passive || original.passive_perception),
    property('Lingue', rules.languages || original.languages)
  ]);
  return [
    stats ? `<div class="catalog-stats-grid catalog-stats-grid--primary">${stats}</div>` : '',
    section('Caratteristiche', `<div class="catalog-stats-grid catalog-stats-grid--abilities">${abilityCards}</div>`),
    section('Movimento', `<div class="catalog-stats-grid">${movement}</div>`),
    section('Difese, sensi e competenze', defenses),
    actionSections(original, localized)
  ].join('');
}

function rollLabel(entry) {
  return entry.minRoll === entry.maxRoll ? String(entry.minRoll) : `${entry.minRoll}–${entry.maxRoll}`;
}

function renderFeatureRollTables(item) {
  const tables = findFeatureRollTables(item.mechanics, item);
  if (!tables.length) return '';
  return tables.map((table) => section(
    table.title || 'Tabella degli effetti',
    `<div class="catalog-feature-table__meta"><span>Dado</span><strong>${escapeHtml(table.diceFormula || '—')}</strong><small>${table.entries.length} risultati possibili</small></div>
     <div class="catalog-feature-table"><table class="ui-table ui-table--sticky ui-table--relaxed"><thead><tr><th>Risultato</th><th>Effetto</th></tr></thead><tbody>${table.entries.map((entry) => `<tr><th>${escapeHtml(rollLabel(entry))}</th><td>${escapeHtml(entry.description)}</td></tr>`).join('')}</tbody></table></div>`,
    'Meccanica casuale'
  )).join('');
}


function spellNodeRows(value, context = '') {
  if (value === null || value === undefined) return [];
  if (typeof value === 'string' || typeof value === 'number') {
    return [{ context, text: mechanicsText(value) || String(value) }];
  }
  if (Array.isArray(value)) return value.flatMap((entry) => spellNodeRows(entry, context));
  if (typeof value !== 'object') return [];
  if (value.choose !== undefined) {
    const choice = mechanicsText(value.choose) || present(value.choose);
    const amount = value.count ?? value.amount;
    return [{ context, text: `Scelta${amount ? ` (${amount})` : ''}: ${choice}` }];
  }
  if (value.all !== undefined) return spellNodeRows(value.all, context ? `${context} · Tutti` : 'Tutti');
  return Object.entries(value).flatMap(([key, entry]) => {
    const label = /^\d+$/.test(key) ? `Livello ${key}` : labelIt(key);
    return spellNodeRows(entry, context ? `${context} · ${label}` : label);
  });
}

function splitSpells(text) {
  return String(text).split(/,\s*(?![^()]*\))/).map((entry) => entry.trim()).filter(Boolean);
}

function renderAdditionalSpellBenefits(item) {
  const benefits = resolveAdditionalSpells(item.subclass_data || item.data);
  if (!benefits.length) return '';
  const content = benefits.map((benefit) => {
    const rawRows = spellNodeRows(benefit.value).map((row) => {
      const parts = row.context ? row.context.split(' · ') : [];
      const level = /^Livello \d+$/.test(parts[0] || '') ? parts.shift().replace('Livello ', '') : '—';
      return { level, condition: parts.join(' · '), spells: splitSpells(row.text) };
    });
    const rows = [];
    rawRows.forEach((row) => {
      const existing = rows.find((entry) => entry.level === row.level && entry.condition === row.condition);
      if (existing) existing.spells.push(...row.spells.filter((spell) => !existing.spells.includes(spell)));
      else rows.push({ ...row, spells: [...row.spells] });
    });
    const hasCondition = rows.some((row) => row.condition);
    const body = rows.length
      ? rows.map((row) => `<tr><th scope="row">${escapeHtml(row.level)}</th>${hasCondition ? `<td>${escapeHtml(row.condition || '—')}</td>` : ''}<td>${row.spells.map((spell) => `<span class="catalog-spell-chip">${escapeHtml(spell)}</span>`).join('')}</td></tr>`).join('')
      : `<tr><td colspan="${hasCondition ? 3 : 2}">Dati non interpretabili automaticamente</td></tr>`;
    return `<section class="dnd-class-progression-table catalog-spell-table"><header><h4>${escapeHtml(SPELL_BENEFIT_LABELS[benefit.kind] || labelIt(benefit.kind))}</h4><small>${rawRows.length} ${rawRows.length === 1 ? 'voce' : 'voci'}</small></header><div><table class="ui-table ui-table--sticky ui-table--centered ui-table--striped"><thead><tr><th>Livello</th>${hasCondition ? '<th>Condizione</th>' : ''}<th>Incantesimi</th></tr></thead><tbody>${body}</tbody></table></div></section>`;
  }).join('');
  return section('Incantesimi e benefici aggiuntivi', `<div class="catalog-spell-tables">${content}</div>`);
}

const feetToMeters = (feet) => Math.round(Number(feet) * 0.3 * 10) / 10;

function speciesMovement(item, data, rules) {
  const speed = rules.speed ?? data.speed;
  if (!speed || typeof speed !== 'object' || Array.isArray(speed)) return '';
  const walk = numericDistance(speed.walk);
  return Object.entries(speed).filter(([type]) => type !== 'walk' && type !== 'choose').map(([type, raw]) => {
    const distance = raw === true ? walk : numericDistance(raw);
    if (distance === null || distance === undefined) return '';
    const note = raw && typeof raw === 'object' ? raw.condition || raw.note : '';
    return stat('Velocità di ' + labelIt(type).toLowerCase(), feetToMeters(distance) + ' m', note || (raw === true ? 'Pari alla velocità base' : ''));
  }).join('');
}

function speciesDarkvision(data, rules) {
  const distance = numericDistance(rules.darkvision ?? data.darkvision);
  return distance ? stat('Scurovisione', feetToMeters(distance) + ' m') : '';
}

function renderStandard(catalog, item) {
  const key = catalog.key;
  const data = key === 'classes' ? dataSource(item, 'class_data', 'data')
    : key === 'subclasses' ? dataSource(item, 'subclass_data', 'data')
      : key === 'species' ? dataSource(item, 'species_data', 'data')
        : key === 'species-variants' ? dataSource(item, 'variant_data', 'data')
          : key === 'feats' ? dataSource(item, 'feat_data', 'data')
            : key === 'backgrounds' ? dataSource(item, 'background_data', 'benefits', 'data')
              : key === 'features' ? dataSource(item, 'mechanics')
                : key === 'fighting-styles' ? dataSource(item, 'style_data', 'data') : {};
  const configurations = {
    classes: {
      stats: [],
      fields: [],
      extra: null
    },
    subclasses: { stats: [stat('Livello disponibile', item.subclass_selection_level ?? data.subclass_selection_level)], fields: [['proficiencies', 'Competenze'], ['benefits', 'Benefici']] },
    species: { stats: [stat('Taglia', labelIt(item.size)), stat('Velocità', item.speed_m !== undefined ? `${item.speed_m} m` : '')], fields: [['creature_type', 'Tipo di creatura'], ['senses', 'Sensi'], ['resistances', 'Resistenze'], ['languages', 'Lingue'], ['proficiencies', 'Competenze'], ['age', 'Età'], ['special_traits', 'Tratti speciali']] },
    'species-variants': { stats: [stat('Tipo di variante', labelIt(item.variant_kind))], fields: [['bonuses', 'Bonus'], ['proficiencies', 'Competenze'], ['traits', 'Tratti']] },
    feats: { stats: [stat('Categoria', labelIt(item.feat_category || item.category)), stat('Ripetibile', item.repeatable)], fields: [['prerequisites', 'Prerequisiti'], ['ability_increases', 'Incrementi caratteristiche'], ['benefits', 'Benefici']] },
    backgrounds: { stats: [], fields: [['skill_proficiencies', 'Competenze nelle abilità'], ['tool_proficiencies', 'Competenze negli strumenti'], ['languages', 'Lingue'], ['ability_increases', 'Incrementi caratteristiche'], ['starting_equipment', 'Equipaggiamento iniziale'], ['origin_feat', 'Talento di Origine'], ['benefits', 'Benefici']] },
    features: { stats: [stat('Categoria', labelIt(item.feature_category || item.category)), stat('Attivazione', labelIt(item.activation_type)), stat('Utilizzi', item.max_uses_formula || item.uses), stat('Recupero', labelIt(item.recovery_type || item.recovery))], fields: [['effects', 'Effetti'], ['formula', 'Formula'], ['requirements', 'Requisiti']] },
    'fighting-styles': { stats: [], fields: [['bonuses', 'Bonus'], ['benefits', 'Benefici'], ['requirements', 'Requisiti']] }
  };
  const config = configurations[key];
  if (!config) return '';
  const rules = data['5etools'] && typeof data['5etools'] === 'object' ? data['5etools'] : data;
  const speciesStats = key === 'species' ? [speciesMovement(item, data, rules), speciesDarkvision(data, rules)] : [];
  const stats = [...(config.stats || []), ...speciesStats].filter(Boolean).join('');
  const props = selectedStructuredProperties(data, config.fields || []);
  const extra = config.extra ? properties(Object.entries(config.extra).map(([field, value]) => property(labelIt(field), value))) : '';
  const specialMechanics = key === 'features' ? renderFeatureRollTables(item)
    : key === 'subclasses' ? renderAdditionalSpellBenefits(item) : '';
  if (key === 'species') return stats || props ? `<div class="catalog-species-overview">${stats ? `<div class="catalog-stats-grid catalog-stats-grid--primary">${stats}</div>` : ''}${props}</div>` : '';
  return [
    stats ? `<div class="catalog-stats-grid catalog-stats-grid--primary">${stats}</div>` : '',
    specialMechanics,
    section('Proprietà e meccaniche', props),
    section('Incantesimi', extra)
  ].join('');
}

export function renderCatalogAdvancedDetails(catalog, item) {
  if (catalog.key === 'creatures') return renderCreature(item);
  return renderStandard(catalog, item);
}

export function renderCatalogDescription(item) {
  const description = catalogDescription(item);
  return description ? section('Descrizione', `<p class="catalog-description">${escapeHtml(description)}</p>`) : '';
}

export function renderCatalogSource(item) {
  return item.source ? section('Fonte', `<p class="catalog-source">${escapeHtml(catalogSourceLabel(item.source))}</p>`) : '';
}

function optionMarkup(option) {
  if (option.kind === 'flexible' && !Object.keys(option.fixed).length) return `<span class="catalog-asi__chip catalog-asi__chip--free">${escapeHtml(option.label.replace('a scelta ', 'liberi '))}</span>`;
  return `<span class="catalog-asi__chip">${escapeHtml(option.label)}</span>`;
}

function resolutionMarkup(resolution) {
  if (resolution.status === 'background') return `<p class="catalog-asi__note">${escapeHtml(resolution.warnings[0])}</p>`;
  const options = resolution.options.filter((option) => !option.id.startsWith('tasha-'));
  const body = options.length
    ? `<div class="catalog-asi__chips">${options.map(optionMarkup).join('<em>oppure</em>')}</div>${options.some((option) => option.kind === 'flexible') ? `<p class="catalog-asi__note">${FLEX_HINT}</p>` : ''}`
    : '';
  const warnings = resolution.warnings.length ? `<ul class="catalog-asi__warnings">${resolution.warnings.map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul>` : '';
  return body + warnings;
}

/**
 * @param {{ species: object, variant?: object|null, variants?: object[], copyChain?: object[], rulesVersion: string }} sources
 */
export function renderAsiSummary({ species, variant = null, variants = [], copyChain = [], rulesVersion }) {
  const main = resolveSpeciesAsi({ species, variant, variants, copyChain, rulesVersion });
  const copy = getCopyReference(species);
  const variantDefined = main.kind === 'unresolved' && !copy;
  let variantRows = '';
  if (!variant && variants.length && main.status !== 'background') {
    const rows = variants.map((entry) => ({ entry, resolution: resolveSpeciesAsi({ species, variant: entry, variants, copyChain, rulesVersion }) }))
      .filter(({ entry, resolution }) => resolution.options.length && resolution.options.some((option) => option.kind === 'variant') && entry);
    if (rows.length) {
      variantRows = `<div class="catalog-asi__variants"><small>Per variante</small>${rows.map(({ entry, resolution }) => `<p><strong>${escapeHtml(catalogName(entry))}</strong> ${resolution.options.map(optionMarkup).join('<em>oppure</em>')}</p>`).join('')}</div>`;
    }
  }
  const kindLabel = main.status === 'background' ? 'Dal background' : main.kind === 'inherited' && copy ? `Ereditati da ${copy.name}` : (variantRows && variantDefined ? 'Definiti dalle varianti' : KIND_LABELS[main.kind] || '—');
  const showMain = !(variantRows && variantDefined);
  return `<section class="catalog-detail-section catalog-asi">
    <header><h3>Incrementi di caratteristica</h3><span class="catalog-asi__badge catalog-asi__badge--${escapeHtml(main.kind || 'none')}">${escapeHtml(kindLabel)}</span></header>
    ${showMain ? resolutionMarkup(main) : ''}${variantRows}
  </section>`;
}
