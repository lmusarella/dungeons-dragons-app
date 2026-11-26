import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/features/home/services/character.repository.js', () => {
  it('espone direttamente il contratto del repository principale', () => {
    const repository = readFileSync('src/app/features/home/services/character.repository.js', 'utf8');
    expect(repository).toContain('supabase');
    expect(extractNamedExports(repository)).toContain('fetchCharacters');
    expect(extractNamedExports(repository)).toContain('deleteCharacterCascade');
  });
});
