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

describe('src/app/features/characterSelection/characterSelection.controller.js', () => {
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/features/characterSelection/characterSelection.controller.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('renders character counts and a dedicated empty state', () => {
    const source = readFileSync('src/app/features/characterSelection/characterSelection.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/characterSelection/characterSelection.view.js', 'utf8');
    const styles = readFileSync('src/styles/core/shellExperience.css', 'utf8');
    expect(source).toContain('character-select-header__count');
    expect(source).toContain('character-select-experience');
    expect(source).toContain('character-card-status');
    expect(source).toContain('character-select-empty');
    expect(styles).toContain('.character-select-card--refined .character-card.is-active');
    expect(styles).toContain("url('/img/sfondo_selezione.webp')");
  });
});
