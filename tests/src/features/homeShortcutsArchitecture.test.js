import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { FOOTER_ACTIONS } from '../../../src/app/core/shell/footer.constants.js';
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
    expect(existsSync('src/app/features/home/shortcuts/spells/drawer/drawer.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/drawer/drawer.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/quickDetail/quickDetail.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/spells/preparation/preparation.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/displayCharacter/layout/catalogLayout.view.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/skills/filters.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/savingThrows/filters.js')).toBe(true);
    ['attacks', 'spells', 'resources'].forEach((domain) => {
      expect(existsSync(`src/app/features/home/shortcuts/${domain}/playCards.js`)).toBe(false);
    });
    expect(existsSync('src/app/features/home/shortcuts/spells/spells.model.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/savingThrows/savingThrows.model.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/resources.view.js')).toBe(true);
    ['attacks', 'spells', 'savingThrows', 'skills', 'resources']
      .forEach((domain) => expect(existsSync(`src/app/features/home/shortcuts/${domain}/${domain}.view.js`)).toBe(true));
    expect(existsSync('src/app/features/home/shortcuts/resources/characterResourceResolver.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/modals.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/resources.controller.js')).toBe(true);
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
    const home = readFileSync('src/app/features/home/displayCharacter/displayCharacter.controller.js', 'utf8');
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

  it('registers the global footer actions and their operational domains', () => {
    expect(FOOTER_ACTIONS.map(({ key }) => key)).toEqual(['dice', 'rest', 'pay', 'receive', 'find-item']);
    ['dice', 'rest', 'loot'].forEach((domain) => {
      expect(existsSync(`src/app/features/home/footerShortcuts/${domain}/${domain}.controller.js`)).toBe(true);
    });
    expect(existsSync('src/app/features/home/footerShortcuts/footerShortcuts.controller.js')).toBe(true);
    ['compendium', 'dungeon'].forEach((domain) => expect(existsSync(`src/app/features/home/shortcuts/${domain}/index.js`)).toBe(true));
  });

  it('loads the journal before sliding its stage into view and reuses the loaded content', () => {
    const journalStage = readFileSync('src/app/features/home/shortcuts/journal/journalStage.controller.js', 'utf8');
    const firstSlide = journalStage.indexOf("setStageView('journal')", journalStage.indexOf('try {'));
    const renderDone = journalStage.indexOf('await pendingRender', journalStage.indexOf('try {'));
    expect(journalStage).toContain("setGlobalLoading(true, { page: true })");
    expect(journalStage).toContain("dataset.journalLoaded === 'true'");
    expect(firstSlide).toBeGreaterThan(renderDone);
  });
});
