import { describe, expect, it, vi } from 'vitest';
import { createLoadReferenceGroups } from '../../../../src/app/features/itemAliases/application/loadItemAliases.js';
import { createItemAliasCommands } from '../../../../src/app/features/itemAliases/application/itemAliasCommands.js';
import { createSearchItemsForAlias } from '../../../../src/app/features/itemAliases/application/searchAliasItems.js';
import { createItemAliasesRepository } from '../../../../src/app/features/itemAliases/services/itemAliases.repository.js';

describe('itemAliases repository', () => {
  it('pagina le viste e mantiene i dettagli Supabase fuori dai use case', async () => {
    const calls = [];
    const pages = [[{ id: 1 }, { id: 2 }], [{ id: 3 }]];
    const client = {
      from: (table) => ({
        select: (columns) => ({
          range: async (from, to) => {
            calls.push({ table, columns, from, to });
            return { data: pages.shift(), error: null };
          }
        })
      }),
      rpc: vi.fn()
    };
    const repository = createItemAliasesRepository(client, { pageSize: 2, maxPages: 5 });
    await expect(repository.fetchAliases()).resolves.toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(calls).toEqual([
      { table: 'shared_item_aliases', columns: '*', from: 0, to: 1 },
      { table: 'shared_item_aliases', columns: '*', from: 2, to: 3 }
    ]);
  });

  it('propaga gli errori infrastrutturali senza trasformarli in stato UI', async () => {
    const failure = Object.assign(new Error('RLS denied'), { code: '42501' });
    const client = {
      from: () => ({ select: () => ({ range: async () => ({ data: null, error: failure }) }) }),
      rpc: vi.fn()
    };
    const repository = createItemAliasesRepository(client);
    await expect(repository.fetchAliases()).rejects.toBe(failure);
  });
});

describe('itemAliases application', () => {
  it('normalizza i comandi e invalida le cache solo dopo il successo', async () => {
    const repository = {
      saveAlias: vi.fn(async (payload) => payload),
      deleteAlias: vi.fn(), setEntryItem: vi.fn(), clearEntryItem: vi.fn()
    };
    const invalidateCaches = vi.fn();
    const commands = createItemAliasCommands({ repository, invalidateCaches });
    await commands.saveAlias('dnd5eapi', ' Vestments ', 'item-id');
    expect(repository.saveAlias).toHaveBeenCalledWith({ system: 'dnd5eapi', sourceKey: 'vestments', itemId: 'item-id' });
    expect(invalidateCaches).toHaveBeenCalledOnce();

    repository.deleteAlias.mockRejectedValueOnce(new Error('network'));
    await expect(commands.deleteAlias('dnd5eapi', 'vestments')).rejects.toThrow('network');
    expect(invalidateCaches).toHaveBeenCalledOnce();
  });

  it('degrada solo le sorgenti opzionali e conserva gli alias leggibili', async () => {
    const logger = { warn: vi.fn() };
    const repository = {
      fetchStartingEquipmentRows: async () => [],
      fetchBundleRows: async () => { throw new Error('view unavailable'); },
      fetchAliases: async () => [{ source_system: 'dnd5eapi', source_key: 'vestments', shared_item_id: 'item-id' }]
    };
    const load = createLoadReferenceGroups({ repository, logger });
    const result = await load();
    expect(result.aliases).toHaveLength(1);
    expect(result.groups[0]).toMatchObject({ id: 'dnd5eapi|vestments', status: 'linked', itemId: 'item-id' });
    expect(logger.warn).toHaveBeenCalledOnce();
  });

  it('adatta la ricerca condivisa al contratto della feature', async () => {
    const searchItems = vi.fn(async () => ({ items: [{ id: 'torch' }], total: 1 }));
    const search = createSearchItemsForAlias({ searchItems });
    await expect(search('tor')).resolves.toEqual([{ id: 'torch' }]);
    expect(searchItems).toHaveBeenCalledWith({ query: 'tor', pageSize: 15 });
  });
});
