export const FOOTER_ACTIONS = Object.freeze([
  { key: 'dice', label: 'Dadi', artwork: 'img/dadi_button.png', dataset: { openDice: 'roller' }, requiresCharacter: true },
  { key: 'rest', label: 'Riposo', artwork: 'img/riposo_button.png', dataset: { rest: 'choose' }, requiresCharacter: true },
  { key: 'find-item', label: 'Trova oggetto', artwork: 'img/trova_oggetto.png', dataset: { addLoot: '' }, requiresCharacter: true },
  { key: 'compendium', label: 'Compendio', artwork: 'img/compendio_button.png', dataset: { openShortcut: 'Compendio' } },
  { key: 'dungeon-search', label: 'Cerca Dungeon', artwork: 'img/cerca_dungeon.png', dataset: { openShortcut: 'Cerca Dungeon' }, requiresCharacter: true },
  { key: 'dungeon-enter', label: 'Entra nel dungeon', artwork: 'img/cerca_dungeon.png', dataset: { dungeonView: 'show' }, requiresCharacter: true }
]);

export const FOOTER_SELECTION_ACTIONS = Object.freeze([
  { key: 'custom', label: 'Creazione personalizzata', glyph: '✎', selection: 'custom' },
  { key: 'select', label: 'Seleziona personaggio', glyph: '✔', selection: 'select' },
  { key: 'guided', label: 'Creazione guidata', glyph: '✦', selection: 'guided' }
]);

export const FOOTER_DUNGEON_ACTIONS = Object.freeze([
  { key: 'sheet', label: 'Torna alla scheda', glyph: '‹', dataset: { dungeonView: 'hide' } }
]);
