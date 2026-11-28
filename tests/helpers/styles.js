import { readFileSync } from 'node:fs';

const INVENTORY_STYLE_SHEETS = [
  'src/styles/features/home/inventory/layout.css',
  'src/styles/features/home/inventory/itemEditor.css',
  'src/styles/features/home/inventory/equipment.css',
  'src/styles/features/home/inventory/wallet.css'
];

const DISPLAY_CHARACTER_STYLE_SHEETS = [
  'src/styles/features/home/displayCharacter/profile.css',
  'src/styles/features/home/displayCharacter/stats.css',
  'src/styles/features/home/displayCharacter/combat.css'
];

const HOME_THEME_STYLE_SHEETS = [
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
  'src/styles/features/home/theme/modals.css'
];

const HOME_POLISH_STYLE_SHEETS = [
  'src/styles/features/home/polish/characterSheet.css',
  'src/styles/features/home/polish/shortcutRail.css',
  'src/styles/features/home/polish/rollPanels.css',
  'src/styles/features/home/polish/footerActions.css',
  'src/styles/features/home/polish/dialogChrome.css',
  'src/styles/features/home/polish/familiarRoster.css',
  'src/styles/features/home/polish/responsive.css',
  'src/styles/features/home/polish/detailActions.css',
  'src/styles/features/home/polish/familiarDashboard.css',
  'src/styles/features/home/polish/characterActions.css'
];

export function readDisplayCharacterStyles() {
  return DISPLAY_CHARACTER_STYLE_SHEETS.map((sheet) => readFileSync(sheet, 'utf8')).join('\n');
}

export function readInventoryStyles() {
  return INVENTORY_STYLE_SHEETS.map((sheet) => readFileSync(sheet, 'utf8')).join('\n');
}

export function readSpellStyles() {
  return readFileSync('src/styles/features/home/spells.css', 'utf8');
}

export function readResourceStyles() {
  return readFileSync('src/styles/features/home/resources.css', 'utf8');
}

export function readRollShortcutStyles() {
  return [
    'src/styles/features/home/attacks.css',
    'src/styles/features/home/skills.css',
    'src/styles/features/home/savingThrows.css',
    'src/styles/features/home/rollCards.css'
  ].map((sheet) => readFileSync(sheet, 'utf8')).join('\n');
}

export function readFamiliarStyles() {
  return readFileSync('src/styles/features/home/familiars.css', 'utf8');
}

export function readJournalStyles() {
  return readFileSync('src/styles/features/home/journal.css', 'utf8');
}

export function readHomeThemeStyles() {
  return HOME_THEME_STYLE_SHEETS.map((sheet) => readFileSync(sheet, 'utf8')).join('\n');
}

export function readHomePolishStyles() {
  return HOME_POLISH_STYLE_SHEETS.map((sheet) => readFileSync(sheet, 'utf8')).join('\n');
}
