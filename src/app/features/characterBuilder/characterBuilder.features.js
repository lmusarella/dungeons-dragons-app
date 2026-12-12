import { catalogName } from '../../shared/domain/catalog.js';

/** Number of picks a choice group grants at the given level (cumulative progression steps). */
export function choiceCountAtLevel(group, level) {
  const steps = Array.isArray(group?.progression) ? group.progression : [];
  const total = steps
    .filter((step) => Number(step.level) <= level)
    .reduce((sum, step) => sum + (Number(step.choices_granted ?? step.new_choices) || 0), 0);
  return Math.min(total, (group?.options || []).length);
}

export function optionLabel(option) {
  return option.label_override_it || catalogName(option.entity) || option.label_override || option.static_code || 'Opzione';
}

/** Automatic grants grouped by the level at which they unlock, up to the character level. */
export function grantsUpToLevel(progression, level) {
  return (progression?.automaticGrants || [])
    .filter((grant) => grant.target_type === 'feature' && grant.entity && (Number(grant.unlock_level) || 1) <= level)
    .sort((a, b) => (Number(a.unlock_level) || 1) - (Number(b.unlock_level) || 1));
}

export function selectedOptionIds(choices = {}) {
  return Object.values(choices).flat().filter(Boolean);
}

export function featuresComplete(progression, choices, level) {
  return (progression?.choiceGroups || []).every((group) => {
    const required = group.required === false ? 0 : choiceCountAtLevel(group, level);
    return (choices[group.id] || []).length >= required;
  });
}

/** Variant human (2014) receives one feat at creation, on top of the class improvements. */
export function grantsBonusFeat({ species, variant, version }) {
  if (String(version) !== '2014') return false;
  const text = `${catalogName(species)} ${catalogName(variant)}`.toLowerCase();
  return /variant|variante/.test(text) && /human|umano/.test(text);
}

export function featSlots({ asiPoints, bonusFeat }) {
  return Math.floor((Number(asiPoints) || 0) / 2) + (bonusFeat ? 1 : 0);
}

/** Class improvement points left once feats taken in place of an increase are subtracted. */
export function asiPointsAfterFeats({ asiPoints, feats, bonusFeat }) {
  const classFeats = Math.max(0, feats.length - (bonusFeat ? 1 : 0));
  return Math.max(0, (Number(asiPoints) || 0) - classFeats * 2);
}

const ORIGIN_FIELDS = [
  ['subclass', 'Archetipo', ['shared_subclass_id', 'source_subclass_id']],
  ['class', 'Classe', ['shared_class_id', 'source_class_id']],
  ['variant', 'Sottospecie', ['shared_species_variant_id', 'source_species_variant_id']],
  ['species', 'Specie', ['shared_species_id', 'source_species_id']],
  ['background', 'Background', ['shared_background_id', 'source_background_id']],
  ['feat', 'Talento', ['shared_feat_id', 'source_feat_id']],
  ['fighting-style', 'Stile di combattimento', ['shared_fighting_style_id', 'source_fighting_style_id']],
  ['feature', 'Privilegio', ['parent_feature_id', 'source_feature_id']]
];

/** Where a grant or choice group comes from: class, archetype, species, background, feat... */
export function grantOrigin(row, names = {}) {
  const found = ORIGIN_FIELDS.find(([, , columns]) => columns.some((column) => row?.[column]));
  if (!found) return { kind: 'other', label: 'Altro', name: '' };
  const [kind, label, columns] = found;
  const id = columns.map((column) => row[column]).find(Boolean);
  return { kind, label, name: names[kind]?.[String(id)] || names[kind]?.['*'] || '' };
}
