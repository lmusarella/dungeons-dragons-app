import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('familiars repository', () => {
  it('espone il repository locale di familiars', () => {
    const repository = readFileSync('src/app/features/home/shortcuts/familiars/services/familiars.repository.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/familiars/familiars.constants.js', 'utf8');
    expect(repository).toContain('fetchCompanions');
    expect(repository).toContain('createCompanion');
    expect(repository).toContain('updateCompanion');
    expect(repository).toContain('deleteCompanion');
    expect(repository).toContain("COMPANIONS_TABLE = 'character_companions'");
  });
});
