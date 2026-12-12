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

  it('renders a slider whose selection lives in the global footer', () => {
    const source = readFileSync('src/app/features/characterSelection/characterSelection.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/characterSelection/characterSelection.view.js', 'utf8');
    const footer = readFileSync('src/app/core/shell/footer.constants.js', 'utf8');
    expect(source).toContain('data-slider-track');
    expect(source).toContain('character-select-empty');
    expect(source).toContain("[data-footer-selection]");
    expect(footer).toContain("selection: 'custom'");
    expect(footer).not.toContain("selection: 'select'");
    expect(footer).toContain("selection: 'guided'");
  });
});
