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

describe('src/app/features/home/shortcuts/inventory/inventoryApi.js', () => {
  it('mantiene una facade pubblica e isola Supabase nel repository', () => {
    const source = readFileSync('src/app/features/home/shortcuts/inventory/inventoryApi.js', 'utf8');
    const repository = readFileSync('src/app/features/home/shortcuts/inventory/services/inventory.repository.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports).toHaveLength(0);
    expect(source).toContain("from './services/inventory.repository.js'");
    expect(source).not.toContain('supabase');
    expect(repository).toContain('client = supabase');
    expect(repository).toContain(".from('items')");
  });
});
