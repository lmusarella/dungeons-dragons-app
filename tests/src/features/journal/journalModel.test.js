import { describe, expect, it } from 'vitest';
import {
  BUILTIN_JOURNAL_TEMPLATES,
  buildTemplateEvent,
  filterJournalEvents,
  normalizeJournalEvent
} from '../../../../src/app/features/home/shortcuts/journal/domain/journal.model.js';

describe('campaign journal domain', () => {
  it('preserves legacy notes while adding structured defaults', () => {
    const event = normalizeJournalEvent({ id: 'old-1', title: 'Vecchio appunto', content: 'Testo', entry_date: '2026-01-02', session_no: 4 });
    expect(event.local_id).toBe('remote:old-1');
    expect(event.remote_id).toBe('old-1');
    expect(event.category).toBe('note');
    expect(event.content).toBe('Testo');
  });

  it('builds a three-second event with structured template references', () => {
    const template = BUILTIN_JOURNAL_TEMPLATES.find((entry) => entry.key === 'npc-met');
    const event = buildTemplateEvent({
      template,
      character: { id: 'c1', user_id: 'u1' },
      session: { local_id: 's1', session_no: 3 },
      extra: 'Eldrin alla taverna.'
    });
    expect(event.category).toBe('npc');
    expect(event.session_no).toBe(3);
    expect(event.content).toContain('Eldrin alla taverna.');
    expect(event.structured_data.template_key).toBe('npc-met');
  });

  it('filters current session and campaign knowledge views', () => {
    const events = [
      normalizeJournalEvent({ id: '1', session_no: 1, category: 'npc', content: 'Eldrin' }),
      normalizeJournalEvent({ id: '2', session_no: 2, category: 'quest', content: 'Miniera' })
    ];
    expect(filterJournalEvents(events, { tab: 'current', sessionNo: 2 })).toHaveLength(1);
    expect(filterJournalEvents(events, { tab: 'characters', sessionNo: 2 })).toHaveLength(1);
    expect(filterJournalEvents(events, { tab: 'history', query: 'miniera' })).toHaveLength(1);
  });
});
