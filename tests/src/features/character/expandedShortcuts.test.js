import {describe,it,expect} from 'vitest';
import {buildResourceFacts} from '../../../../src/app/features/home/shortcuts/resources/modals.js';
import {buildAttackSection} from '../../../../src/app/features/home/shortcuts/attacks/attacks.view.js';
import {readFileSync} from 'node:fs';
const readPlayCardSources = () => [
  'src/app/features/home/displayCharacter/layout/catalogLayout.view.js',
  'src/app/features/home/shortcuts/shared/playCardUtils.js',
  'src/app/features/home/shortcuts/attacks/attacks.controller.js',
  'src/app/features/home/shortcuts/spells/spells.view.js',
  'src/app/features/home/shortcuts/resources/resources.view.js'
].map((path) => readFileSync(path, 'utf8')).join('\n');
const readFilterSources = () => [
  'src/app/features/home/shortcuts/shared/shortcutUi.js',
  'src/app/features/home/shortcuts/shared/constants.js',
  'src/app/features/home/shortcuts/skills/filters.js',
  'src/app/features/home/shortcuts/savingThrows/filters.js'
].map((path) => readFileSync(path, 'utf8')).join('\n');

describe('expanded shortcut reference',()=>{
  it('summarizes actual resource values and recovery without assuming missing data',()=>{
    const html=buildResourceFacts({max_uses:3,used:1,cast_time:'Reazione',reset_on:'long_rest',damage_dice_notation:'2d6',damage_modifier:2});
    expect(html).toContain('2 / 3');
    expect(html).toContain('Riposo lungo');
    expect(html).toContain('2d6 +2');
    expect(html).not.toContain('Costo');
  });
  it('escapes custom descriptions and hides empty recovery values',()=>{
    const html=buildResourceFacts({cast_time:'<script>',recovery_short:0});
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('Recupero breve');
  });
  it('expresses pool recovery as a percentage and keeps its progress in play cards',()=>{
    const html=buildResourceFacts({resource_type:'pool',max_uses:20,used:5,recovery_short:5,recovery_long:20});
    const cards=readPlayCardSources();
    expect(html).toContain('<dd>25%</dd>');
    expect(html).toContain('<dd>100%</dd>');
    expect(html).not.toContain('cariche');
    expect(cards).toContain("poolProgress.className = 'play-card__pool-progress'");
    expect(cards).toContain("poolLine.className = 'play-card__pool-line'");
    expect(cards).toContain("'play-card__pool-percent'");
    expect(cards).toContain('if (count && !pool)');
  });
  it('renders a weapon image only for supported image URLs',()=>{
    const character={data:{abilities:{str:16}}};
    const item={id:'w',name:'Arma',category:'weapon',equipable:true,equip_slots:['main-hand'],weapon_range:'melee',image_url:'https://example.com/sword.png'};
    expect(buildAttackSection(character,[item])).toContain('data-attack-item-image');
    expect(buildAttackSection(character,[{...item,image_url:'javascript:alert(1)'}])).not.toContain('data-attack-item-image');
  });
  it('keeps the attack count clean and renames the spell shortcut',()=>{
    const character={data:{extra_attacks:2,abilities:{str:16}}};
    const html=buildAttackSection(character,[]);
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const spellsShortcut=readFileSync('src/app/features/home/shortcuts/spells/index.js','utf8');
    const sections=readFileSync('src/app/features/home/shortcuts/spells/spells.view.js','utf8');
    expect(html).toContain('<strong>3</strong>');
    expect(html).not.toContain('Attacco Extra');
    expect(spellsShortcut).toContain("title: 'Lista incantesimi'");
    expect(layout).not.toContain("'Lancia incantesimi', 'Magie e slot'");
    expect(sections).not.toContain('buildCompactSpellSlots(character)');
  });
  it('opens a dedicated attack configurator for unarmed attacks and inventory weapons',()=>{
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const attackController=readFileSync('src/app/features/home/shortcuts/attacks/attacks.controller.js','utf8');
    const editor=readFileSync('src/app/features/home/shortcuts/attacks/attacks.controller.js','utf8');
    expect(layout).toContain("configure.textContent = 'Configura attacco'");
    expect(layout).toContain('configuration.onConfigureAttack()');
    expect(attackController).toContain('openAttackConfigurator(character, items');
    expect(attackController).toContain('openEquipmentMannequin({');
    expect(editor).toContain('export async function openAttackConfigurator');
    expect(editor).toContain('Aggiungi attacco senz’armi');
    expect(editor).toContain("item.category === 'weapon' && item.equipable");
  });
  it('keeps parent ability cards option-first and exposes the eight-action footer',()=>{
    const cards=readPlayCardSources();
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const footer=readFileSync('src/app/features/home/footerShortcuts/registry.js','utf8')
      + readFileSync('src/app/features/home/footerShortcuts/dice/index.js','utf8')
      + readFileSync('src/app/features/home/footerShortcuts/rest/index.js','utf8')
      + readFileSync('src/app/features/home/footerShortcuts/wallet/index.js','utf8')
      + readFileSync('src/app/features/home/footerShortcuts/loot/index.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(cards).toContain('if (dice && !options)');
    expect(cards).toContain("options ? 'Scegli opzione'");
    ['Dadi','Riposo breve','Riposo lungo','Paga','Ricevi','Loot rapido'].forEach(label=>expect(footer).toContain(`'${label}'`));
    expect(layout).not.toContain("['−', 'Danno'");
    expect(layout).not.toContain("['+', 'Cura'");
    expect(layout).toContain("toolbar.className = 'sheet-quickbar sheet-action-footer'");
    expect(layout).toContain("toolbar.dataset.sheetActionFooter = ''");
    expect(layout).toContain("button.dataset.gameAction = ''");
    expect(layout).toContain('layout.after(toolbar)');
    expect(layout).not.toContain('layout.append(toolbar)');
    expect(styles).toContain('grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr) var(--game-footer-height)');
    expect(styles).toContain('grid-column: 1 !important; grid-row: 2');
  });
  it('surfaces saving throws and labeled weapon facts in shortcut card footers',()=>{
    const sections=readFileSync('src/app/features/home/shortcuts/resources/resources.view.js','utf8')
      + readFileSync('src/app/features/home/shortcuts/spells/spells.view.js','utf8');
    const cards=readPlayCardSources();
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(sections).toContain('data-resource-saving-throw');
    expect(sections).toContain('data-spell-saving-throw');
    expect(cards).toContain('savingThrowInfo(card.dataset.resourceSavingThrow)');
    expect(cards).toContain('savingThrowInfo(card.dataset.spellSavingThrow)');
    expect(cards).toContain("weaponFact('Gittata', rangeLabel)");
    expect(cards).toContain("weaponFact(ammoLabel, ammoValue)");
    expect(cards).toContain("weaponFact('Impugnatura', gripLabel)");
    expect(styles).toContain('.play-card__saving-throw');
    expect(styles).toContain('.play-card__weapon-fact');
  });
  it('unifies consumable and always-active powers under one sticky filter',()=>{
    const sections=readFileSync('src/app/features/home/shortcuts/resources/resources.view.js','utf8');
    const cards=readPlayCardSources();
    const catalog=readFileSync('src/app/features/home/displayCharacter/layout/catalogLayout.view.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(sections).toContain('data-resource-damage-type');
    expect(cards).toContain("if (castTime)");
    expect(cards).toContain("card.dataset.resourceAction = castTime || ''");
    expect(cards).toContain("card.dataset.resourceKind = isAlwaysActive ? 'always' : 'consumable'");
    expect(cards).toContain('appendDamageTypeLabel(diceAction, damageType)');
    expect(cards).toContain('appendDamageTypeLabel(damageAction, spellDamageType)');
    expect(cards).toContain("footer.addEventListener('click', (event) => event.stopPropagation())");
    expect(catalog).toContain("grid.className = 'resource-list resource-list--compact resource-catalog-grid'");
    expect(styles).toContain(".catalog-page > .resource-action-filters");
    expect(styles).toContain('position: sticky; top: 0;');
    expect(styles).toContain('.resource-kind-filters');
    expect(styles).toContain('.play-card__button-damage-type');
  });
  it('keeps saving throws only in the spell footer, not in facts or detail metadata',()=>{
    const sections=readFileSync('src/app/features/home/shortcuts/spells/spells.view.js','utf8');
    const cards=readPlayCardSources();
    const modals=readFileSync('src/app/features/home/shortcuts/spells/quickDetail/quickDetail.controller.js','utf8');
    expect(sections).toContain("[['Tempo', spell.cast_time], ['Gittata', spell.range], ['Componenti', spell.components], ['Durata', spell.duration]]");
    expect(sections).toContain('data-spell-damage-type');
    expect(cards).toContain('savingThrowInfo(card.dataset.spellSavingThrow)');
    expect(modals).not.toContain("<dt>Tiro salvezza</dt>");
    expect(modals).not.toContain("<dt>Tipo di danno</dt>");
  });
  it('adds the active character name to every root shortcut title',()=>{
    const home=readFileSync('src/app/features/home/displayCharacter/displayCharacter.controller.js','utf8');
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    expect(home).toContain("characterName: activeCharacter?.name || ''");
    expect(layout).toContain('const dialogTitle = characterName ? `${title} di ${characterName}` : title');
    expect(layout).toContain('heading.textContent = dialogTitle');
  });
  it('styles lateral shortcuts as compact command menus matching the footer shell',()=>{
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const sections=readFileSync('src/app/features/home/displayCharacter/displayCharacter.view.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(layout).not.toContain("'Competenze', 'Lingue e competenze extra'");
    expect(layout).not.toContain('proficiencyShortcut');
    expect(sections).not.toContain('character-proficiency-section');
    expect(sections).toContain('data-show-proficiencies');
    expect(sections).toContain('proficiency-modal__hero');
    expect(sections).toContain('Competenze e conoscenze');
    expect(styles).toContain('.modal-card--proficiencies .proficiency-tab-bar');
    expect(styles).toContain('.proficiency-modal__hero-icon');
    expect(styles).toContain('margin-bottom: 3px;');
    expect(styles).toContain(".home-layout.sheet-dashboard :is(.sheet-shortcuts--left,.sheet-shortcuts--right)");
    expect(styles).toContain('background: rgb(var(--paper-50-rgb) / .96)');
    expect(styles).toContain('border-radius: 20px');
  });
  it('uses contextual loaders and integrates the transaction ledger below coins',()=>{
    const inventory=readFileSync('src/app/features/home/shortcuts/inventory/index.js','utf8');
    const views=readFileSync('src/app/features/home/shortcuts/shared/shortcutUi.js','utf8');
    const familiarsShortcut=readFileSync('src/app/features/home/shortcuts/familiars/index.js','utf8');
    const inventoryFeature=readFileSync('src/app/features/home/shortcuts/inventory/inventory.controller.js','utf8');
    const familiars=readFileSync('src/app/features/home/shortcuts/familiars/familiars.controller.js','utf8');
    const journal=readFileSync('src/app/features/home/shortcuts/journal/journal.controller.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(inventory).toContain("showShortcutLoader(host, 'Caricamento inventario')");
    expect(views).toContain('export function showShortcutLoader');
    expect(views).toContain("host.closest('.modal-body') || host");
    expect(inventory).toContain("moneyPage.append(wallet, transactions)");
    expect(inventory).not.toContain("{ key: 'transactions', label: 'Transazioni'");
    expect(styles).toContain('.shortcut-context-loader__spinner');
    expect(styles).toContain('.sheet-detail .modal-body.is-context-loading');
    expect(styles).not.toContain('.sheet-detail > .shortcut-context-loader { border-radius: inherit; }');
    expect(styles).toContain('grid-auto-flow: row; place-items: center; align-content: center; justify-content: center');
    expect(styles).toContain('.shortcut-context-loader > span:last-child { display: grid; justify-items: center;');
    expect(styles).toContain('.inventory-money-workspace');
    expect(views).toContain("loader.classList.add('is-leaving')");
    expect(styles).toContain('.shortcut-context-loader.is-leaving { opacity: 0; pointer-events: none; }');
    expect(views).toContain("host.dataset.shortcutChanged !== 'true'");
    expect(inventory).toContain('bindShortcutRefreshOnClose(dialog, host, configuration.onRefresh)');
    expect(familiarsShortcut).toContain('bindShortcutRefreshOnClose(dialog, host, configuration.onRefresh');
    expect(inventoryFeature).toContain("container.dataset.shortcutChanged = 'true'");
    expect(familiars).toContain("container.dataset.shortcutChanged = 'true'");
    expect(journal).toContain("container.dataset.shortcutChanged = 'true'");
  });
  it('keeps preparation scrollable and restores tablet recovery gestures',()=>{
    const home=readFileSync('src/app/features/home/footerShortcuts/rest/rest.controller.js','utf8');
    const detail=readFileSync('src/app/shared/modal/sheetDetail.js','utf8');
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    const diceStyles=readFileSync('src/styles/shared/diceRoller.css','utf8');
    expect(detail).toContain("detailClasses.includes('modal-card--prepared-spells')");
    expect(detail).toContain("dialog.classList.toggle('sheet-detail--preparing', isPreparationView)");
    expect(home).toContain("container?.querySelector(\"dialog.sheet-detail[data-sheet-panel='Lancia incantesimi']\")");
    expect(home).toContain('spellShortcut.showModal()');
    expect(home.indexOf('spellShortcut.showModal()')).toBeLessThan(home.lastIndexOf('await openPreparedSpellsModal(afterMastery'));
    expect(styles).toContain(".sheet-detail--preparing .sheet-modal-actions > [data-add-spell] { display: none !important; }");
    expect(styles).toContain('.sheet-detail--preparing .prepared-spells-modal__catalog');
    expect(styles).toContain('touch-action: pan-y; -webkit-overflow-scrolling: touch;');
    expect(layout).toContain('function installSheetPullToRefresh(scroller)');
    expect(layout).toContain('threshold: SHEET_PULL_THRESHOLD');
    expect(layout).toContain('window.location.reload()');
    expect(layout).toContain("document.querySelector('#dice-overlay:not([hidden])')");
    expect(diceStyles).toMatch(/#dice-overlay #diceRoller,[\s\S]*#dice-overlay #canvas \{[\s\S]*touch-action: none;/);
  });
  it('keeps spell slot charges circular and easy to scan',()=>{
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(styles).toContain('flex: 0 0 15px');
    expect(styles).toContain('aspect-ratio: 1');
    expect(styles).toContain('border-radius: 50%');
  });
  it('filters skill cards by proficiency rank without a redundant hint',()=>{
    const sections=readFileSync('src/app/features/home/shortcuts/skills/skills.view.js','utf8');
    const groups=readFilterSources();
    const layout=readFileSync('src/app/features/home/displayCharacter/layout/sheetLayout.controller.js','utf8');
    const styles=readFileSync('src/styles/features/home/fantasyTheme.css','utf8');
    expect(sections).toContain('data-skill-rank="${rank}" data-skill-ability="${skill.ability}"');
    expect(sections).toContain('data-skill-rank="${rank}" data-skill-ability="${abilityKey}"');
    expect(groups).toContain('export function installSkillRankFilters');
    ['Competenza','Maestria','FOR','DES','COS','INT','SAG','CAR'].forEach(label=>expect(groups).toContain(`'${label}'`));
    expect(groups).not.toContain("['untrained', 'Non competenza']");
    expect(groups).toContain("activeRank = activeRank === value ? '' : value");
    expect(groups).toContain("activeAbility = activeAbility === value ? '' : value");
    expect(groups).toContain("buildDivisionHeader('Tiri speciali'");
    expect(groups).not.toContain("button.setAttribute('role','tab')");
    expect(layout).toContain("if (title === 'Tiri Abilità') installSkillRankFilters(node, configuration.proficiencyBonus, configuration.abilityModifiers)");
    expect(layout).not.toContain('Scegli una prova per aprire il tiro. Il bonus è già calcolato.');
    expect(styles).toContain('.skill-filter-toolbar');
    expect(styles).toContain('.skill-card.is-filtered-out');
    expect(styles).toContain('flex-direction: column; align-items: center; justify-content: center');
  });
  it('orders the roll filters and keeps rank cards free of numeric counters',()=>{
    const groups=readFilterSources();
    const proficiency=groups.indexOf("filters.append(createProficiencyCard(proficiencyBonus))");
    const ability=groups.indexOf("filters.append(buildFilterGroup('Caratteristica', 'ability', ABILITY_FILTER_OPTIONS))");
    const general=groups.indexOf('filters.append(generalModifier)', ability);
    const rank=groups.indexOf("filters.append(buildFilterGroup('Grado', 'rank', rankOptions))");
    expect(proficiency).toBeGreaterThan(-1);
    expect(proficiency).toBeLessThan(ability);
    expect(ability).toBeLessThan(general);
    expect(general).toBeLessThan(rank);
    expect(groups).toContain("button.innerHTML = kind === 'ability'");
    expect(groups).not.toContain("kind === 'ability' ? (abilityModifiers[value] ?? '—') : count");
    expect(groups).toContain('card.innerHTML = `<small>Bonus competenza</small><strong>${proficiencyBonus}</strong>`');
  });
});
