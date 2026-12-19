import { ABILITY_KEYS, ABILITY_LABELS_IT, skillList } from '../../shared/constants/character.js';
import { abilityModifier, proficiencyBonusForLevel } from '../../shared/utils/resourceFormula.js';
import { catalogName } from '../../shared/domain/catalog.js';
import {
  ABILITY_SCORE_CAP, ASI_NAME, DEFAULT_ASI_LEVELS, DEFAULT_ASI_RULES, LABEL_SPEED_FEET,
  POINT_BUY_BUDGET, POINT_BUY_COST, POINT_BUY_MAX, POINT_BUY_MIN, SKILL_KEYS, SOURCE_ASI_RULES,
  STANDARD_ARRAY, TASHA_PATTERNS
} from './characterBuilder.constants.js';

// Incrementi di caratteristica di specie e background

/**
 * @typedef {'str'|'dex'|'con'|'int'|'wis'|'cha'} AbilityKey
 * @typedef {Record<AbilityKey, number>} AsiTotals
 * @typedef {{ type: 'weighted'|'count', from: AbilityKey[], weights?: number[], count?: number, amount?: number }} AsiPick
 * @typedef {'fixed'|'flexible'|'variant'|'inherited'|'special'|'unresolved'} AsiKind
 * @typedef {{ id: string, kind: AsiKind, origin: string, fixed: Partial<AsiTotals>, picks: AsiPick[], label: string }} AsiOption
 * @typedef {{ status: string, kind: AsiKind|null, source: 'species'|'background'|'none', options: AsiOption[], warnings: string[], rulesVersion: string }} AsiResolution
 * @typedef {{ optionId?: string|null, picks?: AbilityKey[][] }} AsiChoice
 */

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export const emptyAsi = () => Object.fromEntries(ABILITY_KEYS.map((key) => [key, 0]));

export function rulesData(row) {
  const raw = row?.species_data ?? row?.variant_data ?? row?.background_data ?? row?.class_data ?? row?.subclass_data ?? row?.data;
  if (!isObject(raw)) return {};
  return isObject(raw['5etools']) ? { ...raw, ...raw['5etools'] } : raw;
}

export function sourceCode(row) {
  const data = rulesData(row);
  return String(data.source || row?.source || '').replace(/[\s_-]+/g, '').toUpperCase();
}

export function getCopyReference(row) {
  const data = rulesData(row);
  const raw = data._copy ?? row?.species_data?._copy ?? row?.data?._copy;
  return isObject(raw) && raw.name ? raw : null;
}

const normalizeFrom = (from) => (Array.isArray(from) ? from : ABILITY_KEYS)
  .map((key) => String(key).toLowerCase()).filter((key) => ABILITY_KEYS.includes(key));

function parseAbilityEntries(ability) {
  const entries = Array.isArray(ability) ? ability : isObject(ability) ? [ability] : [];
  const options = [];
  const warnings = [];
  entries.forEach((entry) => {
    if (!isObject(entry)) return;
    const fixed = {};
    ABILITY_KEYS.forEach((key) => {
      const value = Number(entry[key]);
      if (Number.isFinite(value) && value !== 0) fixed[key] = value;
    });
    const picks = [];
    const choose = entry.choose;
    if (isObject(choose)) {
      const weighted = choose.weighted;
      if (isObject(weighted) && Array.isArray(weighted.weights)) {
        picks.push({ type: 'weighted', from: normalizeFrom(weighted.from), weights: weighted.weights.map(Number).filter(Number.isFinite) });
      } else {
        picks.push({ type: 'count', from: normalizeFrom(choose.from), count: Number(choose.count ?? 1) || 1, amount: Number(choose.amount ?? 1) || 1 });
      }
    }
    if (!Object.keys(fixed).length && !picks.length) {
      if (Object.keys(entry).some((key) => !['hidden', 'entry'].includes(key))) warnings.push('Formato degli incrementi non riconosciuto in una voce dei dati.');
      return;
    }
    const impossible = picks.some((pick) => (pick.type === 'weighted' ? pick.weights.length : pick.count) > pick.from.length);
    if (impossible) {
      warnings.push('Una scelta richiede più caratteristiche di quelle disponibili: dati incoerenti.');
      return;
    }
    options.push({ fixed, picks });
  });
  return { options, warnings };
}

const pickSlots = (pick) => (pick.type === 'weighted' ? pick.weights.length : pick.count);
const signed = (value) => `${value >= 0 ? '+' : ''}${value}`;

