import { describe, expect, it, vi } from 'vitest';
import { createItemLibraryRepository } from '../../../../src/app/features/library/services/itemLibrary.repository.js';

describe('item library repository', () => {
  it('incapsula filtri, ordinamento e paginazione Supabase', async () => {
    const request = {
      select: vi.fn(() => request), order: vi.fn(() => request), range: vi.fn(() => request),
      ilike: vi.fn(() => request), in: vi.fn(() => request), eq: vi.fn(() => request),
      then: (resolve) => resolve({ data: [{ id: 'x' }], count: 1, error: null })
    };
    const from = vi.fn(() => request);
    const repository = createItemLibraryRepository({ from });
    await expect(repository.search({ query: 'tor', categories: ['gear'], rulesVersion: '2014', from: 10, to: 19 }))
      .resolves.toEqual({ rows: [{ id: 'x' }], count: 1 });
    expect(from).toHaveBeenCalledWith('shared_items');
    expect(request.ilike).toHaveBeenCalledWith('name', '%tor%');
    expect(request.in).toHaveBeenCalledWith('category', ['gear']);
    expect(request.eq).toHaveBeenCalledWith('rules_version', '2014');
  });
});
