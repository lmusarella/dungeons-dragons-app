export const RULES_VERSIONS = ['2014', '2024'];

export const CATALOG_GROUPS = [
  {
    label: 'Personaggi',
    entries: [
      { key: 'classes', table: 'shared_classes', label: 'Classi', singular: 'Classe', icon: '⚔', description: 'Progressioni, competenze e sottoclassi.', fields: ['description', 'hit_die', 'primary_abilities', 'saving_throws', 'image_url', 'source'] },
      { key: 'subclasses', hidden: true, table: 'shared_subclasses', label: 'Sottoclassi', singular: 'Sottoclasse', icon: '♜', description: 'Archetipi collegati alle classi.', fields: ['shared_class_id', 'description', 'image_url', 'source'] },
      { key: 'species', table: 'shared_species', label: 'Specie', singular: 'Specie', icon: '♞', description: 'Specie, tratti e varianti.', fields: ['description', 'size', 'speed', 'image_url', 'source'] },
      { key: 'species-variants', hidden: true, table: 'shared_species_variants', label: 'Varianti di specie', singular: 'Variante di specie', icon: '♘', description: 'Varianti collegate alla specie tramite UUID.', fields: ['shared_species_id', 'description', 'image_url', 'source'] },
      { key: 'backgrounds', table: 'shared_backgrounds', label: 'Background', singular: 'Background', icon: '⌂', description: 'Origini e competenze iniziali.', fields: ['description', 'image_url', 'source'] }
    ]
  },
  {
    label: 'Capacità',
    entries: [
      { key: 'features', table: 'shared_features', label: 'Privilegi e abilità', singular: 'Privilegio', icon: '✦', description: 'Capacità riutilizzabili con origine e livello.', fields: ['description', 'category', 'activation_type', 'uses', 'recovery', 'mechanics', 'image_url', 'source'] },
      { key: 'feats', table: 'shared_feats', label: 'Talenti', singular: 'Talento', icon: '◆', description: 'Talenti, categorie e prerequisiti.', fields: ['description', 'category', 'prerequisites', 'repeatable', 'image_url', 'source'] },
      { key: 'fighting-styles', table: 'shared_fighting_styles', label: 'Stili di combattimento', singular: 'Stile di combattimento', icon: '⚔', description: 'Stili e talenti 2024 collegati.', fields: ['description', 'shared_feat_id', 'image_url', 'source'] }
    ]
  },
  {
    label: 'Contenuti',
    entries: [
      { key: 'spells', table: 'shared_spells', label: 'Incantesimi', singular: 'Incantesimo', icon: '✧', description: 'Grimorio condiviso 2014 e 2024.', existingRoute: 'library' },
      { key: 'items', table: 'shared_items', label: 'Oggetti', singular: 'Oggetto', icon: '♙', description: 'Equipaggiamento e tesori condivisi.', existingRoute: 'library' },
      { key: 'creatures', table: 'shared_creatures', label: 'Bestiario', singular: 'Creatura', icon: '♛', description: 'Bestie e mostri con blocco statistiche.', fields: ['description', 'creature_type', 'size', 'challenge_rating', 'stat_block_it', 'image_url', 'source'] }
    ]
  }
];

export const CATALOGS = CATALOG_GROUPS.flatMap((group) => group.entries);

export const FIELD_META = {
  description: { label: 'Descrizione', type: 'textarea' },
  hit_die: { label: 'Dado vita', placeholder: 'd10' },
  primary_abilities: { label: 'Caratteristiche principali', placeholder: 'Forza, Destrezza' },
  saving_throws: { label: 'Tiri salvezza', placeholder: 'Forza, Costituzione' },
  shared_class_id: { label: 'ID classe di appartenenza', placeholder: 'UUID della classe' },
  shared_species_id: { label: 'ID specie di appartenenza', placeholder: 'UUID della specie' },
  size: { label: 'Taglia', placeholder: 'Media' },
  speed: { label: 'Velocità', type: 'number', placeholder: '9' },
  category: { label: 'Categoria' },
  activation_type: { label: 'Attivazione', placeholder: 'azione, bonus, reazione…' },
  uses: { label: 'Utilizzi', type: 'number' },
  recovery: { label: 'Recupero', placeholder: 'riposo breve, riposo lungo…' },
  mechanics: { label: 'Meccaniche', type: 'json', placeholder: '{ "tipo": "valore" }' },
  prerequisites: { label: 'Prerequisiti', type: 'textarea' },
  repeatable: { label: 'Ripetibile', type: 'checkbox' },
  shared_feat_id: { label: 'ID talento collegato', placeholder: 'UUID del talento (facoltativo)' },
  creature_type: { label: 'Tipo di creatura', placeholder: 'Bestia, Umanoide…' },
  challenge_rating: { label: 'Grado di sfida', placeholder: '1/2, 5, 20…' },
  stat_block_it: { label: 'Blocco statistiche italiano', type: 'json', placeholder: '{ "ac": 15, "hp": 30 }' },
  image_url: { label: 'URL immagine', type: 'url' },
  source: { label: 'Manuale / fonte', placeholder: 'Manuale del Giocatore' }
};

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