export function describeOption(option) {
  const fixed = Object.entries(option.fixed).map(([key, value]) => `${ABILITY_LABELS_IT[key]} ${signed(value)}`);
  const picks = option.picks.map((pick) => (pick.type === 'weighted'
    ? `a scelta ${pick.weights.map(signed).join('/')}`
    : `${pick.count} a scelta ${signed(pick.amount)}`));
  return [...fixed, ...picks].join(' · ') || 'Nessun incremento';
}

function makeOption(id, base, origin, kindOverride = null) {
  const hasWeighted = base.picks.some((pick) => pick.type === 'weighted');
  const kind = kindOverride || (origin === 'variant' ? 'variant' : origin === 'inherited' ? 'inherited' : origin === 'source-rule' || hasWeighted ? 'flexible' : base.picks.length ? 'special' : 'fixed');
  const option = { id, kind, origin, fixed: base.fixed, picks: base.picks, label: '' };
  option.label = describeOption(option);
  return option;
}

function flexibleOptions(prefix, patterns) {
  return patterns.map((pattern) => ({ fixed: {}, picks: [{ type: 'weighted', from: [...ABILITY_KEYS], weights: pattern.weights }], id: `${prefix}${pattern.id}` }));
}

function resolveSpeciesPart(species, copyChain, warnings) {
  const data = rulesData(species);
  const own = parseAbilityEntries(data.ability);
  warnings.push(...own.warnings);
  if (own.options.length) return { options: own.options, origin: 'own' };
  const copy = getCopyReference(species);
  if (copy) {
    const modTouchesAbility = JSON.stringify(copy._mod ?? {}).toLowerCase().includes('"ability"');
    for (const original of copyChain) {
      const parsed = parseAbilityEntries(rulesData(original).ability);
      if (parsed.options.length) {
        if (modTouchesAbility) {
          warnings.push(`La specie copia “${copy.name}” ma modifica gli incrementi tramite _mod: non applicabili automaticamente.`);
          return { options: [], origin: 'unresolved' };
        }
        return { options: parsed.options, origin: 'inherited' };
      }
    }
    warnings.push(`La specie deriva da “${copy.name}” (${copy.source || 'fonte non indicata'}) ma l’originale non è disponibile o non contiene incrementi.`);
    return { options: [], origin: 'unresolved' };
  }
  const rule = SOURCE_ASI_RULES[sourceCode(species)];
  if (rule?.flexible) return { options: flexibleOptions('', rule.patterns), origin: 'source-rule', preBuilt: true };
  return { options: [], origin: 'missing' };
}

function mergeOptions(speciesOptions, variantOptions) {
  const merged = [];
  speciesOptions.forEach((a) => variantOptions.forEach((b) => {
    const fixed = { ...a.fixed };
    Object.entries(b.fixed).forEach(([key, value]) => { fixed[key] = (fixed[key] || 0) + value; });
    merged.push({ fixed, picks: [...a.picks, ...b.picks] });
  }));
  return merged;
}

/**
 * Risolve gli incrementi ai punteggi di caratteristica di una specie, senza controlli sul nome.
 * @param {{ species: object|null, variant?: object|null, variants?: object[], copyChain?: object[], rulesVersion?: string, rules?: { tashaCustomOrigin?: boolean } }} input
 * @returns {AsiResolution}
 */
