import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { homeFooterShortcuts } from '../../../src/app/features/home/footerShortcuts/registry.js';
import { homeShortcuts } from '../../../src/app/features/home/shortcuts/registry.js';

describe('home shortcut architecture', () => {
  it('registers every lateral shortcut in its own feature folder', () => {
    expect(homeShortcuts.map(({ key }) => key)).toEqual([
      'attacks', 'spells', 'skills', 'saves', 'resources', 'inventory', 'familiars', 'journal'
    ]);
    ['attacks', 'spells', 'skills', 'savingThrows', 'resources', 'inventory', 'familiars', 'journal']
      .forEach((domain) => expect(existsSync(`src/app/features/home/shortcuts/${domain}/index.js`)).toBe(true));
  });

  it('keeps migrated operational flows inside their shortcut domains', () => {
    ['attacks', 'spells', 'savingThrows', 'resources', 'inventory', 'familiars', 'journal']
      .forEach((domain) => expect(existsSync(`src/app/features/home/shortcuts/${domain}/${domain}.controller.js`)).toBe(true));
    expect(existsSync('src/app/features/home/shortcuts/spells/data.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/modals.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/drawer/drawer.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/quickDetail/quickDetail.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/preparation/preparation.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/layout/tabletLayout.js')).toBe(true);
    expect(existsSync('src/app/features/home/layout/catalogLayout.js')).toBe(true);
    expect(existsSync('src/app/features/home/layout/playCards.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/skills/filters.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/savingThrows/filters.js')).toBe(true);
    ['attacks', 'spells', 'resources'].forEach((domain) => {
      expect(existsSync(`src/app/features/home/shortcuts/${domain}/playCards.js`)).toBe(true);
    });
    expect(existsSync('src/app/features/home/shortcuts/spells/utils.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/savingThrows/model.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/resources.view.js')).toBe(true);
    ['attacks', 'spells', 'savingThrows', 'skills', 'resources']
      .forEach((domain) => expect(existsSync(`src/app/features/home/shortcuts/${domain}/${domain}.view.js`)).toBe(true));
    expect(existsSync('src/app/features/home/shortcuts/resources/characterResourceResolver.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/modals.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/resourceFacts.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/featureRollTables.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/shared/catalogFilters.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/shared/quickRollEditor.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/shared/generalModifiers.js')).toBe(true);
    expect(existsSync('src/app/shared/modal/sheetDetail.js')).toBe(true);
    expect(existsSync('src/app/features/home/resourceFacts.js')).toBe(false);
    expect(existsSync('src/app/features/home/resourceFilters.js')).toBe(false);
    expect(existsSync('src/app/features/home/quickRollEditor.js')).toBe(false);
    expect(existsSync('src/app/features/home/sheetDetail.js')).toBe(false);
    expect(existsSync('src/app/features/home/itemDetail.js')).toBe(false);
    expect(existsSync('src/app/features/home/featureRollTables.js')).toBe(false);
    expect(existsSync('src/app/features/home/generalModifiers.js')).toBe(false);
    expect(existsSync('src/app/features/home/tabletLayout.js')).toBe(false);
    expect(existsSync('src/app/features/home/catalogLayout.js')).toBe(false);
    expect(existsSync('src/app/features/home/playCards.js')).toBe(false);
    expect(existsSync('src/app/features/home/skillGroups.js')).toBe(false);
    expect(existsSync('src/app/features/home/slotOverview.js')).toBe(false);
    expect(existsSync('src/app/features/home/shortcuts/inventory/itemDetail.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js')).toBe(true);
    const home = readFileSync('src/app/features/home/home.controller.js', 'utf8');
    const shortcutController = readFileSync('src/app/features/home/shortcuts/shortcuts.controller.js', 'utf8');
    expect(home).toContain('bindHomeShortcuts({');
    ['bindAttackShortcut', 'bindSpellShortcut', 'bindSavingThrowsShortcut', 'bindSkillsShortcut', 'bindResourcesShortcut']
      .forEach((binding) => {
        expect(home).not.toContain(`${binding}({`);
        expect(shortcutController).toContain(`${binding}({`);
      });
    expect(existsSync('src/app/features/home/shortcuts/inventory/equipment/index.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/inventory/wallet/index.js')).toBe(true);
  });

  it('registers footer actions by operational domain', () => {
    expect(homeFooterShortcuts.map(({ key }) => key)).toEqual([
      'dice', 'short-rest', 'long-rest', 'pay', 'receive', 'loot'
    ]);
    ['dice', 'rest', 'wallet', 'loot'].forEach((domain) => {
      expect(existsSync(`src/app/features/home/footerShortcuts/${domain}/index.js`)).toBe(true);
      expect(existsSync(`src/app/features/home/footerShortcuts/${domain}/${domain}.controller.js`)).toBe(true);
    });
    expect(existsSync('src/app/features/home/footerShortcuts/footerShortcuts.controller.js')).toBe(true);
  });
});
