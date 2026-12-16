import { describe, expect, it } from 'vitest';
import {
  ACTION_REGISTRY,
  SEMANTIC_CATEGORIES,
  actionById,
  createSemanticSegment,
  renderSemanticJournal,
  semanticEntityReferences
} from '../../../../src/app/features/home/shortcuts/journal/domain/journalSemantic.model.js';

const value = (name, id = name) => ({ type: 'text', id, name });
const entity = (id, name, category) => ({ type: 'entity', id, name, category });

describe('semantic journal composer domain', () => {
  it('exposes a broad declarative catalog grouped by category', () => {
    expect(SEMANTIC_CATEGORIES).toHaveLength(15);
    expect(ACTION_REGISTRY.length).toBeGreaterThan(150);
    expect(new Set(ACTION_REGISTRY.map((entry) => entry.id)).size).toBe(ACTION_REGISTRY.length);
  });

  it('renders a deterministic loot sentence with source and quantity', () => {
    const action = ACTION_REGISTRY.find((entry) => entry.category === 'loot' && entry.label === 'Ricevuto');
    const segment = createSemanticSegment(action.id);
    segment.slots.object = [value('una pozione di guarigione')];
    segment.slots.source = [entity('npc:elda', 'Elda', 'characters')];
    segment.slots.quantity = [value('2')];

    expect(renderSemanticJournal([segment]).generatedText)
      .toBe('Abbiamo ricevuto una pozione di guarigione da Elda (2).');
  });

  it('chains multiple events using the selected connector', () => {
    const first = createSemanticSegment(ACTION_REGISTRY.find((entry) => entry.category === 'place' && entry.label === 'Arrivati a').id);
    first.slots.destination = [entity('place:never', 'Neverwinter', 'places')];
    const second = createSemanticSegment(ACTION_REGISTRY.find((entry) => entry.category === 'clue' && entry.label === 'Scoperto').id, 'E poi');
    second.slots.object = [value('un passaggio segreto')];

    expect(renderSemanticJournal([first, second]).generatedText)
      .toBe('Siamo arrivati a Neverwinter E poi abbiamo scoperto un passaggio segreto.');
  });

  it('keeps entity references unique and supports a corrected final text', () => {
    const segment = createSemanticSegment(actionById('npc:incontrato').id);
    segment.slots.object = [entity('npc:elda', 'Elda', 'characters'), entity('npc:elda', 'Elda', 'characters')];
    const rendered = renderSemanticJournal([segment], { customText: 'Abbiamo incontrato Elda alla locanda.' });

    expect(rendered.finalText).toBe('Abbiamo incontrato Elda alla locanda.');
    expect(semanticEntityReferences([segment])).toEqual([
      expect.objectContaining({ local_id: 'npc:elda', name: 'Elda', category: 'characters' })
    ]);
  });
});