export function resolveSpeciesAsi({ species, variant = null, variants = [], copyChain = [], rulesVersion, rules = DEFAULT_ASI_RULES } = {}) {
  const version = String(rulesVersion ?? species?.rules_version ?? '');
  const base = { rulesVersion: version, warnings: [], options: [], kind: null, source: 'species', status: 'empty' };
  if (!species) return base;
  if (version === '2024') {
    return { ...base, source: 'background', status: 'background', warnings: ['Nelle regole 2024 gli incrementi alle caratteristiche provengono dal background, non dalla specie.'] };
  }
  const warnings = [];
  const speciesPart = resolveSpeciesPart(species, copyChain, warnings);
  const variantParsed = variant ? parseAbilityEntries(rulesData(variant).ability) : { options: [], warnings: [] };
  warnings.push(...variantParsed.warnings);
  const variantReplaces = variantParsed.options.some((entry) => entry.picks.length
    || speciesPart.options.some((base) => Object.keys(entry.fixed).some((key) => key in base.fixed)));
  const overwrite = Boolean(variant && (rulesData(variant).overwrite?.ability || variantReplaces));
  let options;
  if (variantParsed.options.length && speciesPart.options.length && !overwrite) {
    options = mergeOptions(speciesPart.options, variantParsed.options).map((entry, index) => makeOption(`opt-${index}`, entry, 'variant'));
  } else if (variantParsed.options.length) {
    options = variantParsed.options.map((entry, index) => makeOption(`opt-${index}`, entry, 'variant'));
  } else {
    options = speciesPart.options.map((entry, index) => makeOption(entry.id || `opt-${index}`, entry, speciesPart.origin));
  }
  if (!options.length && variants.length && !variant && speciesPart.origin !== 'unresolved') warnings.push('Seleziona una variante: gli incrementi di questa specie sono definiti dalla variante.');
  if (!options.length && !warnings.length) warnings.push('Dati incompleti: il catalogo non contiene incrementi di caratteristica per questa specie.');
  if (rules?.tashaCustomOrigin && !options.some((option) => option.kind === 'flexible')) {
    flexibleOptions('tasha-', TASHA_PATTERNS).forEach((entry) => options.push(makeOption(entry.id, entry, 'tasha', 'special')));
  }
  const unresolved = !options.length;
  return {
    ...base,
    options,
    warnings,
    kind: unresolved ? 'unresolved' : options[0].kind,
    status: unresolved ? 'unresolved' : options.length > 1 || options[0].picks.length ? 'needs-choice' : 'resolved'
  };
}

/**
 * Valuta una scelta: calcola i punteggi applicabili e segnala combinazioni non consentite.
 * Una scelta parziale applica solo i blocchi completi.
 * @param {AsiResolution} resolution
 * @param {AsiChoice} choice
 */
export function evaluateAsiChoice(resolution, choice = {}) {
  const applied = emptyAsi();
  const errors = [];
  const options = resolution?.options || [];
  const option = options.find((entry) => entry.id === choice?.optionId) || (options.length === 1 ? options[0] : null);
  if (choice?.optionId && !options.some((entry) => entry.id === choice.optionId)) errors.push('Opzione di incremento non valida per la specie selezionata.');
  if (!option) return { valid: !errors.length, complete: !options.length, errors, applied, option: null };
  Object.entries(option.fixed).forEach(([key, value]) => { applied[key] += value; });
  let complete = true;
  option.picks.forEach((pick, index) => {
    const selection = (choice?.picks?.[index] || []).map((key) => String(key || '').toLowerCase());
    const slots = pickSlots(pick);
    const chosen = selection.filter(Boolean);
    const invalid = chosen.filter((key) => !pick.from.includes(key));
    const duplicated = new Set(chosen).size !== chosen.length;
    if (invalid.length) errors.push(`Caratteristica non consentita per questo incremento: ${invalid.map((key) => ABILITY_LABELS_IT[key] || key).join(', ')}.`);
    if (duplicated) errors.push('Le caratteristiche scelte devono essere tutte diverse.');
    if (selection.length > slots) errors.push(`Puoi scegliere al massimo ${slots} caratteristiche.`);
    if (invalid.length || duplicated || selection.length > slots || chosen.length < slots) { complete = false; return; }
    selection.forEach((key, slot) => { applied[key] += pick.type === 'weighted' ? pick.weights[slot] : pick.amount; });
  });
  return { valid: !errors.length, complete: complete && !errors.length, errors, applied: errors.length ? emptyAsi() : applied, option };
}

/** Scarta le scelte non più coerenti con la risoluzione corrente (es. cambio di specie o variante). */
export function reconcileAsiChoice(resolution, choice = {}) {
  const options = resolution?.options || [];
  const option = options.find((entry) => entry.id === choice?.optionId) || (options.length === 1 ? options[0] : null);
  if (!option) return { optionId: null, picks: [] };
  const picks = option.picks.map((pick, index) => (choice?.optionId === option.id || options.length === 1 ? (choice?.picks?.[index] || []) : [])
    .map((key) => String(key || '').toLowerCase()).filter((key, position, list) => key === '' || (pick.from.includes(key) && list.indexOf(key) === position)).slice(0, pickSlots(pick)));
  return { optionId: option.id, picks };
}

