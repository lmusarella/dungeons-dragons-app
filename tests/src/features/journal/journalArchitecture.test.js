import { describe, expect, it, vi } from 'vitest';
import { createJournalRepository } from '../../../../src/app/features/home/shortcuts/journal/services/journal.repository.js';
import { createContextRepository } from '../../../../src/app/features/home/shortcuts/journal/services/context.repository.js';
import { readFileSync } from 'node:fs';

describe('journal repository', () => {
  it('non interroga il database quando non ci sono entry id', async () => {
    const from = vi.fn();
    const repository = createJournalRepository({ from, storage: { from: vi.fn() } });
    await expect(repository.fetchEntryTags([])).resolves.toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });

  it('normalizza il percorso degli allegati nel repository storage', async () => {
    const upload = vi.fn(async () => ({ error: null }));
    const storageFrom = vi.fn(() => ({ upload }));
    const repository = createJournalRepository({ storage: { from: storageFrom } }, { now: () => 123 });
    const path = await repository.uploadSessionFile({
      userId: 'u1', characterId: 'c1', file: { name: 'Sessione Uno!.PDF', type: 'application/pdf' }
    });
    expect(path).toBe('u1/c1/123-sessione-uno.pdf');
    expect(storageFrom).toHaveBeenCalledWith('journal-session-files');
  });

  it('uses a versioned Dexie store and a persistent sync outbox', () => {
    const local = readFileSync('src/app/features/home/shortcuts/journal/services/journal.local.repository.js', 'utf8');
    const service = readFileSync('src/app/features/home/shortcuts/journal/application/journal.service.js', 'utf8');
    expect(local).toContain("new Dexie('dnd-campaign-journal')");
    expect(local).toContain("outbox: '++id");
    expect(service).toContain('syncJournalOutbox');
    expect(service).toContain('createRemoteEventCompat');
  });

  it('defines the collaborative context registry as an additive offline-first slice', () => {
    const local = readFileSync('src/app/features/home/shortcuts/journal/services/journal.local.repository.js', 'utf8');
    const service = readFileSync('src/app/features/home/shortcuts/journal/application/context.service.js', 'utf8');
    const migration = readFileSync('db/journal_context_registry.sql', 'utf8');
    const memberDirectory = readFileSync('db/add_context_member_directory.sql', 'utf8');
    expect(local).toContain('database.version(2)');
    expect(local).toContain('contextOutbox');
    expect(service).not.toContain('ensureCharacterContext');
    expect(service).not.toContain('createLocalPersonalContext');
    expect(service).toContain('syncContextOutbox');
    expect(migration).toContain('context_setup_completed');
    expect(migration).toContain('can_read_context');
    expect(migration).toContain("role in ('editor', 'viewer')");
    expect(migration).toContain('journal_event_entities');
    expect(migration).toContain('characters_validate_context');
    expect(migration).toContain('context_relations_validate');
    expect(migration).toContain('new.version := old.version + 1');
    expect(migration).toContain('revoke all on function public.add_context_member_by_email');
    expect(migration).toContain('create_owned_context');
    expect(migration).toContain('security definer');
    expect(memberDirectory).toContain('search_context_users');
    expect(memberDirectory).toContain('set_context_member');
    expect(memberDirectory).toContain("p_role not in ('editor', 'viewer')");
    expect(memberDirectory).toContain('length(normalized_query) < 3');
  });

  it('searches users and assigns each selected context permission through RPCs', async () => {
    const rpc = vi.fn(async (name) => ({
      data: name === 'search_context_users'
        ? [{ user_id: 'u2', email: 'elda@example.test', display_name: 'Elda' }]
        : { context_id: 'ctx1', user_id: 'u2', role: 'viewer' },
      error: null
    }));
    const repository = createContextRepository({ rpc });

    await expect(repository.searchUsers('eld')).resolves.toEqual([
      expect.objectContaining({ user_id: 'u2', display_name: 'Elda' })
    ]);
    await repository.setMember('ctx1', 'u2', 'viewer');

    expect(rpc).toHaveBeenNthCalledWith(1, 'search_context_users', { p_query: 'eld' });
    expect(rpc).toHaveBeenNthCalledWith(2, 'set_context_member', { p_context_id: 'ctx1', p_user_id: 'u2', p_role: 'viewer' });
  });

  it('creates contexts with the authenticated Supabase owner required by RLS', async () => {
    const repository = readFileSync('src/app/features/home/shortcuts/journal/services/context.repository.js', 'utf8');
    expect(repository).toContain('client.auth.getUser()');
    expect(repository).toContain("client.rpc('create_owned_context'");
    expect(repository).not.toContain("rpc('ensure_character_context'");

    const rpc = vi.fn(async () => ({ data: { id: 'context-1', owner_user_id: 'authenticated-user' }, error: null }));
    const client = {
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'authenticated-user' } }, error: null })) },
      rpc
    };
    await createContextRepository(client).createContext({ owner_user_id: 'character-owner', name: 'Cronache' });
    expect(rpc).toHaveBeenCalledWith('create_owned_context', expect.objectContaining({ p_name: 'Cronache' }));
    expect(rpc.mock.calls[0][1]).not.toHaveProperty('owner_user_id');
  });
});
