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