/** Applica una sola volta la differenza tra i bonus già inclusi e quelli nuovi. */
export function applyAsiDelta(abilities = {}, previous = emptyAsi(), next = emptyAsi()) {
  return Object.fromEntries(ABILITY_KEYS.map((key) => {
    const delta = (Number(next[key]) || 0) - (Number(previous[key]) || 0);
    const current = abilities[key];
    return [key, current === null || current === undefined || current === '' ? (delta || current) : Number(current) + delta];
  }));
}

export function buildSpeciesAsiRecord({ resolution, choice, evaluation, speciesId, variantId, tashaCustomOrigin = false }) {
  return {
    version: 1,
    rules_version: resolution?.rulesVersion || null,
    species_id: speciesId || null,
    variant_id: variantId || null,
    kind: resolution?.kind || null,
    status: resolution?.status || 'empty',
    option_id: evaluation?.option?.id || choice?.optionId || null,
    picks: choice?.picks || [],
    complete: Boolean(evaluation?.complete),
    tasha_custom_origin: Boolean(tashaCustomOrigin),
    applied: evaluation?.applied || emptyAsi()
  };
}

/**
 * Regole 2024: gli incrementi alle caratteristiche provengono dal background. Per le regole 2014 il background
 * non concede incrementi. Stessa struttura di risoluzione degli incrementi di specie.
 * @returns {AsiResolution}
 */
export function resolveBackgroundAsi({ background, rulesVersion } = {}) {
  const version = String(rulesVersion ?? background?.rules_version ?? '');
  const base = { rulesVersion: version, warnings: [], options: [], kind: null, source: 'background', status: 'empty' };
  if (!background) return base;
  if (version !== '2024') return { ...base, status: 'not-applicable' };
  const parsed = parseAbilityEntries(rulesData(background).ability);
  const options = parsed.options.map((entry, index) => makeOption(`opt-${index}`, entry, 'own'));
  const warnings = [...parsed.warnings];
  if (!options.length) warnings.push('Dati incompleti: il catalogo non contiene incrementi di caratteristica per questo background.');
  return {
    ...base,
    options,
    warnings,
    kind: options.length ? options[0].kind : 'unresolved',
    status: !options.length ? 'unresolved' : options.length > 1 || options[0].picks.length ? 'needs-choice' : 'resolved'
  };
}

// Punteggi, competenze e creazione del personaggio

export const defaultBaseScores = () => Object.fromEntries(ABILITY_KEYS.map((key) => [key, POINT_BUY_MIN]));

export const pointBuySpent = (base) => ABILITY_KEYS.reduce((total, key) => total + (POINT_BUY_COST[base[key]] ?? Infinity), 0);

export function validatePointBuy(base) {
  const errors = [];
  ABILITY_KEYS.forEach((key) => { if (!(base[key] in POINT_BUY_COST)) errors.push(`${key}: il valore deve essere tra ${POINT_BUY_MIN} e ${POINT_BUY_MAX}`); });
  const spent = pointBuySpent(base);
  if (spent > POINT_BUY_BUDGET) errors.push(`Hai speso ${spent} punti su ${POINT_BUY_BUDGET}`);
  return { valid: !errors.length, spent, remaining: POINT_BUY_BUDGET - spent, errors };
}

/** Il punto d'acquisto consente un incremento solo se resta budget e il massimo non e' superato. */
export function canIncreasePointBuy(base, key) {
  const next = base[key] + 1;
  return next <= POINT_BUY_MAX && pointBuySpent({ ...base, [key]: next }) <= POINT_BUY_BUDGET;
}

export function validateStandardArray(assignment) {
  const values = ABILITY_KEYS.map((key) => Number(assignment[key]) || null);
  const remaining = [...STANDARD_ARRAY];
  const errors = [];
  values.forEach((value) => {
    if (value === null) return;
    const index = remaining.indexOf(value);
    if (index === -1) errors.push(`Il valore ${value} è già stato usato o non appartiene allo standard array`);
    else remaining.splice(index, 1);
  });
  const complete = values.every((value) => value !== null);
  return { valid: complete && !errors.length, complete, errors, available: remaining };
}

export function resolveBaseScores({ mode, pointBuy, standard, manual }) {
  if (mode === 'standard') return Object.fromEntries(ABILITY_KEYS.map((key) => [key, Number(standard[key]) || null]));
  if (mode === 'manual') return Object.fromEntries(ABILITY_KEYS.map((key) => [key, Number(manual[key]) || null]));
  return { ...pointBuy };
}

