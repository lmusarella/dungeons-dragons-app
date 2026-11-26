export const OUTCOME_AUDIO_FILES = {
  criticalFailure: 'audio/fallimento_critico.mp3',
  poor: 'audio/tiro_pessimo.mp3',
  veryPoor: 'audio/tiro_poco_pessimo.mp3',
  mediocreVeryNegative: 'audio/tiro_mediocre_molto_negativo.mp3',
  mediocreNegative: 'audio/tiro_mediocre_negativo.mp3',
  mediocre: 'audio/tiro_medriocre.mp3',
  mediocrePositive: 'audio/tiro_mediocre_positivo.mp3',
  mediocreVeryPositive: 'audio/tiro_medriocre_molto_positivo.mp3',
  good: 'audio/tiro_ottimo.mp3',
  excellent: 'audio/tiro_molto_ottimo.mp3',
  criticalSuccess: 'audio/successo_critico.mp3'
};

export const CRITICAL_AUDIO_FILES = {
  TS: OUTCOME_AUDIO_FILES,
  TA: OUTCOME_AUDIO_FILES,
  TC: OUTCOME_AUDIO_FILES
};
