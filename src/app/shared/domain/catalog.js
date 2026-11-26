import { SOURCE_LABELS_IT } from './constants.js';
export function catalogName(entity, fallback = '') {
  return String(entity?.name_it || entity?.name || fallback || '').trim();
}

export function catalogDescription(entity, fallback = '') {
  return String(entity?.description_it || entity?.description || fallback || '').trim();
}


export function catalogSourceLabel(source) {
  const original = String(source || '').trim();
  if (!original) return '';
  const code = original.replace(/[\s_-]+/g, '').toUpperCase();
  const label = SOURCE_LABELS_IT[code];
  return label ? `${label} (${original.toUpperCase()})` : original;
}
