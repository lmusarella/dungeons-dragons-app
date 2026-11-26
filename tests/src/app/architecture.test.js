import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';

describe('application architecture', () => {
  it('uses app as the application boundary', () => {
    expect(readdirSync('src', { withFileTypes: true }).map(({ name }) => name).sort())
      .toEqual(['app', 'main.js', 'styles']);
    expect(existsSync('src/app/core')).toBe(true);
    expect(existsSync('src/app/features')).toBe(true);
    expect(existsSync('src/app/shared')).toBe(true);
    expect(existsSync('src/app/shell')).toBe(true);
  });

  it('keeps global infrastructure in core', () => {
    expect(existsSync('src/app/core/database/supabase.js')).toBe(true);
    expect(existsSync('src/app/core/router/router.js')).toBe(true);
    expect(existsSync('src/app/core/session/session.js')).toBe(true);
    expect(existsSync('src/app/core/state/state.js')).toBe(true);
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
});
