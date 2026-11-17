import { describe, expect, it } from 'vitest';
import { mapCharacterSpellRowToSpell, mapSharedSpellToCharacterSpell } from '../../../../../src/features/character/home/flows/spellCastingFlow.js';
import { buildWildShapeAdjustedCharacter } from '../../../../../src/features/character/home/flows/wildShapeFlow.js';
import { getAutomaticSkillRollEffects, resolveRollModeEffects } from '../../../../../src/features/character/home/flows/rollRules.js';

describe('character home flows', () => {
  it('maps shared and assigned spells without losing preparation metadata', () => {
    const shared = mapSharedSpellToCharacterSpell({ id: 'spell-1', name: 'Luce', level: 0 }, { prepState: 'always' });
    const assigned = mapCharacterSpellRowToSpell({
      id: 'assignment-1',
      prep_state: 'prepared',
      shared_spell_id: 'spell-1',
      shared_spell: { name: 'Luce', level: 0 }
    });
    expect(shared).toMatchObject({ shared_spell_id: 'spell-1', kind: 'cantrip', prep_state: 'always' });
    expect(assigned).toMatchObject({ id: 'assignment-1', kind: 'cantrip', prep_state: 'prepared' });
  });

  it('applies the active wild shape physical scores to the sheet projection', () => {
    const character = { data: { abilities: { str: 8, dex: 10, con: 12, int: 16 }, wild_shape_enabled: true, wild_shape: { active_companion_id: 'wolf' } } };
    const companions = [{
      id: 'wolf',
      stat_block: { abilities: { str: 14, dex: 15, con: 13 }, speeds: { walk: 12 }, hp: { max: 11 } }
    }];
    const adjusted = buildWildShapeAdjustedCharacter(character, companions);
    expect(adjusted.data.abilities).toMatchObject({ str: 14, dex: 15, con: 13, int: 16 });
    expect(adjusted.data.speed).toBe(12);
  });

  it('combines automatic roll effects while preserving cancellation', () => {
    const effects = getAutomaticSkillRollEffects(
      { data: { conditions: ['avvelenato'] } },
      [{ category: 'armor', armor_type: 'heavy', equipable: true, equip_slots: ['torso'] }],
      { key: 'stealth' }
    );
    expect(effects).toHaveLength(2);
    expect(resolveRollModeEffects([...effects, { mode: 'advantage', reason: 'Aiuto.' }])).toMatchObject({
      rollMode: null
    });
  });
});
