export const ABILITY_FILTER_OPTIONS = [
  ['str', 'FOR'], ['dex', 'DES'], ['con', 'COS'], ['int', 'INT'], ['wis', 'SAG'], ['cha', 'CAR']
];

export const actionFilters = ['Azione', 'Azione Bonus', 'Reazione', 'Azione Gratuita'];

export const modifierConfigurations = {
  skills: {
    title: 'Modificatore tiri abilità',
    description: 'Questo valore viene sommato a tutte le prove di abilità, comprese quelle speciali.',
    successMessage: 'Modificatore tiri abilità aggiornato',
    fields: [{ key: 'skill_check_bonus', label: 'Bonus generale tiri abilità' }]
  },
  savingThrows: {
    title: 'Modificatore tiri salvezza',
    description: 'Questo valore viene sommato a tutti i tiri salvezza del personaggio.',
    successMessage: 'Modificatore tiri salvezza aggiornato',
    fields: [{ key: 'saving_throw_bonus', label: 'Bonus generale tiri salvezza' }]
  },
  spells: {
    title: 'Modificatori incantesimi',
    description: 'I due valori vengono sommati alla CD salvezza degli incantesimi e al tiro per colpire degli incantesimi (TC).',
    successMessage: 'Modificatori incantesimi aggiornati',
    fields: [
      { key: 'spell_dc_bonus', label: 'Modificatore alla CD incantesimi' },
      { key: 'spell_attack_bonus', label: 'Modificatore al TC incantesimi' }
    ]
  },
  damage: {
    title: 'Bonus generali ai danni',
    description: 'I due valori vengono applicati automaticamente ai danni degli attacchi in mischia o a distanza.',
    successMessage: 'Bonus generali ai danni aggiornati',
    fields: [
      { key: 'damage_bonus_melee', label: 'Bonus danni in mischia', legacyKey: 'damage_bonus' },
      { key: 'damage_bonus_ranged', label: 'Bonus danni a distanza', legacyKey: 'damage_bonus' }
    ]
  }
};
