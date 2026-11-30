const STORAGE_KEY = 'dd-ui-kit-choices';
const STORAGE_VERSION = 2;

function read() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed.version === STORAGE_VERSION && parsed.choices && typeof parsed.choices === 'object'
      ? parsed.choices
      : parsed;
  } catch {
    return {};
  }
}

function write(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, choices: value }));
  } catch {
    /* storage non disponibile: le scelte restano solo in memoria per la sessione */
  }
}

export const getChoices = () => read();

export function setChoice(groupId, variantId) {
  const choices = read();
  if (variantId) {
    choices[groupId] = { ...choices[groupId], variant: variantId };
    delete choices[groupId].variants;
  }
  else if (choices[groupId]) delete choices[groupId].variant;
  write(choices);
}

export function toggleChoice(groupId, variantId) {
  const choices = read();
  const current = choices[groupId] || {};
  const variants = new Set(Array.isArray(current.variants) ? current.variants : current.variant ? [current.variant] : []);
  if (variants.has(variantId)) variants.delete(variantId);
  else variants.add(variantId);
  const next = { ...current, variants: [...variants] };
  delete next.variant;
  if (!next.variants.length && !next.note) delete choices[groupId];
  else choices[groupId] = next;
  write(choices);
}

export function setNote(groupId, note) {
  const choices = read();
  choices[groupId] = { ...choices[groupId], note };
  if (!note && !choices[groupId].variant) delete choices[groupId];
  write(choices);
}

export const clearChoices = () => write({});
