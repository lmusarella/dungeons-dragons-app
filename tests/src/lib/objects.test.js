import { describe, expect, it } from 'vitest';
import { firstPresent } from '../../../src/app/shared/utils/objects.js';

describe('firstPresent', () => {
  it('restituisce il primo valore non vuoto preservando zero e false', () => {
    const source = { empty: '', missing: null, zero: 0, disabled: false };
    expect(firstPresent(source, 'empty', 'missing', 'zero', 'disabled')).toBe(0);
    expect(firstPresent(source, 'empty', 'missing', 'disabled')).toBe(false);
  });
});
