import { RESOURCE_CAST_TIME_ORDER } from '../../../../shared/constants/character.js';

export function normalizeCastTimeLabel(castTime) {
  const rawValue = castTime?.toString().trim();
  if (!rawValue) return '';
  const normalized = rawValue.toLowerCase();
  if (normalized.includes('bonus')) return 'Azione Bonus';
  if (normalized.includes('reaz')) return 'Reazione';
  if (normalized.includes('gratuit')) return 'Azione Gratuita';
  if (normalized.includes('durata') || normalized.includes('più') || normalized.includes('piu') || normalized.includes('superiore')) return 'Durata';
  if (normalized.includes('azion')) return 'Azione';
  const exactMatch = RESOURCE_CAST_TIME_ORDER.find((entry) => entry.label.toLowerCase() === normalized);
  return exactMatch?.label ?? '';
}

export function getResourceCastTimeRank(castTime) {
  if (!castTime) return RESOURCE_CAST_TIME_ORDER.length;
  const normalizedCastTime = normalizeCastTimeLabel(castTime);
  const matchIndex = RESOURCE_CAST_TIME_ORDER.findIndex((entry) => entry.label === normalizedCastTime);
  return matchIndex === -1 ? RESOURCE_CAST_TIME_ORDER.length : matchIndex;
}

export function getResourceCastTimeClass(castTime) {
  if (!castTime) return '';
  const normalizedCastTime = normalizeCastTimeLabel(castTime);
  return RESOURCE_CAST_TIME_ORDER.find((entry) => entry.label === normalizedCastTime)?.className ?? '';
}
