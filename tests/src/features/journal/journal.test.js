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

  it('renders the journal as home-style notes and document panels', () => {
    const source = readFileSync('src/app/features/home/shortcuts/journal/journal.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/journal/journal.view.js', 'utf8');
    const styles = readJournalStyles();

    expect(source).not.toContain('journal-workspace-header');
    expect(source).not.toContain('journal-hero-card--refined');
    expect(source).toContain('concept-panel journal-section-card journal-section-card--entries');
    expect(source).toContain('<h2>Appunti</h2>');
    expect(source).toContain('<h2>Documentale</h2>');
    expect(source).not.toContain('formatFileSize');
    expect(source).not.toContain('data-preview-file="${file.id}">Apri');
    expect(source).toContain('journal-entry-card__marker');
    expect(styles).toContain('.journal-entry-card--entry:hover');
    expect(styles).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(styles).toContain('.app-journal__host.sheet-journal-host { border: 0;');
  });
});
