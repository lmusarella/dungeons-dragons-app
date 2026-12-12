import { skillList } from '../../shared/constants/character.js';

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
  { key: 'features', label: 'Abilità' },
  { key: 'summary', label: 'Riepilogo' }
];

export const SKILL_KEYS = new Set(skillList.map((skill) => skill.key));

export { ABILITY_KEYS, ABILITY_LABELS_IT } from '../../shared/constants/character.js';


/**
 * Manuali 2014 in cui le specie non hanno incrementi fissi ma la distribuzione
 * personalizzata. Ogni sorgente elenca gli schemi ammessi (pesi sulle caratteristiche,
 * tutte diverse tra loro). Per correggere la regola di un manuale basta modificare questa tabella.
 */
export const FLEXIBLE_PATTERNS = [
  { id: 'flex-2-1', weights: [2, 1] },
  { id: 'flex-1-1-1', weights: [1, 1, 1] }
];

export const SOURCE_ASI_RULES = {
  MPMM: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  AAG: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  FTD: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  VRGR: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  WBTW: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  DSOTDQ: { flexible: true, patterns: FLEXIBLE_PATTERNS },
  SCC: { flexible: true, patterns: FLEXIBLE_PATTERNS }
};

/** Regole opzionali: disattivate di default, da abilitare per campagna. */
export const DEFAULT_ASI_RULES = Object.freeze({ tashaCustomOrigin: false });

export const TASHA_PATTERNS = FLEXIBLE_PATTERNS;

export const KNOWN_SOURCE_CODES = Object.keys(SOURCE_ASI_RULES);

// Subset delle colonne letto dal repository per i selettori del wizard.

export const BASE_COLUMNS = 'id,name,name_it,rules_version';

export const MISSING_COLUMN = ['42703', 'PGRST204'];

export const SOURCE_TABLES = [['classes', 'shared_classes'], ['subclasses', 'shared_subclasses'], ['species', 'shared_species'], ['variants', 'shared_species_variants'], ['backgrounds', 'shared_backgrounds']];

export const LIST_COLUMNS = {
  shared_classes: `${BASE_COLUMNS},description,description_it,image_url,source,hit_die`,
  shared_species: `${BASE_COLUMNS},description,description_it,image_url,source,size,speed`,
  shared_backgrounds: `${BASE_COLUMNS},description,description_it,image_url,source`
};
