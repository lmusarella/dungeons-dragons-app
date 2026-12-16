import { describe, expect, it } from 'vitest';
import {
  BUILTIN_JOURNAL_TEMPLATES,
  buildTemplateEvent,
  composeGuidedJournalSentence,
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
    expect(normalizeJournalEvent({ category: 'dmpc' }).category).toBe('npc');
    expect(normalizeJournalEvent({ category: 'voice' }).category).toBe('note');
  });

  it('builds a three-second event with structured template references', () => {
    const template = BUILTIN_JOURNAL_TEMPLATES.find((entry) => entry.key === 'npc-met');
    const event = buildTemplateEvent({
      template,
      character: { id: 'c1', user_id: 'u1' },
      session: { local_id: 's1', session_no: 3 },
      extra: 'alla taverna.',
      context: { local_id: 'ctx1', remote_id: 'ctx-remote' },
      entities: [{ local_id: 'npc1', remote_id: 'npc-remote', name: 'Eldrin', category: 'characters' }],
      relatedEvent: { local_id: 'quest1', title: 'La miniera perduta', category: 'quest' }
    });
    expect(event.category).toBe('npc');
    expect(event.session_no).toBe(3);
    expect(event.content).toContain('Eldrin alla taverna.');
    expect(event.structured_data.template_key).toBe('npc-met');
    expect(event.context_id).toBe('ctx-remote');
    expect(event.structured_data.entity_references[0]).toMatchObject({ name: 'Eldrin', category: 'characters' });
    expect(event.structured_data.related_event).toMatchObject({ local_id: 'quest1', title: 'La miniera perduta' });
  });

  it('filters current session and campaign knowledge views', () => {
    const events = [
      normalizeJournalEvent({ id: '1', session_no: 1, category: 'npc', content: 'Eldrin' }),
      normalizeJournalEvent({ id: '2', session_no: 2, category: 'quest', content: 'Miniera' })
    ];
    expect(filterJournalEvents(events, { tab: 'current', sessionNo: 2 })).toHaveLength(1);
    expect(filterJournalEvents(events, { tab: 'history', category: 'npc' })).toHaveLength(1);
    expect(filterJournalEvents(events, { tab: 'history', query: 'miniera' })).toHaveLength(1);
    expect(filterJournalEvents(events, { tab: 'history', category: 'quest' })).toHaveLength(1);
  });

  it('composes a readable guided note from classic journal questions', () => {
    const template = BUILTIN_JOURNAL_TEMPLATES.find((entry) => entry.key === 'npc-met');
    const sentence = composeGuidedJournalSentence({
      template,
      entities: [
        { name: 'Eldrin', category: 'characters' },
        { name: 'Taverna del Grifone', category: 'places' }
      ],
      when: 'session',
      reason: 'conosce la strada per la miniera',
      detail: 'Ha chiesto di mantenere il segreto'
    });
    expect(sentence).toContain('Sono coinvolti Eldrin.');
    expect(sentence).toContain('Taverna del Grifone.');
    expect(sentence).toContain('durante questa sessione.');
    expect(sentence).toContain('È importante perché conosce la strada per la miniera.');
    expect(sentence).toContain('Ha chiesto di mantenere il segreto.');
  });

  it('persists semantic actions together with generated and corrected text', () => {
    const template = { key: 'loot:ricevuto', label: 'Ricevuto', category: 'loot', sentence: '' };
    const semantic = {
      version: 1,
      actions: [{ id: 'segment:1', actionId: 'loot:ricevuto', connector: 'E poi', slots: {} }],
      generated_text: 'Abbiamo ricevuto una pozione.',
      custom_text: 'Abbiamo ricevuto due pozioni.',
      entity_references: [{ local_id: 'npc1', remote_id: null, name: 'Elda', category: 'characters' }]
    };
    const event = buildTemplateEvent({
      template,
      character: { id: 'c1', user_id: 'u1' },
      session: { local_id: 's1', session_no: 2 },
      semantic
    });

    expect(event.content).toBe(semantic.custom_text);
    expect(event.source).toBe('semantic-composer');
    expect(event.structured_data).toMatchObject({
      semantic_version: 1,
      actions: semantic.actions,
      generated_text: semantic.generated_text,
      custom_text: semantic.custom_text,
      entity_references: semantic.entity_references
    });
  });
});
