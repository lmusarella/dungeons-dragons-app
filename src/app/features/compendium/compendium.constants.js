export const COMPENDIUM_PAGE_SIZE = 20;

export const COMPENDIUM_TABS = Object.freeze([
  { key: 'items', label: 'Oggetti', icon: '♙', hint: 'Equipaggiamento e tesori' },
  { key: 'spells', label: 'Incantesimi', icon: '✦', hint: 'Grimorio 2014 e 2024' },
  { key: 'classes', label: 'Classi', icon: '⚔', hint: 'Dadi vita e competenze' },
  { key: 'species', label: 'Razze', icon: '♞', hint: 'Specie e tratti' }
  ,{ key: 'backgrounds', label: 'Background', icon: '⌂', hint: 'Origini e competenze' }
  ,{ key: 'feats', label: 'Talenti', icon: '✧', hint: 'Doti e prerequisiti' }
  ,{ key: 'fighting-styles', label: 'Stili di combattimento', icon: '⚔', hint: 'Specializzazioni marziali' }
]);

export const COMPENDIUM_VERSIONS = Object.freeze([
  { value: '', label: '2014 e 2024' },
  { value: '2014', label: '2014' },
  { value: '2024', label: '2024' }
]);

export const SPELL_LEVEL_OPTIONS = Object.freeze([
  { value: '0', label: 'Trucchetti' },
  ...Array.from({ length: 9 }, (_, index) => ({ value: String(index + 1), label: `${index + 1}°` }))
]);
