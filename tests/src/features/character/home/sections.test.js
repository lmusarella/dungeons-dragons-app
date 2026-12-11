import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildEquipmentSummary, buildHomeLayout, buildQuickResourceSummary } from '../../../../../src/app/features/home/displayCharacter/displayCharacter.view.js';
import { readSheetLayoutPreference } from '../../../../../src/app/features/home/displayCharacter/layout/sheetLayout.controller.js';
import { buildHomeShortcutSources } from '../../../../../src/app/features/home/shortcuts/shortcuts.view.js';
import { readDisplayCharacterStyles, readHomeThemeStyles, readInventoryStyles, readJournalStyles, readResourceStyles, readRollShortcutStyles, readSpellStyles } from '../../../../helpers/styles.js';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

function readShortcutViews() {
  const views = [
    'attacks',
    'spells',
    'savingThrows',
    'skills',
    'resources'
  ].map((domain) => readFileSync(`src/app/features/home/shortcuts/${domain}/${domain}.view.js`, 'utf8')).join('\n');
  return `${views}\n${readFileSync('src/app/features/home/shortcuts/shared/actionTime.js', 'utf8')}`;
}

describe('src/app/features/home/displayCharacter/displayCharacter.view.js', () => {
  it('keeps the concept home isolated while reusing the existing home infrastructure', () => {
    const main = readFileSync('src/main.js', 'utf8');
    const controller = readFileSync('src/app/features/home/displayCharacter/displayCharacter.controller.js', 'utf8');
    const concept = readFileSync('src/app/features/home/displayCharacter/conceptHome.view.js', 'utf8');
    const styles = readFileSync('src/styles/features/home/conceptHome.css', 'utf8');

    expect(main).toContain("registerRoute('home-concept'");
    expect(controller).toContain("presentation === 'concept'");
    expect(controller).not.toContain("container.dataset.homePresentation || 'current'");
    expect(controller).toContain("route === 'home-concept'");
    expect(controller).toContain('delete container.dataset.homePresentation');
    expect(controller).toContain('buildConceptHomeOverview');
    expect(controller).toContain('buildHomeShortcutSources');
    expect(controller).toContain('mountTabletLayout');
    expect(readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js', 'utf8'))
      .toContain(".character-overview, .concept-dashboard");
    expect(concept).not.toContain('data-open-quick-resources');
    expect(concept).toContain('class="concept-card-detail-surface"');
    expect(concept).toContain('data-resource-card=');
    expect(concept).toContain('data-concept-card-detail');
    expect(concept).toContain('data-concept-custom-attack=');
    expect(concept).toContain('data-item-preview');
    expect(concept).toContain('class="concept-health-vitals"');
    expect(concept).toContain('class="concept-temp-health"');
    expect(concept).toContain("tempHp > 0 ?");
    expect(concept).toContain('data-hp-action="heal"');
    expect(concept).toContain('data-roll-hit-dice');
    expect(concept).toContain('data-open-wild-shape');
    expect(concept).toContain("data.wild_shape_enabled ? `<button class=\"concept-transform-action");
    expect(concept).toContain('calculatePassivePerception');
    expect(concept).toContain('Scurovisione');
    expect(concept).toContain('class="concept-panel concept-wallet"');
    expect(concept).toContain('class="concept-wallet-layout"');
    expect(concept).toContain('class="concept-wallet-column"');
    expect(concept).toContain('data-money-action="choose"');
    expect(concept).toContain('concept-section-link__media concept-section-link__media--wallet');
    expect(concept).not.toContain('class="concept-equipment-coins"');
    expect(concept).not.toContain('data-money-action="pay"');
    expect(concept).not.toContain('data-money-action="receive"');
    expect(concept).not.toContain('class="concept-character-badges"');
    expect(concept).not.toContain('class="concept-portrait-name"');
    expect(concept).toContain('class="concept-identity-strip"');
    expect(concept).toContain('class="concept-section-link concept-health-edit concept-health-edit--floating"');
    expect(concept).toContain('data-edit-character');
    expect(concept).toContain('data-toggle-inspiration');
    expect(concept).toContain('class="concept-character-info"');
    expect(concept).toContain('data-show-background');
    expect(concept).toContain('<small>Competenza</small>');
    expect(concept).not.toContain('concept-ability--proficiency');
    expect(concept).toContain("function panelButton(title, label = 'Dettaglio', placement = 'header')");
    expect(concept).toContain("panelButton('Inventario', 'Inventario', 'edge')");
    expect(concept).toContain("panelButton('Attacchi', 'Gestione Attacchi', 'edge')");
    expect(concept).toContain("panelButton('Abilità & Poteri', 'Gestione Abilità', 'edge')");
    expect(concept).toContain("panelButton('Lancia incantesimi', 'Gestione incantesimi', 'edge')");
    expect(concept).toContain('class="concept-section-entry"');
    expect(concept).toContain('class="concept-section-link__media"');
    expect(styles).toContain('.concept-panel > .concept-section-entry { position: absolute;');
    expect(styles).toContain('.concept-section-link--edge { width: auto;');
    expect(styles).not.toContain('concept-section-art-button');
    expect(concept).toContain('data-use-spell=');
    expect(concept).toContain('data-roll-damage=');
    expect(concept).toContain('data-use-resource=');
    expect(concept).toContain('data-roll-resource=');
    expect(concept).toContain('class="concept-attack-card__image"');
    expect(concept).toContain('play-card__button--with-value play-card__button--primary');
    expect(concept).toContain('data-concept-attack-detail');
    expect(concept).not.toContain('concept-attack-card__unequip');
    expect(concept).toContain('class="concept-attack-card__content"');
    expect(concept).toContain('id="concept-attacks-title">Attacchi</h2>');
    expect(concept).toContain('id="concept-resources-title">Abilità</h2>');
    expect(concept).not.toContain("item.category !== 'weapon'");
    expect(concept).not.toContain('class="concept-spell-summary concept-attack-summary"');
    expect(concept).not.toContain('getWeaponMasteryLabel(mastery)');
    expect(concept).not.toContain('selectedWeaponMasteries');
    expect(concept).toContain('class="concept-spell-card__heading"');
    expect(concept).not.toContain('<small>Dadi</small>');
    expect(concept).not.toContain('<small>Lancia</small>');
    expect(concept).not.toContain('<strong>−1</strong>');
    expect(concept).toContain('class="concept-compact-card__title"');
    expect(concept).toContain('class="concept-compact-card__footer"');
    expect(concept).toContain('class="concept-compact-card__timing"');
    expect(concept).not.toContain("panelIcons['Abilità & Poteri']");
    expect(concept).not.toContain('data-concept-move-group=');
    expect(concept).not.toContain('concept_home_order');
    expect(concept).toContain('data-concept-filter-section=');
    expect(concept).toContain('data-concept-filter-level=');
    expect(concept).toContain('data-concept-filter-cast=');
    expect(concept).toContain("buildFilterGroup('resources', 'cast'");
    expect(concept).toContain("buildFilterGroup('resources', 'kind'");
    expect(concept).toContain("value: 'consumable', label: 'Consumabili'");
    expect(concept).toContain("value: 'passive', label: 'Passive'");
    expect(concept).toContain('data-concept-filter-kind=');
    expect(concept).toContain('concept-resource-card--passive');
    expect(concept).toContain("buildFilterGroup('spells', 'level'");
    expect(concept).toContain("buildFilterGroup('spells', 'cast'");
    expect(concept).not.toContain('data-concept-filter-value="all"');
    expect(concept).toContain("label: level ? `${level}°` : '0'");
    expect(concept).toContain('SPELL_CAST_TIME_OPTIONS');
    expect(concept).toContain('class="concept-health-main"');
    expect(concept).toContain('class="concept-status-grid"');
    expect(concept).toContain('data-state-avatar="weakness"');
    expect(concept).toContain('data-state-avatar="conditions"');
    expect(concept).toContain('class="concept-inline-abilities"');
    expect(concept).toContain('class="concept-profile-row"');
    expect(concept).toContain('class="concept-panel concept-characteristics"');
    expect(concept).toContain('class="concept-panel concept-profile concept-profile-defenses"');
    expect(concept).toContain('id="concept-abilities-title">Caratteristiche</h2>');
    expect(concept).not.toContain('class="concept-ability concept-proficiency-card"');
    expect(concept).toContain('id="concept-profile-title">Difese - Condizioni Extra</h2>');
    expect(concept).toContain('class="concept-profile-strip"');
    expect(concept).toContain('.flatMap(({ key, label, avatar: profileAvatar, values }) => values.map');
    expect(concept).toContain('class="concept-profile-card__avatar"');
    expect(concept).toContain('class="concept-profile-card__tooltip"');
    expect(concept).toContain("label: 'Resistenza'");
    expect(concept).toContain("label: 'Immunità'");
    expect(concept).toContain("label: 'Vantaggio'");
    expect(concept).toContain("label: 'Svantaggio'");
    expect(concept).toContain('getRollAdjustmentGroups(character, items)');
    expect(concept).not.toContain("label: 'Talenti'");
    expect(concept).not.toContain("label: 'Lingue'");
    expect(concept).not.toContain("label: 'Strumenti'");
    expect(concept).not.toContain('concept-inline-status__heading');
    expect(concept).not.toContain('concept-inline-abilities__heading');
    expect(concept).not.toContain('id="concept-characteristics-title">Caratteristiche</h2>');
    expect(concept).not.toContain('concept-panel concept-abilities');
    expect(concept).toContain('class="concept-side-rail"');
    expect(concept.indexOf('concept-panel concept-wallet')).toBeLessThan(concept.indexOf('class="concept-side-rail"'));
    expect(concept).toContain('concept-dashboard--no-spells');
    expect(concept).toContain("data.is_spellcaster ? `<section");
    expect(concept).toContain('class="concept-spell-summary"');
    expect(concept).toContain('spellSlotEntries.map');
    expect(concept).toContain('class="concept-spell-slot__dots"');
    expect(concept).not.toContain('concept-mode-switch');
    expect(concept).toContain('concept-panel concept-wallet');
    expect(styles).toContain(".app-shell[data-route='home-concept']");
    expect(styles).toContain('grid-template-areas:');
    expect(styles).toContain('overflow-x: auto');
    expect(styles).not.toContain("'side portrait hero'");
    expect(styles).toContain("'side portrait health'");
    expect(styles).toContain("'side characteristics characteristics'");
    expect(styles).toContain("'side attacks attacks'");
    expect(styles).toContain("'side wallet equipment'");
    expect(styles).toContain('.concept-health-edit--floating');
    expect(styles).toContain('grid-template-rows: minmax(0,1fr) var(--game-footer-height)');
    expect(styles).toContain(".app-main > .concept-home { display: grid; width: 100%; height: 100%; min-width: 0; min-height: 0;");
    expect(styles).toContain('grid-row: 1; grid-column: 1;');
    expect(styles).toContain(".app-main > .sheet-action-footer { position: absolute; z-index: 32; bottom: 0; left: 0; display: grid; width: 100%; height: var(--game-footer-height);");
    expect(styles).toContain('.concept-avatar { width: 100%; height: 100%;');
    expect(styles).toContain('.concept-portrait-slot { grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr);');
    expect(styles).toContain('grid-template-columns: minmax(0,6fr) minmax(0,4fr);');
    expect(styles).toContain(".app-shell[data-route='home-concept'] .sheet-pull-refresh { display: none; }");
    expect(styles).toContain('.concept-resource-card,.concept-spell-card,.concept-attack-card');
    expect(styles).toContain('.concept-strip .concept-card-row::after,.concept-equipment-row::after');
    expect(styles).toContain('--concept-shortcut-image');
    expect(styles).toContain("url('/img/attacchi_button.png')");
    expect(styles).toContain("url('/img/abilita_button.png')");
    expect(styles).toContain("url('/img/incantesimi_button.png')");
    expect(styles).toContain("url('/img/inventario_button.png')");
    expect(styles).toContain("url('/img/monete_button.png')");
    expect(styles).toContain("url('/img/dadi_button.png')");
    expect(styles).toContain("url('/img/cerca_dungeon.png')");
    expect(styles).toContain('width: 50px; height: 50px; min-height: 0;');
    expect(styles).toContain('.concept-card-detail-surface');
    expect(concept).toContain('data-edit-weakness');
    expect(concept).toContain('data-manage-death-saves');
    expect(controller).toContain('data-concept-filter-card');
    expect(controller).not.toContain('data-concept-move-group');
    expect(controller).toContain('applyConceptFilters');
    expect(controller).toContain("const nextPressed = button.getAttribute('aria-pressed') !== 'true'");
    expect(controller).toContain('attackShortcut?.openCustomAttack(index)');
    expect(controller).not.toContain('openCustomAttack(index, { shortcutSize: true })');
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).toContain('button.dataset.conceptAttackDetail !== undefined');
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).toContain("const shortcutAttackDetail = Boolean(button.closest('.play-card--attack'))");
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).toContain("const attackDialog = shortcutAttackDetail ? button.closest('dialog.sheet-detail') : null");
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).toContain('presentSheetDetail(attackDialog, options)');
    expect(concept).toContain('class="concept-equipment-card__media"');
    expect(concept).toContain('class="concept-equipment-card__name"');
    expect(concept).toContain('class="concept-roll-list concept-save-list"');
    expect(concept).toContain('data-saving-throw-card=');
    expect(concept).not.toContain("panelButton('Tiri salvezza')");
    expect(concept).not.toContain("panelButton('Tiri Abilità')");
    expect(concept).toContain('class="concept-skill-ability"');
    expect(concept).toContain("configuredSpecialSkills.filter((skill) => !isInitiativeSpecialSkill(skill))");
    expect(concept).toContain('class="concept-skill-row--special"');
    expect(styles).toContain('.concept-icon-remove { display: grid; width: 23px; height: 23px;');
    expect(concept).toContain('title="Disequipaggia"');
    expect(concept).not.toContain('concept-icon-remove concept-attack-card__unequip');
    expect(concept).toContain('concept-icon-remove concept-equipment-card__remove');
    expect(concept).toContain('<b>Liv. ${level}</b>');
    expect(concept).not.toContain("'Trucchetto'</b>");
    expect(concept).toContain('concept-card-play-actions concept-spell-card__actions');
    expect(concept).toContain('play-card__button-label">Colpire</span>');
    expect(concept).not.toContain('play-card__button-label">Tiro per colpire</span>');
    expect(styles).toContain('.concept-spell-card__actions .play-card__button--launch { margin-left: auto;');
    expect(concept).toContain('concept-spell-card--no-actions');
    expect(concept).toContain('buildSavingThrowInfo(resource.saving_throw_ability)');
    expect(concept).toContain('buildSavingThrowInfo(spell.saving_throw_ability)');
    expect(concept).toContain('play-card__button-damage-type');
    expect(concept).toContain('data-concept-card-detail><strong>${escapeHtml(item.name');
    expect(concept).not.toContain('concept-equipment-summary-row');
    expect(concept).toContain('data-concept-filter-card="equipment"');
    expect(concept).toContain("buildFilterGroup('equipment', 'magic'");
    expect(concept).toContain("buildFilterGroup('equipment', 'attunement'");
    expect(concept).not.toContain('attunedItemCount');
    expect(concept).not.toContain('magicItemCount');
    expect(styles).toContain('.concept-coin-avatar--gp img { transform: scale(1.74);');
    expect(styles).toContain('grid-template-columns: repeat(4,minmax(0,1fr)); grid-template-rows: minmax(0,1fr);');
    expect(concept).not.toContain('Stile di combattimento');
    expect(concept).not.toContain('<small>Mischia</small>');
    expect(concept).not.toContain('<small>Distanza</small>');
    expect(concept).not.toContain('<small>Oggetti magici</small>');
    const layout = readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js', 'utf8');
    const rest = readFileSync('src/app/features/home/footerShortcuts/rest/rest.controller.js', 'utf8');
    const wallet = readFileSync('src/app/features/home/footerShortcuts/wallet/wallet.controller.js', 'utf8');
    expect(layout).toContain("dataset: { rest: 'choose' }");
    expect(layout).toContain("label: 'Trova oggetto'");
    expect(layout).toContain("dataset: { addLoot: '' }");
    expect(layout).not.toContain("homeFooterShortcuts.find((shortcut) => shortcut.key === 'pay')");
    expect(layout).not.toContain("homeFooterShortcuts.find((shortcut) => shortcut.key === 'receive')");
    expect(layout).toContain("label: 'Cerca Dungeon'");
    expect(layout).toContain("dataset: { navigate: 'game-rooms' }");
    expect(layout).toContain("label: 'Compendio'");
    expect(layout).toContain("dataset: { navigate: 'dnd-catalog' }");
    expect(layout).not.toContain("dataset: { moneyAction: 'choose' }");
    expect(layout).not.toContain("label: 'Monete'");
    expect(layout).toContain("configuration.presentation === 'concept'");
    expect(rest).toContain('export async function handleRestChoiceShortcut');
    expect(rest).toContain('export function getRestRecoveryPreview');
    expect(rest).toContain('Nessun recupero disponibile al momento.');
    expect(wallet).toContain('export async function handleWalletChoiceShortcut');
    expect(wallet).toContain("await handleWalletShortcut(direction, context)");
    expect(concept).not.toContain('Peso trasportato');
    expect(concept).not.toContain('calcCarriedWeight(items)');
    expect(concept).toContain('title="Ispirazione"');
    expect(concept).toContain("data.inspiration ? '★' : '☆'");
    expect(concept).toContain('data-edit-character aria-label="Modifica personaggio"');
    expect(styles).toContain('.concept-roll-list button i.is-mastered { border-color: var(--gold-400); background: var(--gold-400);');
    expect(concept).not.toContain('class="concept-save__rank"');
    expect(styles).toContain('.concept-saves .concept-roll-list button');
    expect(styles).toContain('grid-template-rows: minmax(138px,1fr) 68px 92px 94px 118px 84px;');
    expect(styles).toContain(".concept-dashboard--no-spells { grid-template-rows: minmax(138px,1fr) 68px 92px 94px 118px 84px;");
    expect(styles).toContain('.concept-profile-row .concept-panel > :not(header) { max-height: calc(100% - 6px);');
    expect(styles).toContain('.concept-equipment > .concept-equipment-body { box-sizing: border-box; height: calc(100% - 6px); max-height: calc(100% - 6px);');
    expect(concept).toContain('concept-combat-stat concept-combat-stat--armor');
    expect(concept).toContain('concept-combat-stat concept-combat-stat--speed');
    expect(concept).toContain("str: 'Forza'");
    expect(concept).toContain("dex: 'Destrezza'");
    expect(concept).toContain("con: 'Costituzione'");
    expect(styles).toContain('.concept-profile-row { grid-template-columns: minmax(0,5.8fr) minmax(0,4.2fr);');
    expect(styles).toContain('.concept-profile-popover { position: fixed;');
    expect(styles).toContain(".concept-profile-popover[data-placement='right']::before");
    expect(styles).not.toContain('sfondo_nuova_home.png');
    expect(controller).toContain('const positionProfileTooltip = (card) =>');
    expect(controller).toContain("placement = 'bottom'");
    expect(controller).toContain("profilePopover.className = 'concept-profile-popover'");
    expect(concept).toContain('class="concept-identity-strip__lead"');
    expect(concept).toContain('class="concept-identity-strip__details"');
    expect(concept).toContain('class="concept-identity-strip__metrics"');
    expect(concept).toContain('ui-choice-card ui-choice-card--wide');
    expect(concept).not.toContain('<span>Apri</span>');
    expect(concept).toContain("data.class_name ?? data.class_archetype");
    expect(styles).toContain('grid-template-columns: repeat(4,minmax(0,1fr)); grid-template-rows: minmax(0,1fr);');
    expect(styles).toContain('grid-template-columns: repeat(6,minmax(0,1fr)); grid-template-rows: minmax(0,1fr);');
    expect(styles).toContain('.concept-skills .concept-roll-list button span { font: 760 .79rem');
    expect(styles).toContain('grid-template-columns: minmax(0,65fr) minmax(220px,35fr);');
    expect(styles).toContain('.concept-status-grid { grid-template-columns: minmax(0,1fr); grid-template-rows: repeat(3,minmax(0,1fr));');
    expect(styles).toContain('.concept-spell-filters { position: absolute; left: 50%;');
    expect(concept).toContain("pp: 'Platino', gp: 'Oro', sp: 'Argento', cp: 'Rame'");
    expect(concept).toContain('concept-health__body concept-health-grid');
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).toContain('showFooter: attackDetail');
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetailActions.controller.js', 'utf8')).not.toContain('shortcutSize = button.dataset.conceptCardDetail');
    expect(readFileSync('src/app/features/home/shortcuts/resources/resources.controller.js', 'utf8')).toContain('openResourceDetails(resource);');
    expect(readFileSync('src/app/features/home/shortcuts/spells/spells.controller.js', 'utf8')).toContain('shortcutSize: false');
    expect(readFileSync('src/app/features/home/shortcuts/resources/modals.js', 'utf8')).toContain("shortcutSize ? 'modal-card--shortcut-size' : ''");
    expect(readFileSync('src/app/features/home/shortcuts/spells/quickDetail/quickDetail.controller.js', 'utf8')).toContain("shortcutSize ? 'modal-card--shortcut-size' : ''");
  });
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/features/home/displayCharacter/displayCharacter.view.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });
  it('renders focused proficiency and death-save actions in the profile overview', () => {
    const source = readFileSync('src/app/features/home/displayCharacter/displayCharacter.view.js', 'utf8');
    const styles = readFileSync('src/styles/core/base.css', 'utf8')
      + readDisplayCharacterStyles()
      + readInventoryStyles();
    expect(source).toContain('data-manage-death-saves');
    expect(source).toContain('profile-status-card--proficiencies');
    expect(source).toContain('profile-status-card--background');
    expect(source).toContain('character-profile-body');
    expect(styles).toContain('container-type: inline-size');
    expect(styles).toContain('@container (max-width: 430px)');
    expect(source).toContain('status-launch-card--concentration');
    expect(source).toContain('class="character-identity__kicker"');
    expect(source).toContain('class="character-level-seal"');
    expect(source).toContain('character-identity__kicker--background');
    expect(source).toContain('character-identity__kicker--alignment');
    expect(source).toContain('character-proficiency-badge');
    expect(source).toContain('<small>Bonus competenza</small>');
    expect(source).toContain('character-identity__kicker character-identity__kicker--race');
    expect(source).not.toContain("<small>Background</small><strong>${data.background ?? '-'}</strong>");
    expect(source).not.toContain("<small>Razza</small><strong>${data.race ?? '-'}</strong>");
    expect(source).not.toContain('meta-tag--background');
    expect(source).toContain('profile-status-card__label">Background');
    expect(source).toContain('profile-status-card__label">Competenze');
    expect(source).toContain('inspiration-quick-toggle');
    expect(source).toContain("${hasConcentration ? 'Attiva' : 'Non attiva'}");
    expect(styles).toMatch(/\.character-meta\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;/s);
    expect(styles).toContain('grid-template-columns: minmax(112px, 1fr)');
    expect(styles).toMatch(/\.profile-status-card__label\s*\{[^}]*white-space:\s*nowrap;[^}]*\}/s);
    expect(styles).not.toMatch(/\.profile-status-card__label\s*\{[^}]*text-overflow:\s*ellipsis;/s);
    expect(source).toContain('aria-label="Stati rapidi del personaggio"');
    expect(source).toContain('status-launch-card--conditions');
    expect(source).toContain('status-launch-card--weakness');
    expect(source).not.toContain('character-proficiency-section');
    expect(source).toContain('data-proficiency-tab="fighting-styles"');
    expect(source).toContain('const currentWeakness = weakPoints > 0');
    expect(source).toContain('data-upload-avatar');
    expect(source).toContain('const initiativeRollKey = configuredInitiativeIndex >= 0');
    expect(source).toContain('data-special-skill-card="${escapeHtml(initiativeRollKey)}"');
  });

  it('builds a dynamic quick-resource summary without class-specific values', () => {
    const html = buildQuickResourceSummary([
      { id: 'pool', name: 'Punti Focus', resource_type: 'pool', max_uses: 5, used: 2, reset_on: 'short_rest' },
      { id: 'child', name: 'Colpo focalizzato', parent_resource_id: 'pool', max_uses: 0 },
      { id: 'passive', name: 'Vista acuta', resource_type: 'passive', max_uses: 0 }
    ]);
    expect(html).toContain('Punti Focus');
    expect(html).toContain('<strong>3</strong><small>/5</small>');
    expect(html).toContain('Riposo breve');
    expect(html).toContain('data-open-quick-resources');
    expect(html).not.toContain('Colpo focalizzato');
    expect(html).not.toContain('Vista acuta');
  });

  it('normalizes persisted dashboard preferences and falls back safely', () => {
    const storage = { getItem: () => JSON.stringify({ variant: 'classic', navigation: 'compact' }) };
    expect(readSheetLayoutPreference(storage)).toEqual({ variant: 'classic', navigation: 'compact' });
    expect(readSheetLayoutPreference({ getItem: () => JSON.stringify({ variant: 'modern', navigation: 'expanded' }) })).toEqual({ variant: 'modern', navigation: 'expanded' });
    expect(readSheetLayoutPreference({ getItem: () => '{broken' })).toEqual({ variant: 'modern', navigation: 'compact' });
  });

  it('renders equipped items and the cached wallet in the compact home summary', () => {
    const html = buildEquipmentSummary([
      { id: 'sword', name: 'Spada lunga', category: 'weapon', equip_slots: ['main_hand'], image_url: 'https://example.com/sword.png' },
      { id: 'rope', name: 'Corda', category: 'gear', equip_slots: [] }
    ], { gp: 12, sp: 4, cp: 7, pp: 1 });
    expect(html).toContain('data-item-preview="sword"');
    expect(html).toContain('Spada lunga');
    expect(html).not.toContain('Corda');
    expect(html).toContain('data-open-quick-inventory');
    expect(html).toContain('<strong>12</strong>');
  });

  it('keeps the modern landscape home inside the viewport without page scrolling', () => {
    const styles = readFileSync('src/styles/features/home/experimentalDashboard.css', 'utf8');
    const compactLandscape = styles.slice(styles.indexOf('@media (min-width: 900px) and (max-height: 900px)'));
    expect(compactLandscape).toContain('--app-header-height: 52px');
    expect(compactLandscape).toContain('--game-footer-height: 50px');
    expect(compactLandscape).toContain('.home-column--center { height: 100%; overflow: hidden;');
    expect(compactLandscape).toContain('.character-sheet-card { height: 100%; padding: 8px; overflow: hidden;');
    expect(compactLandscape).toContain('grid-template-columns: repeat(7,minmax(0,1fr))');
    expect(compactLandscape).toContain('grid-template-columns: repeat(4,minmax(0,1fr))');
  });

  it('renders proficiency summaries without decorative diamonds', () => {
    const source = readFileSync('src/app/features/home/shortcuts/attacks/attacks.view.js', 'utf8');
    const attackSummary = source.slice(
      source.indexOf('<section class="attack-turn-summary"'),
      source.indexOf('<div class="attack-turn-summary__primary"')
    );
    expect(attackSummary).toContain('<small>Bonus competenza</small>');
    expect(attackSummary).not.toContain('◆');
  });

  it('renders the combat vitals panel with readable stats and preserved controls', () => {
    const source = readFileSync('src/app/features/home/displayCharacter/displayCharacter.view.js', 'utf8');
    const resourceSource = readFileSync('src/app/features/home/shortcuts/resources/resources.view.js', 'utf8');
    const styles = readFileSync('src/styles/core/base.css', 'utf8') + readDisplayCharacterStyles();
    expect(source).not.toContain('Difesa e vitalità');
    expect(source).toContain('class="combat-vitals-grid"');
    expect(source).toContain('class="combat-stat combat-stat--armor"');
    expect(source).toContain('data-roll-hit-dice');
    expect(source).toContain('data-edit-weakness');
    expect(source).toContain('data-manage-death-saves');
    expect(source).toContain('role="meter"');
    expect(source).toContain('data-edit-conditions');
    expect(source).toContain('weaknessLevelList.filter');
    expect(source).toContain('Punti ferita temporanei');
    expect(source).toContain('wildShapeBufferValue');
    expect(source).toContain("'PF temporanei · Forma selvatica'");
    expect(source).toContain('characterTempHpValue + wildShapeBufferValue');
    expect(source).toContain('Percezione passiva');
    expect(source).toContain('Scurovisione');
    expect(source).toContain('Dadi vita');
    expect(source).not.toContain('character-hp-actions character-hp-actions--inline');
    expect(resourceSource).toContain('buildResourcePool(res)');
    expect(resourceSource).not.toContain('data-edit-resource="${res.id}"');
    expect(resourceSource).not.toContain('data-delete-resource="${res.id}"');
    expect(source).toContain('wild-shape-card__main');
    expect(source).toContain('${wildShapeForms.length} forme disponibili');
    expect(source).toContain('PF ${activeWildShape.hpCurrent}/${activeWildShape.hpMax}');
    expect(source).toContain('effectiveArmorClass');
    expect(source).toContain('effectiveSpeed');
    expect(source).not.toContain('Math.max(Number(abilities.str)');
    expect(source).not.toContain('${weaknessEffectsTooltip}');
    expect(source).not.toContain('${conditionsEffectsTooltip}');
    expect(styles).toContain('.combat-vitals-grid');
    expect(readHomeThemeStyles()).toContain('.status-launch-card--weakness');
    expect(styles).toContain('@container (max-width: 470px)');
  });

  it('groups linked ability options under their parent resource', () => {
    const source = readFileSync('src/app/features/home/shortcuts/resources/resources.view.js', 'utf8');
    expect(source).toContain('resources.filter((resource) => !resource.parent_resource_id)');
    expect(source).toContain('child_resource_count');
    expect(source).toContain('opzioni');
  });


  it('renders distinct visual hierarchies for skills, attacks, and spells', () => {
    const source = `${readFileSync('src/app/features/home/displayCharacter/displayCharacter.view.js', 'utf8')}\n${readShortcutViews()}`;
    const styles = readFileSync('src/styles/core/base.css', 'utf8')
      + readFileSync('src/styles/features/home/layout.css', 'utf8')
      + readResourceStyles()
      + readRollShortcutStyles()
      + readJournalStyles()
      + readInventoryStyles()
      + readSpellStyles()
      + readFileSync('src/styles/shared/modals.css', 'utf8');
    const shortcutSources = buildHomeShortcutSources({
      savingThrows: 'saves',
      skills: 'skills',
      specialSkills: 'special',
      attacks: 'attacks',
      spells: 'spells',
      resources: 'resources',
      canPrepareSpells: true,
      canAddSpells: true,
      canSyncResources: true,
      canAddResources: true
    });
    const layout = buildHomeLayout('overview', shortcutSources);

    expect(layout).toContain('data-home-shortcut-sources');
    expect(layout).not.toContain('home-column--left');
    expect(layout).not.toContain('home-column--right');
    expect(layout).toContain('home-feature-panel--skills');
    expect(layout).toContain('home-feature-panel--attacks');
    expect(layout).not.toContain('home-feature-panel--cantrips');
    expect(layout).toContain('home-feature-panel--spells');
    expect(layout).toContain('home-feature-panel--saves');
    expect(layout).toContain('home-feature-panel--special-skills');
    expect(layout).toContain('home-feature-panel--resources');
    expect(layout).toContain('data-open-prepared-spells');
    expect(layout).toContain('data-add-spell');
    expect(layout).toContain('data-sync-catalog-resources');
    expect(layout).toContain('data-add-resource');
    expect(source).toContain('class="modifier-card modifier-card--interactive skill-card');
    expect(source).toContain("mastery ? 'Maestria' : proficient ? 'Competenza' : 'Prova base'");
    expect(source).toContain('class="spell-card__sigil attack-card__sigil"');
    expect(source).toContain('class="attack-card__damage"><small>Danni</small>');
    expect(source).toContain('class="spell-stats"');
    expect(source).toContain('class="spell-card__sigil"');
    expect(source).toContain('normalizeSpellSchool(spell.school)');
    expect(source).toContain('class="modifier-card modifier-card--interactive saving-throw-card');
    expect(source).toContain('class="modifier-card modifier-card--interactive skill-card special-skill-card');
    expect(source).toContain('class="resource-card__marker"');
    expect(source).toContain('class="resource-card__kind"');
    expect(source).toContain('<span class="resource-charge-label">Utilizzi</span>');
    expect(source).not.toContain('<span class="resource-charge-label">Cariche</span>');
    expect(source).not.toContain("res.resource_type === 'passive' ? 'Passiva'");
    expect(styles).toContain('.skill-card__status');
    expect(source).not.toContain('attack-card__icon');
    expect(styles).not.toContain('.attack-card__icon');
    expect(source).not.toContain('spell-card__level');
    expect(source).toContain('aria-label="Incantesimo di ${level}° livello"');
    expect(source).not.toContain("`${level}°` : '0'");
    expect(styles).toContain('.spell-card-actions');
    expect(styles).toContain('gap: 9px');
    expect(styles).toContain('.saving-throw-card__status');
    expect(styles).toContain('.special-skill-card.modifier-card');
    expect(styles).toContain('.home-feature-panel--resources .resource-card');
    expect(styles).not.toContain('#6542a6');
    expect(source).toContain('class="detail-section proficiency-overview"');
    expect(source).toContain('class="tab-bar proficiency-tab-bar"');
    expect(source).not.toContain('equipment-management');
    expect(source).not.toContain('data-open-equipment-mannequin');
    expect(source).not.toContain('data-add-equip');
    expect(styles).toContain('.proficiency-tab-bar .tab-bar__button.is-active');
    expect(styles).toContain('.equipped-item-card.resource-card');
    expect(styles).toContain('.modal-card--equipment-mannequin');
    expect(styles).toContain('.equipment-mannequin__wardrobe-item.is-selected');
    expect(styles).toContain('.equipment-mannequin__load');
    expect(styles).toContain('.equipment-mannequin__item-image');
    expect(styles).toContain('.modal-card .field input:not(.number-stepper input):focus');
    expect(readFileSync('src/styles/core/tokens.css', 'utf8')).toContain('--section-teal: var(--teal-650)');
    expect(styles).toContain('.home-feature-panel {');
    expect(styles).toContain('inset 0 4px 0 var(--feature-color)');
    expect(styles).toContain('.journal-section-card--entries');
    expect(source).toContain('attack-action-button--damage');
    expect(source).not.toContain('attack-action-button--mode');
    expect(source).not.toContain('const WEAPON_MODE_ICON');
    expect(readFileSync('src/app/features/home/shortcuts/inventory/itemDetail.controller.js', 'utf8')).toContain('weapon-grip-picker');
    expect(source).toContain('attack-action-button__svg');
    expect(styles).toContain('.modifier-card--mastery .skill-card__status::before');
    expect(styles).toContain('.modifier-card--proficiency .saving-throw-card__status::before');
    expect(styles).toContain('.spell-prepared-list__card.resource-card');
    expect(styles).toContain('inset 3px 0 0 rgb(var(--teal-650-rgb) / 0.68)');
    expect(styles).toContain('.home-feature-panel--resources .resource-card');
    expect(styles).toContain('inset 3px 0 0 rgb(var(--green-600-rgb) / 0.68)');
    expect(styles).toContain('background: var(--color-surface-alt)');
    expect(source).not.toContain('data-add-equip');
    expect(styles).toContain('.attack-card.modifier-card:not(.resource-card) .attack-card__title');
    expect(styles).toContain('grid-template-areas:');
    expect(styles).toContain('\"sigil title\"');
    expect(styles).toContain('.home-feature-panel--spells .charge-indicator--used');
    expect(styles).toContain('background: #d9655b');
  });

  it('renders unarmed attacks alongside equipped weapons', () => {
    const source = readFileSync('src/app/features/home/shortcuts/attacks/attacks.view.js', 'utf8');
    expect(source).toContain('const unarmedAttacks = Array.isArray(data.unarmed_attacks)');
    expect(source).toContain('data-roll-attack="unarmed:${index}"');
    expect(source).toContain('data-roll-damage="unarmed:${index}"');
    expect(source).toContain('Colpo senz’arma');
    expect(source).toContain('calculateUnarmedAttackBonuses(data, attack)');
    expect(source).toContain('caratteristica ${escapeHtml(abilityLabel)}');
  });

  it('shows editable general modifiers in the related play shortcuts', () => {
    const source = [
      readFileSync('src/app/features/home/shortcuts/attacks/attacks.view.js', 'utf8'),
      readFileSync('src/app/features/home/shortcuts/skills/skills.view.js', 'utf8'),
      readFileSync('src/app/features/home/shortcuts/savingThrows/savingThrows.view.js', 'utf8')
    ].join('\n');
    const styles = readHomeThemeStyles();
    expect(source).toContain('const generalBonus = Number(data.skill_check_bonus) || 0');
    expect(source).toContain('const generalBonus = Number(data.saving_throw_bonus) || 0');
    expect(source).toContain('data-edit-general-modifier="skills"');
    expect(source).toContain('data-edit-general-modifier="savingThrows"');
    expect(source).toContain('data-edit-general-modifier="damage"');
    expect(source).toContain('const hasConfiguredAttacks = Boolean(');
    expect(styles).toContain('.roll-general-modifier');
    expect(styles).toContain('.attack-turn-summary__edit');
  });
});
