export const groupMode = (group) => group?.mode || (group?.reference ? 'reference' : 'single');

export function selectedVariantIds(group, choice = {}) {
  if (groupMode(group) === 'multiple') {
    if (Array.isArray(choice.variants)) return choice.variants.filter(Boolean);
    return choice.variant ? [choice.variant] : [];
  }
  return choice.variant ? [choice.variant] : [];
}

export function selectedVariants(group, choice = {}) {
  const selected = new Set(selectedVariantIds(group, choice));
  return group.variants.filter((variant) => selected.has(variant.id));
}

export function isGroupDecided(group, choice = {}) {
  return groupMode(group) === 'reference' || selectedVariantIds(group, choice).length > 0 || Boolean(choice.note);
}
