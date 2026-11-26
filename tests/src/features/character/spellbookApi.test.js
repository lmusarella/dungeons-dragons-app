import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/features/home/services/spellbook.repository.js', () => {
  it('defines spellbook API surface', () => {
    const source = readFileSync('src/app/features/home/services/spellbook.repository.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(exports).toEqual([
      'searchSharedSpells',
      'fetchSharedSpellSources',
      'createSharedSpell',
      'createSharedSpells',
      'updateSharedSpell',
      'fetchCharacterSpells',
      'assignSharedSpellToCharacter',
      'updateCharacterSpellAssignment',
      'removeCharacterSpell',
      'removeSharedSpellAndAssignments'
    ]);
  });

  it('paginates shared spells on Supabase before returning results', () => {
    const source = readFileSync('src/app/features/home/services/spellbook.repository.js', 'utf8');
    expect(source).toContain(".select('*', { count: 'exact' })");
    expect(source).toContain('.range(from, to)');
    expect(source).toContain('page: safePage');
    expect(source).toContain('pageSize: safePageSize');
  });
});
