export const KIND_LABELS = {
  fixed: 'Definiti', flexible: 'Liberi', variant: 'Definiti dalla variante', inherited: 'Ereditati', special: 'Con scelta', unresolved: 'Non risolti'
};

export const FLEX_HINT = 'Distribuzione libera: +2/+1 su due caratteristiche diverse oppure +1/+1/+1 su tre caratteristiche diverse.';

export const CATALOG_LABELS_IT = {
  str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma',
  tiny: 'Minuscola', small: 'Piccola', medium: 'Media', large: 'Grande', huge: 'Enorme', gargantuan: 'Mastodontica',
  aberration: 'Aberrazione', beast: 'Bestia', celestial: 'Celestiale', construct: 'Costrutto', dragon: 'Drago',
  elemental: 'Elementale', fey: 'Folletto', fiend: 'Immondo', giant: 'Gigante', humanoid: 'Umanoide',
  monstrosity: 'Mostruosità', ooze: 'Melma', plant: 'Vegetale', undead: 'Non morto',
  walk: 'Camminare', fly: 'Volare', swim: 'Nuotare', climb: 'Arrampicarsi', burrow: 'Scavare',
  action: 'Azione', bonus: 'Azione bonus', reaction: 'Reazione', legendary: 'Azione leggendaria', trait: 'Tratto speciale',
  short_rest: 'Riposo breve', long_rest: 'Riposo lungo', proficiency_bonus: 'Bonus di competenza',
  general: 'Generale', origin: 'Origine', fighting_style: 'Stile di combattimento', epic_boon: 'Dono epico',
  acid: 'Acido', cold: 'Freddo', fire: 'Fuoco', force: 'Forza', lightning: 'Fulmine', necrotic: 'Necrotico',
  poison: 'Veleno', psychic: 'Psichico', radiant: 'Radiante', thunder: 'Tuono', bludgeoning: 'Contundente',
  piercing: 'Perforante', slashing: 'Tagliente', blinded: 'Accecato', charmed: 'Affascinato', deafened: 'Assordato',
  frightened: 'Spaventato', grappled: 'Afferrato', incapacitated: 'Incapacitato', invisible: 'Invisibile',
  paralyzed: 'Paralizzato', petrified: 'Pietrificato', poisoned: 'Avvelenato', prone: 'Prono', restrained: 'Trattenuto',
  stunned: 'Stordito', unconscious: 'Privo di sensi', passive: 'Passiva', at_will: 'A volontà'
  , casterprogression: 'Progressione incantatore', cantripprogression: 'Trucchetti per livello',
  preparedspellsprogression: 'Incantesimi preparati per livello', spellcastingability: 'Caratteristica da incantatore'
};

export const EMPTY_VALUES = new Set(['', 'null', 'undefined', '—']);

export const SPELL_BENEFIT_LABELS = {
  known: 'Incantesimi conosciuti',
  prepared: 'Sempre preparati',
  expanded: 'Espansione della lista',
  innate: 'Incantesimi innati'
};

export const PAGE_SIZE = 18;

export const FULL_CASTER_SLOTS = [
  [], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
  [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]
];

export const CLASS_SUMMARY_LABELS = {
  armor: 'Armature', armour: 'Armature', weapons: 'Armi', weapon: 'Armi', tools: 'Strumenti', tool: 'Strumenti',
  skills: 'Abilità', skill: 'Abilità', savingthrows: 'Tiri salvezza', saving_throws: 'Tiri salvezza',
  simple: 'Armi semplici', martial: 'Armi da guerra', light: 'Armature leggere', medium: 'Armature medie',
  heavy: 'Armature pesanti', shields: 'Scudi', any: 'Qualsiasi'
};

export const SKILL_LABELS = {
  acrobatics: 'Acrobazia', animal_handling: 'Addestrare Animali', animalhandling: 'Addestrare Animali', arcana: 'Arcano',
  athletics: 'Atletica', deception: 'Inganno', history: 'Storia', insight: 'Intuizione', intimidation: 'Intimidire',
  investigation: 'Indagare', medicine: 'Medicina', nature: 'Natura', perception: 'Percezione', performance: 'Intrattenere',
  persuasion: 'Persuasione', religion: 'Religione', sleight_of_hand: 'Rapidità di Mano', sleightofhand: 'Rapidità di Mano',
  stealth: 'Furtività', survival: 'Sopravvivenza'
};

export const ABILITY_NAMES = { str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma' };

export const EQUIPMENT_TYPE_LABELS = {
  weaponSimple: 'Arma semplice a scelta', weaponSimpleMelee: 'Arma semplice da mischia a scelta', weaponSimpleRanged: 'Arma semplice a distanza a scelta',
  weaponMartial: 'Arma da guerra a scelta', weaponMartialMelee: 'Arma da guerra da mischia a scelta', weaponMartialRanged: 'Arma da guerra a distanza a scelta',
  armorLight: 'Armatura leggera a scelta', armorMedium: 'Armatura media a scelta', armorHeavy: 'Armatura pesante a scelta',
  toolArtisan: 'Strumenti da artigiano a scelta', instrumentMusical: 'Strumento musicale a scelta', setGaming: 'Set da gioco a scelta', focusSpellcastingArcane: 'Focus arcano a scelta'
};