// La Magia del Patto non usa la progressione degli incantatori tradizionali:
// tutti gli slot disponibili hanno lo stesso livello e si ricaricano al riposo breve.
export const PACT_CASTER_SLOTS = [
  [], [1], [2], [0, 2], [0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 0, 2], [0, 0, 0, 2],
  [0, 0, 0, 0, 2], [0, 0, 0, 0, 2], [0, 0, 0, 0, 3], [0, 0, 0, 0, 3],
  [0, 0, 0, 0, 3], [0, 0, 0, 0, 3], [0, 0, 0, 0, 3], [0, 0, 0, 0, 3],
  [0, 0, 0, 0, 4], [0, 0, 0, 0, 4], [0, 0, 0, 0, 4], [0, 0, 0, 0, 4]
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

export const EQUIPMENT_TYPE_LABELS = {
  weaponSimple: 'Arma semplice a scelta', weaponSimpleMelee: 'Arma semplice da mischia a scelta', weaponSimpleRanged: 'Arma semplice a distanza a scelta',
  weaponMartial: 'Arma da guerra a scelta', weaponMartialMelee: 'Arma da guerra da mischia a scelta', weaponMartialRanged: 'Arma da guerra a distanza a scelta',
  armorLight: 'Armatura leggera a scelta', armorMedium: 'Armatura media a scelta', armorHeavy: 'Armatura pesante a scelta',
  toolArtisan: 'Strumenti da artigiano a scelta', instrumentMusical: 'Strumento musicale a scelta', setGaming: 'Set da gioco a scelta', focusSpellcastingArcane: 'Focus arcano a scelta'
};

// Limiti, colonne alternative e relazioni del catalogo condiviso.

export const PAGE_SIZE_LIMIT = 100;

export const MISSING_COLUMN = ['42703', 'PGRST204'];

export const CATEGORY_COLUMNS = ['feature_category', 'category'];

export const SOURCE_FIELDS = {
  classId: ['shared_class_id', 'source_class_id'],
  subclassId: ['shared_subclass_id'],
  speciesId: ['shared_species_id', 'source_species_id'],
  speciesVariantId: ['shared_species_variant_id', 'source_species_variant_id'],
  backgroundId: ['shared_background_id', 'source_background_id'],
  featIds: ['shared_feat_id', 'source_feat_id'],
  fightingStyleIds: ['shared_fighting_style_id', 'source_fighting_style_id'],
  featureIds: ['parent_feature_id', 'source_feature_id']
};

export const TARGETS = [
  [['granted_feature_id', 'target_feature_id'], 'shared_features', 'feature'],
  [['granted_feat_id', 'target_feat_id'], 'shared_feats', 'feat'],
  [['granted_fighting_style_id', 'target_fighting_style_id'], 'shared_fighting_styles', 'fighting_style'],
  [['granted_spell_id', 'target_spell_id'], 'shared_spells', 'spell'],
  [['granted_item_id', 'target_item_id'], 'shared_items', 'item']
];

export const OPTION_TARGETS = [
  [['shared_feature_id'], 'shared_features'],
  [['shared_fighting_style_id'], 'shared_fighting_styles'],
  [['shared_feat_id'], 'shared_feats'],
  [['shared_spell_id'], 'shared_spells'],
  [['shared_subclass_id'], 'shared_subclasses'],
  [['shared_species_variant_id'], 'shared_species_variants'],
  [['shared_item_id'], 'shared_items'],
  [['shared_creature_id'], 'shared_creatures']
];

export const ORIGINS = [
  [['shared_class_id', 'source_class_id'], 'shared_classes', 'Classe'],
  [['shared_subclass_id', 'source_subclass_id'], 'shared_subclasses', 'Sottoclasse'],
  [['shared_species_id', 'source_species_id'], 'shared_species', 'Specie'],
  [['shared_species_variant_id', 'source_species_variant_id'], 'shared_species_variants', 'Variante di specie'],
  [['shared_background_id', 'source_background_id'], 'shared_backgrounds', 'Background'],
  [['shared_feat_id', 'source_feat_id'], 'shared_feats', 'Talento'],
  [['shared_fighting_style_id', 'source_fighting_style_id'], 'shared_fighting_styles', 'Stile di combattimento'],
  [['parent_feature_id', 'source_feature_id'], 'shared_features', 'Privilegio']
];
