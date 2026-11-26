import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

function readJavaScriptTree(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const target = path.join(directory, entry);
    return statSync(target).isDirectory()
      ? readJavaScriptTree(target)
      : entry.endsWith('.js') ? [readFileSync(target, 'utf8')] : [];
  }).join('\n');
}

describe('application architecture', () => {
  it('uses app as the application boundary', () => {
    expect(readdirSync('src', { withFileTypes: true }).map(({ name }) => name).sort())
      .toEqual(['app', 'main.js', 'styles']);
    expect(existsSync('src/app/core')).toBe(true);
    expect(existsSync('src/app/features')).toBe(true);
    expect(existsSync('src/app/shared')).toBe(true);
  });

  it('keeps global infrastructure in core', () => {
    expect(existsSync('src/app/core/database/supabase.js')).toBe(true);
    expect(existsSync('src/app/core/router/router.js')).toBe(true);
    expect(existsSync('src/app/core/session/session.js')).toBe(true);
    expect(existsSync('src/app/core/state/state.js')).toBe(true);
    expect(existsSync('src/app/core/shell/shell.controller.js')).toBe(true);
    expect(existsSync('src/app/core/shell/shell.view.js')).toBe(true);
    expect(existsSync('src/app/core/shell/header.controller.js')).toBe(true);
    expect(existsSync('src/app/core/shell/header.view.js')).toBe(true);
  });

  it('keeps reusable presentation primitives in shared', () => {
    expect(existsSync('src/app/shared/ui/components.js')).toBe(true);
    expect(existsSync('src/app/shared/ui/fields/index.js')).toBe(true);
    expect(existsSync('src/app/shared/modal')).toBe(true);
    expect(existsSync('src/app/shared/dice-roller')).toBe(true);
  });

  it('does not preserve legacy source roots', () => {
    ['auth', 'features', 'lib', 'shared', 'ui'].forEach((directory) => {
      expect(existsSync(`src/${directory}`)).toBe(false);
    });
  });

  it('keeps core infrastructure independent and lets the shell use shared UI', () => {
    const infrastructure = ['database', 'router', 'session', 'state']
      .map((directory) => readJavaScriptTree(`src/app/core/${directory}`)).join('\n');
    const shell = readJavaScriptTree('src/app/core/shell');
    const shared = readJavaScriptTree('src/app/shared');
    expect(infrastructure).not.toMatch(/from ['"][^'"]*(?:shared|shell|features)\//);
    expect(shell).not.toMatch(/from ['"][^'"]*features\//);
    expect(shared).not.toMatch(/from ['"][^'"]*features\//);
  });
});
