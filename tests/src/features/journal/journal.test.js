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
    const source = readFileSync('src/app/features/home/shortcuts/journal/journalTimeline.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/journal/journalTimeline.view.js', 'utf8');
    const styles = readJournalStyles();

    expect(source).not.toContain('journal-workspace-header');
    expect(source).not.toContain('journal-hero-card--refined');
    expect(source).toContain('concept-panel journal-section-card journal-section-card--entries');
    expect(source).toContain('Sessione corrente');
    expect(source).toContain('<h2>Documentale</h2>');
    expect(source).toContain('journal-quick-categories');
    expect(source).toContain('data-save-quick-event');
    expect(source).toContain('journal-timeline-event__icon');
    expect(source).toContain('concept-section-link concept-health-edit');
    expect(source).not.toContain('journal-header-action');
    expect(source).toContain('journal-timeline-event__session');
    expect(source).toContain('data-memory-event');
    expect(source).toContain('Nessuna descrizione');
    expect(source).toContain('data-edit-file');
    expect(source).toContain('data-delete-file');
    expect(source).toContain('updateSessionFile');
    expect(source).toContain('deleteSessionFile');
    expect(styles).toContain('.journal-campaign-workspace');
    expect(styles).toContain('.journal-event-action');
    expect(styles).toContain('.journal-memory-chip');
    expect(styles).toContain('.journal-file-card__actions');
    expect(styles).toContain('grid-template-columns: minmax(0, 1.85fr) minmax(310px, 1fr)');
    expect(styles).toContain('.app-journal__host.sheet-journal-host { border: 0;');
  });
});
