import { describe, expect, it } from 'vitest';
import {
  canEditContext,
  filterContextEntities,
  normalizeContextEntity,
  semanticContextCategories
} from '../../../../src/app/features/home/shortcuts/journal/domain/context.model.js';

describe('journal context registry model', () => {
  it('keeps entity enrichment optional and normalizes the minimum name/category record', () => {
    const entity = normalizeContextEntity({ name: 'Neverwinter', category: 'places' });
    expect(entity.name).toBe('Neverwinter');
    expect(entity.category).toBe('places');
    expect(entity.attributes).toEqual({});
    expect(entity.is_archived).toBe(false);
  });

  it('filters archived records and prioritizes favorite entities', () => {
    const result = filterContextEntities([
      { name: 'Bryn', category: 'characters', is_archived: false, is_favorite: false },
      { name: 'Aelar', category: 'characters', is_archived: false, is_favorite: true },
      { name: 'Vecchio nome', category: 'characters', is_archived: true, is_favorite: true }
    ], { category: 'characters' });
    expect(result.map((entry) => entry.name)).toEqual(['Aelar', 'Bryn']);
  });

  it('uses the three fixed roles and semantic suggestions without blocking free text', () => {
    expect(canEditContext('owner')).toBe(true);
    expect(canEditContext('editor')).toBe(true);
    expect(canEditContext('viewer')).toBe(false);
    expect(semanticContextCategories('place-arrived')).toEqual(['places']);
    expect(semanticContextCategories('npc-talked')).toEqual(['characters', 'party']);
  });
});
