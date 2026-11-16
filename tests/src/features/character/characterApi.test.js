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

describe('src/features/character/characterApi.js', () => {
  it('mantiene una facade stabile sul repository principale', () => {
    const facade = readFileSync('src/features/character/characterApi.js', 'utf8');
    const repository = readFileSync('src/features/character/data/character.repository.js', 'utf8');
    expect(facade).toContain("./data/character.repository.js");
    expect(facade).not.toContain('supabase');
    expect(extractNamedExports(repository)).toContain('fetchCharacters');
    expect(extractNamedExports(repository)).toContain('deleteCharacterCascade');
  });
});
