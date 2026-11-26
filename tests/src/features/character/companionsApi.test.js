import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('src/app/features/home/shortcuts/familiars/api.js', () => {
  it('espone il repository locale di familiars', () => {
    const facade = readFileSync('src/app/features/home/shortcuts/familiars/api.js', 'utf8');
    const repository = readFileSync('src/app/features/home/shortcuts/familiars/services/familiars.repository.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/familiars/services/familiars.constants.js', 'utf8');
    expect(facade).toContain('fetchCompanions');
    expect(facade).toContain('createCompanion');
    expect(facade).toContain('updateCompanion');
    expect(facade).toContain('deleteCompanion');
    expect(facade).toContain("./services/familiars.repository.js");
    expect(repository).toContain("const COMPANIONS_TABLE = 'character_companions'");
  });
});
