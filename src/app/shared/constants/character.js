export const abilityShortLabel = {
  str: 'FOR',
  dex: 'DES',
  con: 'COS',
  int: 'INT',
  wis: 'SAG',
  cha: 'CAR'
};

export const skillList = [
  { key: 'acrobatics', label: 'Acrobazia', ability: 'dex' },
  { key: 'animal_handling', label: 'Addestrare animali', ability: 'wis' },
  { key: 'arcana', label: 'Arcano', ability: 'int' },
  { key: 'athletics', label: 'Atletica', ability: 'str' },
  { key: 'deception', label: 'Inganno', ability: 'cha' },
  { key: 'history', label: 'Storia', ability: 'int' },
  { key: 'insight', label: 'Intuizione', ability: 'wis' },
  { key: 'intimidation', label: 'Intimidire', ability: 'cha' },
  { key: 'investigation', label: 'Indagare', ability: 'int' },
  { key: 'medicine', label: 'Medicina', ability: 'wis' },
  { key: 'nature', label: 'Natura', ability: 'int' },
  { key: 'perception', label: 'Percezione', ability: 'wis' },
  { key: 'performance', label: 'Intrattenere', ability: 'cha' },
  { key: 'persuasion', label: 'Persuasione', ability: 'cha' },
  { key: 'religion', label: 'Religione', ability: 'int' },
  { key: 'sleight_of_hand', label: 'Rapidità di mano', ability: 'dex' },
  { key: 'stealth', label: 'Furtività', ability: 'dex' },
  { key: 'survival', label: 'Sopravvivenza', ability: 'wis' }
];

export const savingThrowList = [
  { key: 'str', label: 'Forza' },
  { key: 'dex', label: 'Destrezza' },
  { key: 'con', label: 'Costituzione' },
  { key: 'int', label: 'Intelligenza' },
  { key: 'wis', label: 'Saggezza' },
  { key: 'cha', label: 'Carisma' }
];


export const damageTypeList = [
  { key: 'acid', label: 'Acido', group: 'Energia' },
  { key: 'bludgeoning', label: 'Contundente', group: 'Fisico' },
  { key: 'piercing', label: 'Perforante', group: 'Fisico' },
  { key: 'slashing', label: 'Tagliente', group: 'Fisico' },
  { key: 'cold', label: 'Freddo', group: 'Energia' },
  { key: 'fire', label: 'Fuoco', group: 'Energia' },
  { key: 'force', label: 'Forza', group: 'Energia' },
  { key: 'lightning', label: 'Fulmine', group: 'Energia' },
  { key: 'thunder', label: 'Tuono', group: 'Energia' },
  { key: 'necrotic', label: 'Necrotico', group: 'Magico' },
  { key: 'poison', label: 'Veleno', group: 'Magico' },
  { key: 'psychic', label: 'Psichico', group: 'Magico' },
  { key: 'radiant', label: 'Radioso', group: 'Magico' },
  { key: 'all', label: 'Tutti i danni', group: 'Speciale' }
];

export const conditionList = [
  {
    key: 'accecato',
    label: 'Accecato',
    effect: 'Fallisce le prove basate sulla vista; attacchi contro con vantaggio, suoi attacchi con svantaggio.'
  },
  {
    key: 'affascinato',
    label: 'Affascinato',
    effect: 'Non può attaccare l’ammaliatore; l’ammaliatore ha vantaggio alle prove sociali.'
  },
  {
    key: 'assordato',
    label: 'Assordato',
    effect: 'Fallisce le prove basate sull’udito.'
  },
  {
    key: 'avvelenato',
    label: 'Avvelenato',
    effect: 'Svantaggio ai tiri per colpire e alle prove di caratteristica.'
  },
  {
    key: 'incapacitato',
    label: 'Incapacitato',
    effect: 'Non può compiere azioni o reazioni.'
  },
  {
    key: 'intralciato',
    label: 'Intralciato',
    effect: 'Velocità 0; attacchi contro con vantaggio, suoi attacchi con svantaggio; svantaggio ai TS di Destrezza.'
  },
  {
    key: 'invisibile',
    label: 'Invisibile',
    effect: 'Impossibile da vedere senza mezzi speciali; attacchi contro con svantaggio, suoi attacchi con vantaggio.'
  },
  {
    key: 'paralizzato',
    label: 'Paralizzato',
    effect: 'Incapacitato; non può muoversi o parlare; fallisce TS Forza/Destrezza; attacchi contro con vantaggio e critici in mischia.'
  },
  {
    key: 'pietrificato',
    label: 'Pietrificato',
    effect: 'Incapacitato, non si muove/parla; resistenza a tutti i danni; immunità a veleno e malattie.'
  },
  {
    key: 'privo_di_sensi',
    label: 'Privo di sensi',
    effect: 'Incapacitato; prono; fallisce TS Forza/Destrezza; attacchi contro con vantaggio e critici in mischia.'
  },
  {
    key: 'prono',
    label: 'Prono',
    effect: 'Può solo strisciare; attacchi contro con vantaggio in mischia e svantaggio a distanza; suoi attacchi con svantaggio.'
  },
  {
    key: 'spaventato',
    label: 'Spaventato',
    effect: 'Svantaggio a prove/attacchi mentre la fonte è in vista; non può avvicinarsi volontariamente.'
  },
  {
    key: 'stordito',
    label: 'Stordito',
    effect: 'Incapacitato; non può muoversi; fallisce TS Forza/Destrezza; attacchi contro con vantaggio.'
  },
  {
    key: 'trattenuto',
    label: 'Trattenuto',
    effect: 'Velocità 0; termina se l’afferrante è incapacitato o se la creatura è allontanata.'
  }
];

export const weaknessLevelList = [
  { value: 0, label: 'Nessun indebolimento', effect: 'Il personaggio non subisce penalità da indebolimento.' },
  { value: 1, label: 'Livello 1', effect: 'Svantaggio sulle prove di caratteristica.' },
  { value: 2, label: 'Livello 2', effect: 'Velocità dimezzata.' },
  { value: 3, label: 'Livello 3', effect: 'Svantaggio sui tiri per colpire e sui tiri salvezza.' },
  { value: 4, label: 'Livello 4', effect: 'Punti ferita massimi dimezzati.' },
  { value: 5, label: 'Livello 5', effect: 'Velocità ridotta a 0.' },
  { value: 6, label: 'Livello 6', effect: 'Morte.' }
];

export const equipmentProficiencyList = [
  { key: 'weapon_simple', label: 'Armi semplici' },
  { key: 'weapon_martial', label: 'Armi da guerra' },
  { key: 'armor_light', label: 'Armature leggere' },
  { key: 'armor_medium', label: 'Armature medie' },
  { key: 'armor_heavy', label: 'Armature pesanti' },
  { key: 'shield', label: 'Scudi' }
];

export const RESOURCE_CAST_TIME_ORDER = [
  { label: 'Sempre attiva', className: 'resource-chip--always' },
  { label: 'Azione Gratuita', className: 'resource-chip--free' },
  { label: 'Azione Bonus', className: 'resource-chip--bonus' },
  { label: 'Reazione', className: 'resource-chip--reaction' },
  { label: 'Azione', className: 'resource-chip--action' },
  { label: 'Durata', className: 'resource-chip--duration' }
];

export const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_LABELS_IT = {
  str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma'
};
