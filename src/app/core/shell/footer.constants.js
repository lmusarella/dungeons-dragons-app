export const FOOTER_ACTIONS = Object.freeze([
  { key: 'dice', label: 'Dadi', artwork: 'img/dadi_button.png', dataset: { openDice: 'roller' }, requiresCharacter: true },
  { key: 'rest', label: 'Riposo', artwork: 'img/riposo_button.png', dataset: { rest: 'choose' }, requiresCharacter: true },
  { key: 'journal', label: 'Diario', glyph: '☷', dataset: { openShortcut: 'Diario' }, requiresCharacter: true },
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
