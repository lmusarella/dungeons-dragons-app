export const attackRollEffects = {
  advantage: ['invisibile'],
  disadvantage: ['accecato', 'avvelenato', 'intralciato', 'prono', 'spaventato']
};

export const savingThrowEffects = {
  disadvantage: { dex: ['intralciato'] },
  autoFail: {
    str: ['paralizzato', 'privo_di_sensi', 'stordito'],
    dex: ['paralizzato', 'privo_di_sensi', 'stordito']
  }
};

export const rollAdjustmentSourceOptions = [
  { value: '', label: 'Seleziona fonte' },
  { value: 'situational', label: 'Situazionale' },
  { value: 'effect', label: 'Effetto temporaneo' },
  { value: 'condition', label: 'Condizione' },
  { value: 'armor', label: 'Armatura' },
  { value: 'racial', label: 'Abilità razziale' },
  { value: 'class', label: 'Privilegio di classe' },
  { value: 'spell', label: 'Incantesimo' },
  { value: 'item', label: 'Oggetto magico/equipaggiamento' },
  { value: 'other', label: 'Altro' }
];

export const WILD_SHAPE_KINDS = new Set(['familiar', 'summon', 'transformation', 'animal']);
