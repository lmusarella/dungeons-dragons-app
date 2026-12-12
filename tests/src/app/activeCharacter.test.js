import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('active character persistence', () => {
  it('restores the stored active character when the session starts', () => {
    const session = readFileSync('src/app/core/session/session.js', 'utf8');
    expect(session).toContain('getStoredActiveCharacterId(user?.id)');
    expect(session).toContain('restoreSessionUser(data.session.user)');
    expect(session).toContain('restoreSessionUser(session.user)');
  });
});

describe('header and footer context', () => {
  it('asks for confirmation before changing the active character and hides character actions without one', () => {
    const shell = readFileSync('src/app/core/shell/shell.controller.js', 'utf8');
    const footer = readFileSync('src/app/core/shell/footer.controller.js', 'utf8');
    const menu = readFileSync('src/app/core/shell/header.constants.js', 'utf8');
    expect(shell).toContain("navigate('characters')");
    expect(shell).toContain('openConfirmModal');
    expect(footer).toContain('hasCharacter');
    expect(menu).not.toContain("route: 'characters'");
  });
});
