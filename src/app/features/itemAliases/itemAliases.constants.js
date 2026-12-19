export const SYSTEM_LABELS = { '5etools': '5etools · classi e background', dnd5eapi: 'dnd5eapi · contenuti dei kit' };

export const SOURCE_LABELS = { class: 'Classe', background: 'Background', bundle: 'Contenuto di dotazione' };

// Le voci `structured` possono comunque contenere un source_ref associabile
// (es. `sticks of incense` e `vestments` dei background 5etools).
export const REFERENCE_KINDS = new Set(['item', 'missing', 'ambiguous', 'structured', 'unresolved']);

export const DEFAULT_PAGE_SIZE = 1000;
export const DEFAULT_MAX_PAGES = 30;
