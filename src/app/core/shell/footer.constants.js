export const FOOTER_ACTIONS = Object.freeze([
  { key: 'dice', label: 'Dadi', artwork: 'img/dadi_button.png', dataset: { openDice: 'roller' }, requiresCharacter: true },
  { key: 'rest', label: 'Riposo', artwork: 'img/riposo_button.png', dataset: { rest: 'choose' }, requiresCharacter: true },
  { key: 'journal', label: 'Diario', glyph: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 4v13"/><path d="M11 8h5"/></svg>', dataset: { openShortcut: 'Diario' }, requiresCharacter: true },
  { key: 'pay', label: 'Paga', artwork: 'img/paga_button.png', dataset: { openMoney: 'pay' }, requiresCharacter: true },
  { key: 'receive', label: 'Ricevi', artwork: 'img/ricevi_button.png', dataset: { openMoney: 'receive' }, requiresCharacter: true },
  { key: 'find-item', label: 'Loot rapido', artwork: 'img/trova_oggetto.png', dataset: { addLoot: '' }, requiresCharacter: true }
]);

export const FOOTER_SELECTION_ACTIONS = Object.freeze([
  { key: 'custom', label: 'Creazione personalizzata', glyph: '✎', selection: 'custom' },
  { key: 'guided', label: 'Creazione guidata', glyph: '✦', selection: 'guided' }
]);


export const FOOTER_WIZARD_ACTIONS = Object.freeze([
  { key: 'wizard-back', label: 'Indietro', glyph: '‹', wizard: 'back' },
  { key: 'wizard-choose', label: 'Scegli', glyph: '✔', wizard: 'choose' },
  { key: 'wizard-next', label: 'Avanti', glyph: '›', wizard: 'next' }
]);