export function validateBaseScores(abilityState) {
  if (abilityState.mode === 'standard') return validateStandardArray(abilityState.standard);
  if (abilityState.mode === 'manual') {
    const errors = ABILITY_KEYS.filter((key) => !(Number(abilityState.manual[key]) >= 3 && Number(abilityState.manual[key]) <= 18)).map((key) => `${key}: inserisci un valore da 3 a 18`);
    return { valid: !errors.length, errors };
  }
  return validatePointBuy(abilityState.pointBuy);
}

/** Livelli in cui la classe concede un aumento dei punteggi: dai dati del catalogo, altrimenti i livelli standard. */
export function asiLevelsFromFeatures(rows, fallback = DEFAULT_ASI_LEVELS) {
  const levels = [...new Set((rows || [])
    .filter((row) => row?.entity && ASI_NAME.test(`${row.entity.name || ''} ${row.entity.name_it || ''} ${row.entity.slug || ''}`.replaceAll('-', ' ')))
    .map((row) => Number(row.unlock_level)).filter((level) => level > 0))].sort((a, b) => a - b);
  return levels.length ? { levels, fromCatalog: true } : { levels: [...fallback], fromCatalog: false };
}

export const asiPointsForLevel = (levels, characterLevel) => 2 * levels.filter((level) => level <= characterLevel).length;

export function distributeAsi(totalsBefore, asi) {
  return Object.fromEntries(ABILITY_KEYS.map((key) => [key, (totalsBefore[key] ?? 0) + (asi[key] || 0)]));
}

export function asiRemaining(points, asi) {
  return points - ABILITY_KEYS.reduce((sum, key) => sum + (asi[key] || 0), 0);
}

export function canAddAsi(points, asi, preAsiTotals, key) {
  return asiRemaining(points, asi) > 0 && (preAsiTotals[key] ?? 0) + (asi[key] || 0) < ABILITY_SCORE_CAP;
}

export function computeAbilityTotals({ base, species = emptyAsi(), background = emptyAsi(), asi = {} }) {
  const preAsi = Object.fromEntries(ABILITY_KEYS.map((key) => [key, (Number(base[key]) || 0) + (species[key] || 0) + (background[key] || 0)]));
  return { preAsi, final: distributeAsi(preAsi, asi) };
}

export function normalizeSkillKey(value) {
  const key = String(value || '').toLowerCase().replace(/\{@\w+\s+([^|}]*)[^}]*\}/g, '$1').trim().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
  return SKILL_KEYS.has(key) ? key : null;
}

function parseSkillEntry(raw) {
  const entries = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const fixed = new Set();
  const choices = [];
  entries.forEach((entry) => {
    if (typeof entry === 'string') { const key = normalizeSkillKey(entry); if (key) fixed.add(key); return; }
    if (!entry || typeof entry !== 'object') return;
    Object.entries(entry).forEach(([name, value]) => {
      if (name === 'choose' && value && typeof value === 'object') {
        const from = (value.from || skillList.map((skill) => skill.key)).map(normalizeSkillKey).filter(Boolean);
        choices.push({ count: Math.max(1, Number(value.count ?? value.amount ?? 1) || 1), from: [...new Set(from)] });
      } else if (name === 'any') {
        choices.push({ count: Math.max(1, Number(value) || 1), from: skillList.map((skill) => skill.key) });
      } else if (value === true) {
        const key = normalizeSkillKey(name);
        if (key) fixed.add(key);
      }
    });
  });
  return { fixed: [...fixed], choices };
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== '');
}

export function extractClassSkills(record) {
  const rules = rulesData(record);
  const starting = firstDefined(rules.startingProficiencies, rules.starting_proficiencies, record?.starting_proficiencies) || {};
  return parseSkillEntry(firstDefined(record?.skill_proficiencies, rules.skillProficiencies, rules.skill_proficiencies, starting.skills));
}

export function extractBackgroundSkills(record) {
  const rules = rulesData(record);
  const raw = firstDefined(record?.skill_proficiencies, rules.skillProficiencies, rules.skill_proficiencies, record?.benefits?.skill_proficiencies);
  if (Array.isArray(raw) && raw.length > 1 && raw.every((entry) => entry && typeof entry === 'object')) return parseSkillEntry(raw[0]);
  return parseSkillEntry(raw);
}

