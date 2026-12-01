export const COIN_VALUES = { cp: 1, sp: 10, gp: 100, pp: 1000 };

export const COIN_LABELS = { cp: 'Rame', sp: 'Argento', gp: 'Oro', pp: 'Platino' };

export const COIN_LONG_LABELS = {
  cp: 'monete di rame',
  sp: "monete d'argento",
  gp: "monete d'oro",
  pp: 'monete di platino'
};

export const COIN_DENOMINATIONS = [
  { key: 'gp', factor: 100, name: 'oro', icon: 'moneta_oro.png' },
  { key: 'sp', factor: 10, name: 'argento', icon: 'moneta_argento.png' },
  { key: 'cp', factor: 1, name: 'rame', icon: 'moneta_rame.png' }
];

export const ITEM_VALUE_DENOMINATIONS = [
  { key: 'gp', factor: 100, name: 'oro', singular: "moneta d'oro", plural: "monete d'oro", icon: 'moneta_oro.png' },
  { key: 'sp', factor: 10, name: 'argento', singular: "moneta d'argento", plural: "monete d'argento", icon: 'moneta_argento.png' },
  { key: 'cp', factor: 1, name: 'rame', singular: 'moneta di rame', plural: 'monete di rame', icon: 'moneta_rame.png' }
];

export const COIN_KEYS = ['pp', 'gp', 'sp', 'cp'];

export const LEGACY_COIN_VALUES = {
  ...COIN_VALUES,
  mr: COIN_VALUES.cp,
  ma: COIN_VALUES.sp,
  mo: COIN_VALUES.gp,
  mp: COIN_VALUES.pp
};
