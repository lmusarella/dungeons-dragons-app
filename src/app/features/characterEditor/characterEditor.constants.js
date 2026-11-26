import { rollAdjustmentSourceOptions } from '../home/home.constants.js';

export const DRAWER_ROLL_ADJUSTMENT_SOURCE_OPTIONS = rollAdjustmentSourceOptions.map((option) =>
  option.value === 'item' ? { ...option, label: 'Oggetto o equipaggiamento' } : option
);

export const CHARACTER_EDITOR_FIELD_HINTS = {
  name: 'Nome del personaggio mostrato in scheda.',
  race: 'Razza o origine del personaggio.',
  class_name: 'Classe principale del personaggio.',
  level: 'Livello attuale usato per progressione e risorse.',
  hp_current: 'Punti ferita correnti.',
  hp_max: 'Punti ferita massimi.',
  hp_temp: 'Punti ferita temporanei attivi.',
  ac: 'Classe armatura totale.',
  initiative: 'Bonus iniziativa ai tiri di iniziativa.',
  proficiency_bonus: 'Bonus competenza globale.',
  skill_check_bonus: 'Modificatore aggiunto a tutte le prove di abilità.',
  saving_throw_bonus: 'Modificatore aggiunto a tutti i tiri salvezza.',
  extra_attacks: 'Numero di attacchi extra disponibili.',
  damage_bonus_melee: 'Bonus fisso ai danni in mischia.',
  damage_bonus_ranged: 'Bonus fisso ai danni a distanza.'
};
