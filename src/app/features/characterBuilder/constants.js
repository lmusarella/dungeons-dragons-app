export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_MIN = 8;

export const POINT_BUY_MAX = 15;

export const POINT_BUY_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const ABILITY_SCORE_CAP = 20;

export const DEFAULT_ASI_LEVELS = [4, 8, 12, 16, 19];

export const ASI_NAME = /ability score (improvement|increase)|aumento (dei )?punteggi|incremento (dei )?punteggi/i;

export const LABEL_SPEED_FEET = 0.3;

export const BREAKDOWN_LABELS = { classes: 'classi', subclasses: 'sottoclassi', species: 'specie', variants: 'sottospecie', backgrounds: 'background' };

export const ALIGNMENTS = ['Legale Buono', 'Neutrale Buono', 'Caotico Buono', 'Legale Neutrale', 'Neutrale', 'Caotico Neutrale', 'Legale Malvagio', 'Neutrale Malvagio', 'Caotico Malvagio'];

export const STEPS = [
  { key: 'version', label: 'Regole e Identità' },
  { key: 'class', label: 'Classe' },
  { key: 'species', label: 'Specie' },
  { key: 'background', label: 'Background' },
  { key: 'abilities', label: 'Caratteristiche' },
  { key: 'skills', label: 'Competenze' },
  { key: 'equipment', label: 'Equipaggiamento' },
  { key: 'summary', label: 'Riepilogo' }
];
