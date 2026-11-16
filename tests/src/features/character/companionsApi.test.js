import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('src/features/character/companionsApi.js', () => {
  it('mantiene la facade legacy sul repository di familiars', () => {
    const facade = readFileSync('src/features/character/companionsApi.js', 'utf8');
    const repository = readFileSync('src/features/familiars/data/familiars.repository.js', 'utf8');
    expect(facade).toContain('fetchCompanions');
    expect(facade).toContain('createCompanion');
    expect(facade).toContain('updateCompanion');
    expect(facade).toContain('deleteCompanion');
    expect(facade).toContain("../familiars/data/familiars.repository.js");
    expect(repository).toContain("const COMPANIONS_TABLE = 'character_companions'");
  });
});
