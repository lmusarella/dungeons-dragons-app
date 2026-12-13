import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { readDisplayCharacterStyles, readFamiliarStyles, readHomePolishStyles, readHomeThemeStyles, readInventoryStyles, readJournalStyles, readResourceStyles, readRollShortcutStyles, readSpellStyles } from '../../helpers/styles.js';

const walk = (dir, extension) => readdirSync(dir).flatMap((entry) => {
  const path = join(dir, entry);
  return statSync(path).isDirectory() ? walk(path, extension) : path.endsWith(extension) ? [path] : [];
});
const rel = (path) => relative(process.cwd(), path).replaceAll('\\', '/');

const entry = readFileSync('src/styles/index.css', 'utf8');
const globalSheets = [...entry.matchAll(/@import\s+['"](\.[^'"]+\.css)['"]/g)].map((match) => rel(resolve('src/styles', match[1])));
const jsSources = walk('src', '.js').map((path) => [rel(path), readFileSync(path, 'utf8')]);
const jsCssImports = jsSources.flatMap(([file, source]) => [...source.matchAll(/import\s+['"]([^'"]+\.css[^'"]*)['"]/g)].map((match) => ({ file, specifier: match[1] })));
const collectCssImports = (sheet, visited = new Set()) => {
  if (visited.has(sheet)) return visited;
  visited.add(sheet);
  const source = readFileSync(sheet, 'utf8');
  [...source.matchAll(/@import\s+['"](\.[^'"]+\.css)['"]/g)].forEach((match) => {
    collectCssImports(rel(resolve(sheet, '..', match[1])), visited);
  });
  return visited;
};

describe('stylesheet cascade', () => {
  it('declares the global cascade order in a single entry imported once by main.js', () => {
    expect(globalSheets).toEqual([
      'src/styles/core/palette.css',
      'src/styles/core/tokens.css',
      'src/styles/shared/typography.css',
      'src/styles/shared/controls.css',
      'src/styles/shared/forms.css',
      'src/styles/shared/modals.css',
      'src/styles/shared/drawers.css',
      'src/styles/shared/feedback.css',
      'src/styles/shared/details.css',
      'src/styles/shared/tabs.css',
      'src/styles/shared/layout.css',
      'src/styles/shared/surfaces.css',
      'src/styles/shared/tables.css',
      'src/styles/core/shell.css',
      'src/styles/core/base.css',
      'src/styles/shared/compendium.css',
      'src/styles/core/theme.css',
      'src/styles/shared/diceRoller.css',
      'src/styles/core/shellExperience.css',
      'src/styles/core/appChrome.css',
      'src/styles/core/fantasyUi.css',
      'src/styles/shared/ui/textField.css',
      'src/styles/shared/ui/formControls.css',
      'src/styles/shared/ui/searchField.css',
      'src/styles/shared/ui/numberStepper.css',
      'src/styles/shared/ui/buttons.css',
      'src/styles/shared/ui/choices.css',
      'src/styles/shared/ui/loaders.css',
      'src/styles/shared/ui/cards.css',
      'src/styles/shared/ui/browserLayout.css',
      'src/styles/shared/ui/wizardStepper.css',
    ]);
    expect(jsCssImports.filter(({ file }) => file === 'src/main.js')).toEqual([{ file: 'src/main.js', specifier: './styles/index.css' }]);
  });

  it('loads character-sheet styles only with the lazy home feature', () => {
    const homeImports = jsCssImports.filter(({ file }) => file === 'src/app/features/home/index.js').map(({ specifier }) => specifier);
    expect(homeImports).toEqual(['../../../styles/features/home/index.css']);
    expect([...collectCssImports('src/styles/features/home/index.css')]).toEqual([
      'src/styles/features/home/index.css',
      'src/styles/features/home/layout.css',
      'src/styles/features/home/displayCharacter/index.css',
      'src/styles/features/home/displayCharacter/profile.css',
      'src/styles/features/home/displayCharacter/stats.css',
      'src/styles/features/home/displayCharacter/combat.css',
      'src/styles/features/home/resources.css',
      'src/styles/features/home/attacks.css',
      'src/styles/features/home/skills.css',
      'src/styles/features/home/savingThrows.css',
      'src/styles/features/home/rollCards.css',
      'src/styles/features/home/familiars.css',
      'src/styles/features/home/journal.css',
      'src/styles/features/home/inventory/index.css',
      'src/styles/features/home/inventory/layout.css',
      'src/styles/features/home/inventory/itemEditor.css',
      'src/styles/features/home/inventory/equipment.css',
      'src/styles/features/home/inventory/wallet.css',
      'src/styles/features/home/spells.css',
      'src/styles/features/home/tabletLayout.css',
      'src/styles/features/home/fantasyTheme.css',
      'src/styles/features/home/theme/foundation.css',
      'src/styles/features/home/theme/editor.css',
      'src/styles/features/home/theme/familiars.css',
      'src/styles/features/home/theme/inventory.css',
      'src/styles/features/home/theme/spells.css',
      'src/styles/features/home/theme/resources.css',
      'src/styles/features/home/theme/attacks.css',
      'src/styles/features/home/theme/rolls.css',
      'src/styles/features/home/theme/journal.css',
      'src/styles/features/home/theme/character.css',
      'src/styles/features/home/theme/shell.css',
      'src/styles/features/home/theme/modals.css',
      'src/styles/features/home/characterSheetPolish.css',
      'src/styles/features/home/polish/characterSheet.css',
      'src/styles/features/home/polish/shortcutRail.css',
      'src/styles/features/home/polish/rollPanels.css',
      'src/styles/features/home/polish/dialogChrome.css',
      'src/styles/features/home/polish/familiarRoster.css',
      'src/styles/features/home/polish/responsive.css',
      'src/styles/features/home/polish/detailActions.css',
      'src/styles/features/home/polish/familiarDashboard.css',
      'src/styles/features/home/polish/characterActions.css',
      'src/styles/features/home/experimentalDashboard.css',
      'src/styles/features/home/conceptHome.css'
    ]);
  });

  it('keeps the final Home theme split into ordered responsibility sheets', () => {
    const themeEntry = readFileSync('src/styles/features/home/fantasyTheme.css', 'utf8');
    const themeImports = [...themeEntry.matchAll(/@import\s+['"](.+\.css)['"]/g)].map((match) => match[1]);
    expect(themeImports).toEqual([
      './theme/foundation.css',
      './theme/editor.css',
      './theme/familiars.css',
      './theme/inventory.css',
      './theme/spells.css',
      './theme/resources.css',
      './theme/attacks.css',
      './theme/rolls.css',
      './theme/journal.css',
      './theme/character.css',
      './theme/shell.css',
      './theme/modals.css'
    ]);
    expect(readFileSync('src/styles/features/home/theme/foundation.css', 'utf8').trim().split(/\r?\n/).length).toBeLessThan(200);
  });

  it('keeps the final Home polish split without changing its cascade order', () => {
    const polishEntry = readFileSync('src/styles/features/home/characterSheetPolish.css', 'utf8');
    const polishImports = [...polishEntry.matchAll(/@import\s+['"](.+\.css)['"]/g)].map((match) => match[1]);
    expect(polishImports).toEqual([
      './polish/characterSheet.css',
      './polish/shortcutRail.css',
      './polish/rollPanels.css',
      './polish/dialogChrome.css',
      './polish/familiarRoster.css',
      './polish/responsive.css',
      './polish/detailActions.css',
      './polish/familiarDashboard.css',
      './polish/characterActions.css'
    ]);
    expect(readHomePolishStyles()).toContain('.character-edit-trigger--identity');
  });

  it('loads character editor and selection styles from their feature entrypoints', () => {
    expect(jsCssImports.filter(({ file }) => file === 'src/app/features/characterEditor/index.js'))
      .toEqual([{ file: 'src/app/features/characterEditor/index.js', specifier: '../../../styles/features/characterEditor.css' }]);
    expect(jsCssImports.filter(({ file }) => file === 'src/app/features/characterSelection/index.js'))
      .toEqual([{ file: 'src/app/features/characterSelection/index.js', specifier: '../../../styles/features/characterSelection.css' }]);
  });

  it('never imports a global stylesheet from a feature module or duplicates it with a cache-busting query', () => {
    jsCssImports.forEach(({ file, specifier }) => {
      expect(specifier, `${file} -> ${specifier}`).not.toContain('?');
      expect(globalSheets, `${file} -> ${specifier}`).not.toContain(rel(resolve(file, '..', specifier)));
    });
  });

  it('has no orphan stylesheet: every css file is part of the entry or imported by a feature module', () => {
    const importedByFeatures = new Set(jsCssImports.flatMap(({ file, specifier }) => [
      ...collectCssImports(rel(resolve(file, '..', specifier)))
    ]));
    walk('src', '.css').map(rel).filter((sheet) => sheet !== 'src/styles/index.css').forEach((sheet) => {
      expect(globalSheets.includes(sheet) || importedByFeatures.has(sheet), sheet).toBe(true);
    });
  });

  it('declares custom properties on :root only in palette.css and tokens.css, each once', () => {
    const central = ['src/styles/core/palette.css', 'src/styles/core/tokens.css'];
    walk('src', '.css').map(rel).filter((sheet) => !central.includes(sheet)).forEach((sheet) => {
      expect(readFileSync(sheet, 'utf8'), sheet).not.toMatch(/(^|[}\s,])(:root|html)\s*\{[^}]*(^|[;{\s])--[\w-]+\s*:/m);
    });
    const names = central.flatMap((sheet) => [...readFileSync(sheet, 'utf8').matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1]));
    expect(new Set(names).size).toBe(names.length);
  });

  it('serves Inter for UI copy and Cinzel as the fantasy display accent from local assets', () => {
    const typography = readFileSync('src/styles/shared/typography.css', 'utf8');
    expect(typography).toContain("font-family: 'Cinzel'");
    expect(typography).toContain('/fonts/inter-latin.woff2');
    expect(readFileSync('src/styles/core/base.css', 'utf8')).not.toContain('@import');
  });

  it('keeps the tablet game header and footer in explicit shell rows', () => {
    const fantasyStyles = readHomeThemeStyles();
    const chrome = readFileSync('src/styles/core/appChrome.css', 'utf8');
    expect(readFileSync('src/styles/core/tokens.css', 'utf8')).toContain('--app-footer-height: 52px');
    expect(chrome).toContain('height: var(--app-header-height)');
    expect(chrome).toContain('height: var(--app-footer-height)');
    expect(readFileSync('src/styles/features/home/conceptHome.css', 'utf8')).toContain("grid-template-rows: minmax(0,1fr); overflow: hidden;");
  });

  it('keeps structural shell rules outside the legacy base sheet', () => {
    const shell = readFileSync('src/styles/core/shell.css', 'utf8');
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(shell).toContain('.app-shell {');
    expect(shell).toContain('.app-header {');
    expect(shell).toContain('.bottom-nav {');
    expect(base).not.toContain('\n.app-shell {');
    expect(base).not.toContain('\n.app-header {');
    expect(base).not.toContain('\n.bottom-nav {');
  });

  it('keeps the shared compendium structure outside the legacy base sheet', () => {
    const compendium = readFileSync('src/styles/shared/compendium.css', 'utf8');
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(compendium).toContain('.library-view {');
    expect(readFileSync('src/styles/shared/ui/cards.css', 'utf8')).toContain('.library-entry-card {');
    expect(base).not.toContain('\n.library-view {');
    expect(base).not.toContain('\n.library-entry-card {');
  });

  it('keeps inventory presentation in the lazy Home domain sheet', () => {
    const inventory = readInventoryStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(inventory).toContain('.inventory-layout {');
    expect(inventory).toContain('.item-editor-form {');
    expect(inventory).toContain('.equipment-mannequin--studio {');
    expect(inventory).toContain('.wallet-card {');
    expect(base).not.toContain('\n.inventory-layout {');
    expect(base).not.toContain('\n.item-editor-form {');
    expect(base).not.toContain('\n.equipment-mannequin--studio {');
    expect(base).not.toContain('\n.wallet-card {');
  });

  it('keeps spell shortcut and preparation presentation outside the legacy base sheet', () => {
    const spells = readSpellStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(spells).toContain('.spell-summary-card {');
    expect(spells).toContain('.prepared-spells-modal__workspace {');
    expect(spells).toContain('.shared-spell-picker__workspace {');
    expect(base).not.toContain('\n.spell-summary-card {');
    expect(base).not.toContain('\n.prepared-spells-modal__workspace {');
    expect(base).not.toContain('\n.shared-spell-picker__workspace {');
  });

  it('keeps resource cards and resource modals outside the legacy base sheet', () => {
    const resources = readResourceStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(resources).toContain('.resource-card {');
    expect(resources).toContain('.resource-option-picker');
    expect(resources).toContain('.ability-parent-toggle {');
    expect(base).not.toContain('\n.resource-card {');
    expect(base).not.toContain('\n.resource-option-picker');
    expect(base).not.toContain('\n.ability-parent-toggle {');
  });

  it('keeps roll shortcut cards in domain sheets and shared roll-card styles', () => {
    const shortcuts = readRollShortcutStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(shortcuts).toContain('.attack-card__damage');
    expect(shortcuts).toContain('.skill-card__status');
    expect(shortcuts).toContain('.saving-throw-card__status');
    expect(shortcuts).toContain('.modifier-card--proficiency .skill-card__status');
    expect(base).not.toContain('\n.attack-card__damage');
    expect(base).not.toContain('\n.skill-card__status');
    expect(base).not.toContain('\n.saving-throw-card__status');
  });

  it('keeps familiar and journal presentation in their Home shortcut sheets', () => {
    const familiars = readFamiliarStyles();
    const journal = readJournalStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(familiars).toContain('.familiar-sheet--refined');
    expect(familiars).toContain('.familiar-attack-card:hover');
    expect(journal).toContain('.journal-entry-card--entry:hover');
    expect(journal).toContain('@keyframes journal-voice-pulse');
    expect(base).not.toContain('\n.familiar-sheet--refined');
    expect(base).not.toContain('\n.journal-entry-card--entry:hover');
  });

  it('keeps visible character profile, stats and combat vitals outside the legacy base sheet', () => {
    const display = readDisplayCharacterStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(display).toContain('.character-profile-body');
    expect(display).toContain('.stat-grid--abilities');
    expect(display).toContain('.combat-vitals-grid');
    expect(display).toContain('.death-save-dot');
    expect(base).not.toContain('\n.character-profile-body');
    expect(base).not.toContain('\n.stat-grid--abilities');
    expect(base).not.toContain('\n.combat-vitals-grid');
  });

  it('keeps editor, selection and shared modal presentation outside the legacy base sheet', () => {
    const editor = readFileSync('src/styles/features/characterEditor.css', 'utf8');
    const selection = readFileSync('src/styles/features/characterSelection.css', 'utf8');
    const modals = readFileSync('src/styles/shared/modals.css', 'utf8');
    const compendium = readFileSync('src/styles/shared/compendium.css', 'utf8');
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    expect(editor).toContain('.character-edit-stepper');
    expect(selection).toContain('.character-slider__track');
    expect(modals).toContain('.modal.modal--foreground');
    expect(modals).toContain('.condition-modal__item');
    expect(compendium).toContain('.character-select-view');
    expect(base).not.toContain('\n.character-edit-stepper');
    expect(base).not.toContain('\n.character-card-grid');
    expect(base).not.toContain('\n.modal.modal--foreground');
  });

  it('keeps shared drawers, feedback and detail primitives outside the legacy base sheet', () => {
    const drawers = readFileSync('src/styles/shared/drawers.css', 'utf8');
    const feedback = readFileSync('src/styles/shared/feedback.css', 'utf8');
    const details = readFileSync('src/styles/shared/details.css', 'utf8');
    const shell = readFileSync('src/styles/core/shell.css', 'utf8');
    const inventory = readInventoryStyles();
    const base = readFileSync('src/styles/core/base.css', 'utf8');

    expect(drawers).toContain('.drawer-panel {');
    expect(feedback).toContain('.toast-container {');
    expect(feedback).toContain('.offline-banner {');
    expect(details).toContain('.detail-rich-text {');
    expect(details).toContain('.detail-card {');
    expect(shell).toContain('.menu-navigation {');
    expect(inventory).toContain('.transaction-accordion {');
    expect(base).not.toContain('\n.drawer {');
    expect(base).not.toContain('\n.toast-container {');
    expect(base).not.toContain('\n.detail-card {');
    expect(base).not.toContain('\n.transaction-accordion {');
    expect(base).not.toContain('\n.accordion {');
  });

  it('keeps base.css limited to document and route-scroll foundations', () => {
    const base = readFileSync('src/styles/core/base.css', 'utf8');
    const homeLayout = readFileSync('src/styles/features/home/layout.css', 'utf8');
    const tabs = readFileSync('src/styles/shared/tabs.css', 'utf8');
    const feedback = readFileSync('src/styles/shared/feedback.css', 'utf8');

    expect(base).toContain('[hidden] {');
    expect(base).toContain('body.no-route-scroll');
    expect(base).toContain('#app {');
    expect(base).not.toContain('.home-layout');
    expect(base).not.toContain('.login-card');
    expect(base).not.toContain('.tab-bar');
    expect(base).not.toContain('.app-loading-overlay');
    expect(homeLayout).toContain('.home-layout {');
    expect(homeLayout).toContain('.home-feature-panel {');
    expect(tabs).toContain('.tab-bar {');
    expect(feedback).toContain('.app-loading-overlay {');
  });

  it('uses the explicit Home import order instead of important overrides', () => {
    const homeSheets = [...collectCssImports('src/styles/features/home/index.css')];
    homeSheets.forEach((sheet) => {
      expect(readFileSync(sheet, 'utf8'), sheet).not.toContain('!important');
    });
  });
});
