export function getDiceOutcomeTier(picked, rollType) {
  if (!['TS', 'TA', 'TC'].includes(rollType) || typeof picked !== 'number') return null;
  if (picked === 1) return 'criticalFailure';
  if (picked >= 2 && picked <= 3) return 'poor';
  if (picked >= 4 && picked <= 5) return 'veryPoor';
  if (picked >= 6 && picked <= 7) return 'mediocreVeryNegative';
  if (picked >= 8 && picked <= 9) return 'mediocreNegative';
  if (picked >= 10 && picked <= 11) return 'mediocre';
  if (picked >= 12 && picked <= 13) return 'mediocrePositive';
  if (picked >= 14 && picked <= 15) return 'mediocreVeryPositive';
  if (picked >= 16 && picked <= 17) return 'good';
  if (picked >= 18 && picked <= 19) return 'excellent';
  if (picked === 20) return 'criticalSuccess';
  return null;
}
