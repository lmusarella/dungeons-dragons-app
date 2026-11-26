import { describe, expect, it } from 'vitest';
import { getActiveWildShape, normalizeCreatureStatBlock } from '../../../../src/app/features/home/displayCharacter/wildShape.controller.js';

describe('character stat blocks', () => {
  it('normalizza una scheda creatura incompleta', () => {
    expect(normalizeCreatureStatBlock({ abilities: { str: 14 }, hp: { max: 8 } })).toMatchObject({
      abilities: { str: 14, dex: 10 },
      hp: { current: 1, max: 8 },
      attacks: []
    });
  });

  it('risolve la forma selvatica attiva e limita i punti ferita al massimo', () => {
    const character = { data: { wild_shape_enabled: true, wild_shape: { active_companion_id: 'wolf', hp_current: 99 } } };
    const companion = { id: 'wolf', stat_block: { hp: { current: 5, max: 11 } } };
    expect(getActiveWildShape(character, [companion])).toMatchObject({ companion, hpCurrent: 11, hpMax: 11 });
  });
});
