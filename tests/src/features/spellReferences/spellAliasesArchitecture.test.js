import { describe, expect, it, vi } from 'vitest';
import { createSpellAliasesRepository } from '../../../../src/app/features/spellReferences/services/spellAliases.repository.js';

describe('spell aliases repository', () => {
  it('pagina le sorgenti e centralizza le RPC', async () => {
    const pages = [[{ id: 1 }, { id: 2 }], [{ id: 3 }]];
    const range = vi.fn(async () => ({ data: pages.shift(), error: null }));
    const from = vi.fn(() => ({ select: () => ({ order: () => ({ range }) }) }));
    const rpc = vi.fn(async () => ({ data: { ok: true }, error: null }));
    const repository = createSpellAliasesRepository({ from, rpc }, { pageSize: 2 });
    await expect(repository.fetchAll('shared_spell_aliases')).resolves.toHaveLength(3);
    await expect(repository.callRpc('admin_save_spell_alias', { key: 'light' })).resolves.toEqual({ ok: true });
    expect(range).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenCalledWith('admin_save_spell_alias', { key: 'light' });
  });
});
