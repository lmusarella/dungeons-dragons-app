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
    const source = [
      'src/app/features/home/shortcuts/journal/journalTimeline.controller.js',
      'src/app/features/home/shortcuts/journal/journalTimeline.view.js',
      'src/app/features/home/shortcuts/journal/application/journal.service.js',
      'src/app/features/home/shortcuts/journal/domain/journal.model.js',
      'src/app/features/home/shortcuts/journal/domain/journalSemantic.model.js',
      'src/app/features/home/shortcuts/journal/journalComposer.controller.js'
    ].map((file) => readFileSync(file, 'utf8')).join('\n');
    const styles = readJournalStyles();

    expect(source).not.toContain('journal-workspace-header');
    expect(source).not.toContain('journal-hero-card--refined');
    expect(source).toContain('concept-panel journal-section-card journal-section-card--entries');
    expect(source).toContain('Sessione corrente');
    expect(source).toContain('<h2>Documentale</h2>');
    expect(source).toContain('journal-shortcut-wizard');
    expect(source).toContain('data-open-journal-wizard');
    expect(source).toContain('journal-timeline-event__icon');
    expect(source).toContain('concept-section-link concept-health-edit');
    expect(source).not.toContain('journal-header-action');
    expect(source).toContain('journal-timeline-event__session');
    expect(source).toContain("['context', 'Contesto']");
    expect(source).not.toContain("['characters', 'Personaggi']");
    expect(source).not.toContain("['quests', 'Missioni']");
    expect(source).not.toContain("['places', 'Luoghi']");
    expect(source).not.toContain("['clues', 'Indizi']");
    expect(source).toContain('journal-context-panel');
    expect(source).toContain('data-context-suggestion');
    expect(source).toContain('data-manage-context');
    expect(source).toContain('data-delete-context');
    expect(source).toContain('Modifica contesto');
    expect(source).not.toContain("title: 'Operazione'");
    expect(source).not.toContain('delete_requested');
    expect(source).not.toContain('data-manage-context-members');
    expect(source).not.toContain('data-new-context>');
    expect(source).not.toContain('data-edit-context>');
    expect(source).toContain('journal-context-workspace');
    expect(source).toContain('data-open-context-picker');
    expect(source).toContain('journal-context-slider__track');
    expect(source).toContain('journal-context-slide__cover');
    expect(source).toContain('data-select-context-user');
    expect(source).toContain('member_assignments');
    expect(source).not.toContain('<button class="cb__primary" type="button" data-open-context-picker>Associa contesto</button>');
    expect(source).not.toContain('<small>Contesto in uso</small>');
    expect(source).toContain('Crea da zero');
    expect(source).toContain('setFooterJournalTools');
    expect(source).toContain("label: 'Annota evento'");
    expect(source).toContain("const syncJournalFooter = () => setFooterJournalTools([{");
    expect(source).not.toContain('data-context-picker-search');
    expect(source).toContain('data-new-context-entity');
    expect(source).toContain("submitLabel: 'Salva entità'");
    expect(source).toContain("{ title: 'Tipo', description: 'Scegli l’entità'");
    expect(source).toContain('attribute_atmosphere');
    expect(source).toContain('attribute_goal');
    expect(source).not.toContain('Contesti disponibili');
    expect(source).not.toContain('Cerca e seleziona il contesto');
    expect(source).not.toContain("['attachments', 'Allegati']");
    expect(source).toContain('journal-files-panel--compact');
    expect(source).toContain('journal-memory-panel');
    expect(source).not.toContain('data-save-context-selection');
    expect(source).not.toContain("name: 'campaign_name'");
    expect(source).toContain('journal-session-accordion');
    expect(source).toContain('groupBySession: activeTab === \'history\'');
    expect(source).toContain('container._journalEvents?.abort()');
    expect(source).toContain('showShortcutLoader');
    expect(source).toContain('Che cosa è successo?');
    expect(source).toContain('openJournalComposer');
    expect(source).toContain('semantic-composer');
    expect(source).toContain('data-semantic-add');
    expect(source).toContain('data-related-mission');
    expect(source).not.toContain("{ key: 'dmpc'");
    expect(source).not.toContain("{ key: 'attachment'");
    expect(source).not.toContain("{ key: 'voice'");
    expect(source).toContain('data-memory-event');
    expect(source).not.toContain('<span>Aggiungi</span><b aria-hidden="true">＋</b></button></header>\n          <p>Eventi fissati');
    expect(source).toContain("name: 'campaign_date'");
    expect(source).toContain('campaign_start_date');
    expect(source).toContain('campaign_end_date');
    expect(source).toContain('Nessuna descrizione');
    expect(source).toContain('data-edit-file');
    expect(source).toContain('data-delete-file');
    expect(source).toContain('updateSessionFile');
    expect(source).toContain('deleteSessionFile');
    expect(styles).toContain('.journal-campaign-workspace');
    expect(styles).toContain('.journal-event-action');
    expect(styles).toContain('.journal-memory-chip');
    expect(styles).toContain('.journal-file-card__actions');
    expect(styles).toContain('.journal-context-layout');
    expect(styles).toContain('.journal-context-suggestion.is-selected');
    expect(styles).toContain('.journal-session-accordion');
    expect(styles).toContain('.journal-context-type-picker');
    expect(styles).toContain('.journal-context-management');
    expect(styles).toContain('.journal-context-filterbar');
    expect(styles).toContain('.journal-shortcut-wizard');
    expect(styles).toContain('.journal-semantic-layout');
    expect(styles).toContain('.journal-guided-card');
    expect(styles).toContain('.journal-context-slider__track');
    expect(styles).toContain('.journal-context-user-results');
    expect(styles).toContain('.journal-context-profile__menu');
    expect(styles).toMatch(/\.journal-selected-context\.journal-context-layout\s*\{[^}]*padding:\s*0;[^}]*border:\s*0;[^}]*background:\s*transparent;/);
    expect(styles).toContain('.journal-context-entity-details');
    expect(styles).toContain('.journal-context-entity-list { height: 100%');
    expect(styles).toContain('.journal-context-panel > .shortcut-context-loader');
    expect(styles).toMatch(/\.journal-context-panel\s*\{[\s\S]*?grid-template-rows:\s*minmax\(0, 1fr\);/);
    expect(styles).toContain('grid-template-columns: minmax(0, 1fr) 290px');
    expect(styles).toContain('.app-journal__host.sheet-journal-host { border: 0;');
  });
});
