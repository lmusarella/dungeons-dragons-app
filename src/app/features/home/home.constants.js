import { conditionList } from '../../shared/constants/character.js';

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

export const conditionLabels = Object.fromEntries(conditionList.map(({ key, label }) => [key, label]));

export const ROLL_ADJUSTMENT_MODE_OPTIONS = [
  { value: '', label: 'Nessuno' },
  { value: 'advantage', label: 'Vantaggio' },
  { value: 'disadvantage', label: 'Svantaggio' }
];

export const CHARACTER_CHILD_TABLES = ['character_spells', 'character_companions', 'resources', 'items', 'money_transactions', 'wallets', 'journal_session_files'];

export const IGNORABLE_CODES = ['42P01', 'PGRST205', '42703', 'PGRST204'];

export const SHARED_SPELLS_TABLE = 'shared_spells';

export const CHARACTER_SPELLS_TABLE = 'character_spells';