export function extractClassSaves(record) {
  const rules = rulesData(record);
  const raw = firstDefined(record?.saving_throw_proficiencies, record?.saving_throws, rules.proficiency, rules.savingThrows, rules.saving_throws) || [];
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[,;]/) : [];
  return list.map((entry) => String(entry).trim().toLowerCase().slice(0, 3)).filter((key) => ABILITY_KEYS.includes(key));
}

const PROFICIENCY_LABELS = {
  simple: 'Armi semplici', martial: 'Armi da guerra',
  light: 'Armature leggere', medium: 'Armature medie', heavy: 'Armature pesanti',
  shield: 'Scudi', shields: 'Scudi', common: 'Comune'
};

function flattenProficiencies(raw) {
  if (raw === undefined || raw === null || raw === false) return [];
  if (typeof raw === 'string') {
    const clean = raw.replace(/\{@\w+\s+([^|}]*)[^}]*\}/g, '$1').replace(/\s+/g, ' ').trim();
    return clean ? [PROFICIENCY_LABELS[clean.toLowerCase()] || clean] : [];
  }
  if (Array.isArray(raw)) return raw.flatMap(flattenProficiencies);
  if (typeof raw !== 'object') return [];
  if (raw.choose && typeof raw.choose === 'object') {
    const choices = flattenProficiencies(raw.choose.from || raw.choose.options || []);
    const count = Math.max(1, Number(raw.choose.count ?? raw.choose.amount ?? 1) || 1);
    return choices.length ? [`${count > 1 ? `${count} a scelta: ` : 'A scelta: '}${choices.join(', ')}`] : [];
  }
  if (raw.from) return flattenProficiencies(raw.from);
  return Object.entries(raw).flatMap(([key, value]) => {
    if (value === true) return [PROFICIENCY_LABELS[key.toLowerCase()] || key];
    if (/^(any|anyStandard|anyTool)$/i.test(key) && Number(value)) return [`${Number(value)} a scelta`];
    return [];
  });
}

const uniqueProficiencies = (...values) => [...new Set(values.flatMap(flattenProficiencies).filter(Boolean))];

/** Competenze non legate alle abilità, riunite da classe, specie e background. */
export function extractOtherProficiencies({ classRecord, speciesRecord, backgroundRecord } = {}) {
  const classRules = rulesData(classRecord);
  const speciesRules = rulesData(speciesRecord);
  const backgroundRules = rulesData(backgroundRecord);
  const starting = firstDefined(classRules.startingProficiencies, classRules.starting_proficiencies, classRecord?.starting_proficiencies) || {};
  const weapons = uniqueProficiencies(
    classRecord?.weapon_proficiencies, classRules.weaponProficiencies, classRules.weapon_proficiencies, starting.weapons,
    backgroundRecord?.weapon_proficiencies, backgroundRules.weaponProficiencies, backgroundRules.weapon_proficiencies
  );
  const armor = uniqueProficiencies(classRecord?.armor_proficiencies, classRules.armorProficiencies, classRules.armor_proficiencies, starting.armor);
  const tools = uniqueProficiencies(
    classRecord?.tool_proficiencies, classRules.toolProficiencies, classRules.tool_proficiencies, starting.tools,
    backgroundRecord?.tool_proficiencies, backgroundRules.toolProficiencies, backgroundRules.tool_proficiencies, backgroundRecord?.benefits?.tool_proficiencies
  );
  const languages = uniqueProficiencies(
    speciesRecord?.languages, speciesRules.languages, speciesRecord?.language_proficiencies,
    backgroundRecord?.languages, backgroundRules.languages, backgroundRecord?.language_proficiencies, backgroundRecord?.benefits?.languages
  );
  const search = [...weapons, ...armor].join(' ').toLowerCase();
  return {
    weapons, armor, tools, languages,
    equipment: {
      weapon_simple: /armi semplici|\bsimple\b/.test(search),
      weapon_martial: /armi da guerra|\bmartial\b/.test(search),
      armor_light: /armature leggere|\blight\b/.test(search),
      armor_medium: /armature medie|\bmedium\b/.test(search),
      armor_heavy: /armature pesanti|\bheavy\b/.test(search),
      shield: /scudi|\bshields?\b/.test(search)
    }
  };
}

export function parseHitDie(record) {
  const raw = firstDefined(record?.hit_die, rulesData(record).hd?.faces, rulesData(record).hit_die);
  const faces = Number(String(raw ?? '').replace(/\D/g, ''));
  return faces >= 4 ? faces : null;
}

