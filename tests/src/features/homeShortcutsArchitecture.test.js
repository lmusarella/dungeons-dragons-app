import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { homeFooterShortcuts } from '../../../src/features/homeFooterShortcuts/registry.js';
import { homeShortcuts } from '../../../src/features/homeShortcuts/registry.js';

describe('home shortcut architecture', () => {
  it('registers every lateral shortcut in its own feature folder', () => {
    expect(homeShortcuts.map(({ key }) => key)).toEqual([
      'attacks', 'spells', 'skills', 'saves', 'resources', 'inventory', 'familiars', 'journal'
    ]);
    homeShortcuts.forEach(({ key }) => {
      expect(existsSync(`src/features/homeShortcuts/${key === 'saves' ? 'savingThrows' : key}/index.js`)).toBe(true);
    });
  });

  it('keeps migrated operational flows inside their shortcut domains', () => {
    ['attacks', 'spells', 'savingThrows', 'resources', 'inventory', 'familiars', 'journal']
      .forEach((domain) => expect(existsSync(`src/features/homeShortcuts/${domain}/controller.js`)).toBe(true));
    expect(existsSync('src/features/homeShortcuts/spells/data.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/spells/utils.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/savingThrows/model.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/resources/view.js')).toBe(true);
    ['attacks', 'spells', 'savingThrows', 'skills', 'resources']
      .forEach((domain) => expect(existsSync(`src/features/homeShortcuts/${domain}/view.js`)).toBe(true));
    expect(existsSync('src/features/homeShortcuts/resources/characterResourceResolver.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/resources/modals.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/resources/resourceFacts.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/shared/catalogFilters.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/shared/quickRollEditor.js')).toBe(true);
    expect(existsSync('src/shared/modal/sheetDetail.js')).toBe(true);
    expect(existsSync('src/features/character/home/resourceFacts.js')).toBe(false);
    expect(existsSync('src/features/character/home/resourceFilters.js')).toBe(false);
    expect(existsSync('src/features/character/home/quickRollEditor.js')).toBe(false);
    expect(existsSync('src/features/character/home/sheetDetail.js')).toBe(false);
    expect(existsSync('src/features/homeShortcuts/inventory/equipment/index.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/inventory/wallet/index.js')).toBe(true);
  });

  it('registers footer actions by operational domain', () => {
    expect(homeFooterShortcuts.map(({ key }) => key)).toEqual([
      'dice', 'short-rest', 'long-rest', 'pay', 'receive', 'loot'
    ]);
    ['dice', 'rest', 'wallet', 'loot'].forEach((domain) => {
      expect(existsSync(`src/features/homeFooterShortcuts/${domain}/index.js`)).toBe(true);
      expect(existsSync(`src/features/homeFooterShortcuts/${domain}/actions.js`)).toBe(true);
    });
    expect(existsSync('src/features/homeFooterShortcuts/footerActions.js')).toBe(true);
  });
});
