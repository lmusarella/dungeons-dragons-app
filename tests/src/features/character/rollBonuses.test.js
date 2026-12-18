import { describe, expect, it } from 'vitest';
import { buildSkillRollOptions } from '../../../../src/app/features/home/shortcuts/skills/skills.model.js';
import { buildSavingThrowRollOptions } from '../../../../src/app/features/home/shortcuts/savingThrows/savingThrows.model.js';

describe('bonus fissi dei singoli tiri', () => {
  const character = {
    id: 'hero',
    data: {
      abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
      proficiency_bonus: 2,
      skills: { acrobatics: true },
      saving_throws: { con: true },
      skill_check_bonus: 1,
      saving_throw_bonus: 1,
      skill_roll_bonuses: { acrobatics: 3 },
      saving_throw_roll_bonuses: { con: 2 }
    }
  };

  it('somma il bonus specifico a caratteristica, competenza e bonus generale', () => {
    expect(buildSkillRollOptions(character).find((entry) => entry.value === 'acrobatics')?.modifier).toBe(8);
    expect(buildSavingThrowRollOptions(character).find((entry) => entry.value === 'con')?.modifier).toBe(7);
  });
});