export function hitPointsAtLevel(hitDie, level, conModifier) {
  if (!hitDie) return null;
  const perLevel = Math.max(1, Math.floor(hitDie / 2) + 1 + conModifier);
  return Math.max(1, hitDie + conModifier) + (Math.max(1, level) - 1) * perLevel;
}

/** Scelte di competenza: le fisse sono sempre incluse, le altre devono essere complete e senza duplicati. */
export function resolveSkillSelection({ classSkills, backgroundSkills, classPicks = [], backgroundPicks = [] }) {
  const fixed = [...new Set([...classSkills.fixed, ...backgroundSkills.fixed])];
  const errors = [];
  const groups = [
    ...classSkills.choices.map((choice, index) => ({ source: 'class', index, choice, picks: classPicks[index] || [] })),
    ...backgroundSkills.choices.map((choice, index) => ({ source: 'background', index, choice, picks: backgroundPicks[index] || [] }))
  ];
  const taken = new Set(fixed);
  let complete = true;
  groups.forEach((group) => {
    const unique = [...new Set(group.picks)];
    if (unique.length !== group.picks.length) errors.push('Una competenza è stata scelta più volte.');
    if (unique.some((key) => !group.choice.from.includes(key))) errors.push('Competenza non consentita per questa scelta.');
    if (unique.some((key) => taken.has(key))) errors.push('Una competenza scelta è già concessa da un’altra fonte.');
    unique.forEach((key) => taken.add(key));
    if (unique.length !== group.choice.count) complete = false;
  });
  return { fixed, selected: [...taken], complete: complete && !errors.length, errors };
}

export const speedInMeters = (species) => (species?.speed_m !== undefined && species?.speed_m !== null ? Number(species.speed_m)
  : Number(species?.speed) ? Math.round(Number(species.speed) * LABEL_SPEED_FEET * 10) / 10 : null);

/** Payload coerente con quello del drawer personaggio: stessi campi, nessuna tabella nuova. */
export function buildCharacterPayload({ userId, state, classRecord, speciesRecord, backgroundRecord, finalScores, skillSelection, speciesAsiRecord }) {
  const level = Math.min(20, Math.max(1, Number(state.level) || 1));
  const conMod = abilityModifier(finalScores.con);
  const dexMod = abilityModifier(finalScores.dex);
  const hitDie = parseHitDie(classRecord);
  const hp = hitPointsAtLevel(hitDie, level, conMod);
  const saves = extractClassSaves(classRecord);
  const skills = Object.fromEntries(skillList.map((skill) => [skill.key, skillSelection.selected.includes(skill.key)]));
  const savingThrows = Object.fromEntries(ABILITY_KEYS.map((key) => [key, saves.includes(key)]));
  const subclass = state.subclass || null;
  const otherProficiencies = extractOtherProficiencies({ classRecord, speciesRecord, backgroundRecord });
  return {
    name: state.name.trim(),
    system: state.version,
    user_id: userId,
    data: {
      level,
      rules_version: state.version,
      race: speciesRecord ? catalogName(speciesRecord) : null,
      alignment: state.alignment || null,
      background: backgroundRecord ? catalogName(backgroundRecord) : null,
      class_name: catalogName(classRecord),
      archetype: subclass ? catalogName(subclass) : null,
      shared_class_id: classRecord.id,
      shared_subclass_id: subclass?.id || null,
      shared_species_id: speciesRecord?.id || null,
      shared_species_variant_id: state.variantId || null,
      shared_background_id: backgroundRecord?.id || null,
      catalog_choice_option_ids: [],
      species_asi: speciesAsiRecord || null,
      abilities: { ...finalScores },
      proficiency_bonus: proficiencyBonusForLevel(level),
      initiative: dexMod,
      ac: 10 + dexMod,
      speed: speedInMeters(speciesRecord),
      hp: { current: hp, max: hp, temp: 0 },
      hit_dice: { die: hitDie ? `d${hitDie}` : null, max: level, used: 0 },
      saving_throws: savingThrows,
      skills,
      skill_mastery: {},
      proficiencies: otherProficiencies.equipment,
      proficiency_notes: otherProficiencies.tools.length ? `Strumenti: ${otherProficiencies.tools.join(', ')}` : null,
      language_proficiencies: otherProficiencies.languages.join(', ') || null,
      builder: { version: 1, completed_at: new Date().toISOString() }
    }
  };
}
