import { describe, expect, it } from 'vitest';
import { asiPointsAfterFeats, choiceCountAtLevel, featSlots, featuresComplete, grantsBonusFeat, selectedOptionIds } from '../../../../src/app/features/characterBuilder/characterBuilder.features.js';

describe('character builder features and feats', () => {
  it('counts the picks granted by a choice group up to the character level', () => {
    const group = { options: [{}, {}, {}], progression: [{ level: 1, choices_granted: 1 }, { level: 3, choices_granted: 1 }, { level: 7, choices_granted: 1 }] };
    expect(choiceCountAtLevel(group, 1)).toBe(1);
    expect(choiceCountAtLevel(group, 5)).toBe(2);
    expect(choiceCountAtLevel(group, 20)).toBe(3);
  });

  it('requires every choice group to be filled and flattens the selected options', () => {
    const progression = { choiceGroups: [{ id: 'g1', options: [{}, {}], progression: [{ level: 1, choices_granted: 2 }] }] };
    expect(featuresComplete(progression, { g1: ['a'] }, 1)).toBe(false);
    expect(featuresComplete(progression, { g1: ['a', 'b'] }, 1)).toBe(true);
    expect(selectedOptionIds({ g1: ['a', 'b'], g2: ['c'] })).toEqual(['a', 'b', 'c']);
  });

  it('turns two improvement points into a feat and grants the variant human bonus feat', () => {
    expect(grantsBonusFeat({ species: { name_it: 'Umano' }, variant: { name_it: 'Umano variante' }, version: '2014' })).toBe(true);
    expect(grantsBonusFeat({ species: { name_it: 'Umano' }, variant: null, version: '2014' })).toBe(false);
    expect(grantsBonusFeat({ species: { name_it: 'Umano' }, variant: { name_it: 'Umano variante' }, version: '2024' })).toBe(false);
    expect(featSlots({ asiPoints: 4, bonusFeat: true })).toBe(3);
    expect(asiPointsAfterFeats({ asiPoints: 4, feats: ['a'], bonusFeat: true })).toBe(4);
    expect(asiPointsAfterFeats({ asiPoints: 4, feats: ['a', 'b'], bonusFeat: true })).toBe(2);
    expect(asiPointsAfterFeats({ asiPoints: 2, feats: ['a'], bonusFeat: false })).toBe(0);
  });
});
