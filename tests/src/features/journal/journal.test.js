import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readJournalStyles } from '../../../helpers/styles.js';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/features/home/shortcuts/journal/journal.controller.js', () => {
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/features/home/shortcuts/journal/journal.controller.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('renders the refined journal hierarchy without replacing its backgrounds', () => {
    const source = readFileSync('src/app/features/home/shortcuts/journal/journal.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/journal/journal.view.js', 'utf8');
    const styles = readJournalStyles();
    const refinement = [
      styles.match(/\.journal-hero-card--refined\s*\{[^}]*\}/s)?.[0] || '',
      styles.match(/\.journal-section-card--refined\s*\{[^}]*\}/s)?.[0] || ''
    ].join('\n');

    expect(source).toContain('journal-hero-card--refined');
    expect(source).toContain('journal-section-card--refined');
    expect(source).toContain('journal-entry-card__marker');
    expect(styles).toContain('.journal-entry-card--entry:hover');
    expect(refinement).toContain('.journal-hero-card--refined');
    expect(refinement).toContain('.journal-section-card--refined');
    expect(refinement).not.toMatch(/background(?:-image|-color)?\s*:/);
  });
});
