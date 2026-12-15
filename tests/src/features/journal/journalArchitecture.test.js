import { describe, expect, it, vi } from 'vitest';
import { createJournalRepository } from '../../../../src/app/features/home/shortcuts/journal/services/journal.repository.js';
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
});
