import { abilityShortLabel, savingThrowList, skillList } from '../../../shared/constants/character.js';
import { getEquipSlots } from '../../../shared/domain/equipment.js';
import { escapeHtml, sanitizeImageUrl } from '../../../shared/utils/html.js';
import {
  calculateArmorClass,
  calculateSkillModifier,
  formatModifier,
  formatSigned,
  getAbilityModifier,
  normalizeNumber
} from '../../../shared/utils/character.js';
import { coinIcons } from '../shortcuts/inventory/wallet/coinAssets.constants.js';
import { calculateUnarmedAttackBonuses, getWeaponDamageModes } from '../shortcuts/attacks/index.js';
import { buildSpellDamageOverlayConfig } from '../shortcuts/spells/spells.model.js';

const abilityNames = Object.freeze({ str: 'FOR', dex: 'DES', con: 'COS', int: 'INT', wis: 'SAG', cha: 'CAR' });
const abilityOrder = Object.freeze(['str', 'dex', 'con', 'int', 'wis', 'cha']);
const panelIcons = Object.freeze({
  Attacchi: '⚔',
  'Abilità & Poteri': '♨',
  'Lancia incantesimi': '▤',
  'Tiri salvezza': '⬡',
  'Tiri Abilità': '♟',
  Inventario: '▣'
});

function panelButton(title, label = 'Dettaglio') {
  return `<button class="concept-section-link" type="button" data-concept-panel="${escapeHtml(title)}" aria-label="${escapeHtml(label)} ${escapeHtml(title)}"><span>${escapeHtml(label)}</span><b aria-hidden="true">›</b></button>`;
}

function orderByPreference(entries, preferredOrder = [], getKey = (entry) => entry.id) {
  const rank = new Map(preferredOrder.map((id, index) => [String(id), index]));
  return [...entries].sort((left, right) => {
    const leftRank = rank.get(String(getKey(left)));
    const rightRank = rank.get(String(getKey(right)));
    if (leftRank === undefined && rightRank === undefined) return 0;
    if (leftRank === undefined) return 1;
    if (rightRank === undefined) return -1;
    return leftRank - rightRank;
  });
}

function buildOrderControls(group, id, canEditCharacter) {
  if (!canEditCharacter) return '';
  return `<span class="concept-card-order" aria-label="Cambia ordine">
    <button type="button" data-concept-move-group="${group}" data-concept-move-id="${escapeHtml(id)}" data-concept-move-direction="-1" aria-label="Sposta a sinistra">‹</button>
    <button type="button" data-concept-move-group="${group}" data-concept-move-id="${escapeHtml(id)}" data-concept-move-direction="1" aria-label="Sposta a destra">›</button>
  </span>`;
}

function normalizeFilterToken(value, fallback = 'azione') {
  return String(value || fallback).trim().toLocaleLowerCase('it');
}

function buildFilterGroup(section, key, label, options = []) {
  if (!options.length) return '';
  return `<div class="concept-filter-group" role="group" aria-label="${escapeHtml(label)}">
    <span class="concept-filter-group__label">${key === 'level' ? 'Liv.' : 'Tempo'}</span>
    <button type="button" data-concept-filter-section="${section}" data-concept-filter-key="${key}" data-concept-filter-value="all" aria-pressed="true">Tutti</button>
    ${options.map((option) => `<button type="button" data-concept-filter-section="${section}" data-concept-filter-key="${key}" data-concept-filter-value="${escapeHtml(option.value)}" aria-pressed="false">${escapeHtml(option.label)}</button>`).join('')}
  </div>`;
}

function getCastTimeOptions(entries = []) {
  const options = new Map();
  entries.forEach((entry) => {
    const label = String(entry.cast_time || 'Azione').trim() || 'Azione';
    options.set(normalizeFilterToken(label), label);
  });
  return [...options].map(([value, label]) => ({ value, label }));
}

function buildResourceCards(resources = [], preferredOrder = [], canEditCharacter = false) {
  const visible = orderByPreference(resources
    .filter((resource) => !resource.parent_resource_id && Number(resource.max_uses) > 0), preferredOrder);
  if (!visible.length) return '<p class="concept-empty">Nessuna risorsa configurata.</p>';
  return visible.map((resource) => {
    const maximum = Math.max(1, Number(resource.max_uses) || 1);
    const remaining = Math.max(0, maximum - Math.max(0, Number(resource.used) || 0));
    const damageNotation = String(resource.damage_dice_notation || '').trim();
    const dots = maximum <= 6
      ? `<span class="concept-use-dots" aria-hidden="true">${Array.from({ length: maximum }, (_, index) => `<i class="${index < remaining ? 'is-full' : ''}"></i>`).join('')}</span>`
      : `<span class="concept-use-bar" aria-hidden="true"><i style="width:${Math.round((remaining / maximum) * 100)}%"></i></span>`;
    const hasDice = Boolean(damageNotation);
    return `<article class="concept-mini-card concept-resource-card" data-concept-order-card="resources" data-concept-order-id="${escapeHtml(resource.id)}" data-concept-filter-cast="${escapeHtml(normalizeFilterToken(resource.cast_time))}">
      <button class="concept-card-identity" type="button" data-open-quick-resources data-quick-resource-id="${escapeHtml(resource.id)}">
        <span class="concept-mini-card__icon" aria-hidden="true">${panelIcons['Abilità & Poteri']}</span>
        <span class="concept-mini-card__copy"><strong>${escapeHtml(resource.name || 'Risorsa')}</strong>${dots}</span>
        <span class="concept-mini-card__value"><strong>${remaining}</strong>/${maximum}</span>
      </button>
      <span class="concept-card-actions">
        ${hasDice ? `<button type="button" data-roll-resource="${escapeHtml(resource.id)}"><small>Dadi</small><strong>${escapeHtml(damageNotation)}</strong></button>` : ''}
        <button type="button" data-use-resource="${escapeHtml(resource.id)}" ${remaining < 1 ? 'disabled' : ''}><small>${resource.resource_type === 'pool' ? 'Consuma' : 'Usa'}</small><strong>−1</strong></button>
      </span>
      ${buildOrderControls('resources', String(resource.id), canEditCharacter)}
    </article>`;
  }).join('');
}

function buildAttackCards(character, items = [], preferredOrder = [], canEditCharacter = false) {
  const data = character.data || {};
  const proficiency = normalizeNumber(data.proficiency_bonus) ?? 0;
  const proficiencies = data.proficiencies || {};
  const weapons = items.filter((item) => item.category === 'weapon' && (item.equipped || getEquipSlots(item).length));
  const unarmed = Array.isArray(data.unarmed_attacks) ? data.unarmed_attacks : [];
  const cards = weapons.map((weapon) => {
    const range = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
    const ability = weapon.attack_ability || (range === 'ranged' ? 'dex' : 'str');
    const proficient = weapon.weapon_type === 'simple'
      ? Boolean(proficiencies.weapon_simple)
      : weapon.weapon_type === 'martial' && Boolean(proficiencies.weapon_martial);
    const mode = getWeaponDamageModes(weapon)
      .find((entry) => entry.id === weapon.selected_damage_mode) || getWeaponDamageModes(weapon)[0] || {};
    const abilityModifier = getAbilityModifier(data.abilities?.[ability]) ?? 0;
    const attackBonus = Number(range === 'ranged' ? data.attack_bonus_ranged ?? data.attack_bonus : data.attack_bonus_melee ?? data.attack_bonus) || 0;
    const damageBonus = Number(range === 'ranged' ? data.damage_bonus_ranged ?? data.damage_bonus : data.damage_bonus_melee ?? data.damage_bonus) || 0;
    const hit = abilityModifier + (proficient ? proficiency : 0) + (Number(mode.attackModifier) || 0) + attackBonus;
    const damageModifier = abilityModifier + (Number(mode.damageModifier) || 0) + damageBonus;
    return {
      key: `weapon:${weapon.id ?? weapon.name}`,
      damageKey: `weapon:${weapon.id ?? weapon.name}:${mode.id || 'default'}`,
      name: weapon.name || 'Arma',
      meta: range === 'ranged' ? 'Distanza' : 'Mischia',
      hit: formatSigned(hit),
      damage: mode.damageDie ? `${mode.damageDie}${damageModifier ? ` ${formatSigned(damageModifier)}` : ''}` : '—',
      icon: '⚔'
    };
  });
  unarmed.forEach((attack, index) => {
    const stats = calculateUnarmedAttackBonuses(data, attack);
    cards.push({
      key: `unarmed:${index}`,
      damageKey: `unarmed:${index}`,
      name: attack.name || `Colpo senz’armi ${index + 1}`,
      meta: 'Mischia',
      hit: formatSigned(stats.attackTotal),
      damage: `${attack.damage || '—'}${stats.damageModifier ? ` ${formatSigned(stats.damageModifier)}` : ''}`,
      icon: '✊'
    });
  });
  if (!cards.length) return '<p class="concept-empty">Nessun attacco configurato.</p>';
  return orderByPreference(cards, preferredOrder, (attack) => attack.key).map((attack) => `<article class="concept-mini-card concept-attack-card" data-concept-order-card="attacks" data-concept-order-id="${escapeHtml(attack.key)}">
    <button class="concept-attack-card__identity" type="button" data-concept-panel="Attacchi" aria-label="Apri dettagli ${escapeHtml(attack.name)}">
      <span class="concept-mini-card__icon" aria-hidden="true">${attack.icon}</span>
      <span class="concept-mini-card__copy"><strong>${escapeHtml(attack.name)}</strong><small>${escapeHtml(attack.meta)}</small></span>
    </button>
    <span class="concept-attack-card__actions">
      <button type="button" data-roll-attack="${escapeHtml(attack.key)}"><small>Colpire</small><strong>${escapeHtml(attack.hit)}</strong></button>
      <button type="button" data-roll-damage="${escapeHtml(attack.damageKey)}"><small>Danni</small><strong>${escapeHtml(String(attack.damage))}</strong></button>
    </span>
    ${buildOrderControls('attacks', attack.key, canEditCharacter)}
  </article>`).join('');
}

function buildSpellCards(character, preferredOrder = [], canEditCharacter = false) {
  const spells = orderByPreference((Array.isArray(character.data?.spells) ? character.data.spells : [])
    .filter((spell) => spell.prep_state !== 'unprepared'), preferredOrder);
  if (!character.data?.is_spellcaster) return '<p class="concept-empty">Il personaggio non usa incantesimi.</p>';
  if (!spells.length) return '<p class="concept-empty">Nessun incantesimo preparato.</p>';
  return spells.map((spell) => {
    const level = Number(spell.level) || 0;
    const hasDamage = Boolean(buildSpellDamageOverlayConfig(spell, Number(spell.cast_level ?? level) || 0));
    return `<article class="concept-mini-card concept-spell-card" data-concept-order-card="spells" data-concept-order-id="${escapeHtml(spell.id)}" data-concept-filter-level="${level}" data-concept-filter-cast="${escapeHtml(normalizeFilterToken(spell.cast_time))}">
      <button class="concept-card-identity" type="button" data-spell-quick-open="${escapeHtml(spell.id)}">
        <span class="concept-mini-card__icon" aria-hidden="true">${level || '✦'}</span>
        <span class="concept-mini-card__copy"><strong>${escapeHtml(spell.name || 'Incantesimo')}</strong><small>${level ? `${level}° livello` : 'Trucchetto'} · ${escapeHtml(spell.cast_time || 'Azione')}</small></span>
      </button>
      <span class="concept-card-actions concept-spell-card__actions">
        ${spell.attack_roll ? `<button type="button" data-roll-attack="spell:${escapeHtml(spell.id)}"><small>Colpire</small><strong>TC</strong></button>` : ''}
        ${hasDamage ? `<button type="button" data-roll-damage="spell:${escapeHtml(spell.id)}"><small>Dadi</small><strong>DMG</strong></button>` : ''}
        ${level > 0
    ? `<button type="button" data-use-spell="${escapeHtml(spell.id)}"><small>Lancia</small><strong>${level}°</strong></button>`
    : `<button type="button" data-spell-quick-open="${escapeHtml(spell.id)}"><small>Lancia</small><strong>0°</strong></button>`}
      </span>
      ${buildOrderControls('spells', String(spell.id), canEditCharacter)}
    </article>`;
  }).join('');
}

function buildEquipment(items = [], canEditCharacter = false) {
  const equipped = items.filter((item) => item.equipped || getEquipSlots(item).length);
  if (!equipped.length) return '<p class="concept-empty">Nessun oggetto equipaggiato.</p>';
  return equipped.map((item) => {
    const image = sanitizeImageUrl(item.image_url);
    return `<article class="concept-equipment-card">
      <button class="concept-equipment-card__identity" type="button" data-item-preview="${escapeHtml(item.id)}">
        <span>${image ? `<img src="${image}" alt="" loading="lazy">` : '◇'}</span>
        <span><strong>${escapeHtml(item.name || 'Oggetto')}</strong><small>${escapeHtml(getEquipSlots(item).join(' · ') || item.category || 'Equipaggiato')}</small></span>
      </button>
      <button class="concept-equipment-card__remove" type="button" data-unequip-item="${escapeHtml(item.id)}" ${canEditCharacter ? '' : 'disabled'}>Rimuovi</button>
    </article>`;
  }).join('');
}

export function buildConceptHomeLayout(overview, shortcutSources) {
  return `<div class="home-layout concept-home"><main class="home-column home-column--center"><section class="concept-sheet">${overview}</section></main>${shortcutSources}</div>`;
}

export function buildConceptHomeOverview(character, canEditCharacter, items = [], resources = [], wallet = null) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const hp = data.hp || {};
  const currentHp = normalizeNumber(hp.current) ?? 0;
  const maxHp = normalizeNumber(hp.max) ?? 0;
  const hpPercent = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100))) : 0;
  const hitDice = data.hit_dice || {};
  const hitDiceMaximum = Math.max(0, Number(hitDice.max) || 0);
  const hitDiceRemaining = Math.max(0, hitDiceMaximum - (Number(hitDice.used) || 0));
  const proficiency = normalizeNumber(data.proficiency_bonus) ?? 0;
  const savingStates = data.saving_throws || {};
  const saveBonus = Number(data.saving_throw_bonus) || 0;
  const skillStates = data.skills || {};
  const masteryStates = data.skill_mastery || {};
  const skillBonus = Number(data.skill_check_bonus) || 0;
  const homeCardOrder = data.concept_home_order || {};
  const armorClass = calculateArmorClass(data, abilities, items);
  const initiative = normalizeNumber(data.initiative) ?? getAbilityModifier(abilities.dex) ?? 0;
  const initiativeRoll = (Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [])
    .find((entry) => String(entry?.name || '').trim().toLowerCase() === 'iniziativa');
  const initiativeRollKey = String(initiativeRoll?.id ?? 'default_initiative');
  const equipped = items.filter((item) => item.equipped || getEquipSlots(item).length);
  const conditions = Array.isArray(data.conditions) ? data.conditions : [];
  const weakPoints = Math.max(0, Math.min(6, Number(hp.weak_points) || 0));
  const deathSaveSuccesses = Math.max(0, Math.min(3, Number(data.death_saves?.successes) || 0));
  const deathSaveFailures = Math.max(0, Math.min(3, Number(data.death_saves?.failures) || 0));
  const avatar = sanitizeImageUrl(data.avatar_url);
  const selectedSkills = [...skillList]
    .sort((left, right) => Number(Boolean(skillStates[right.key])) - Number(Boolean(skillStates[left.key])));
  const className = data.class_name || 'Avventuriero';
  const archetype = data.class_archetype && data.class_archetype !== className ? data.class_archetype : '';
  const spellcasting = data.spellcasting || {};
  const spellAbilityModifier = spellcasting.ability ? getAbilityModifier(abilities[spellcasting.ability]) : null;
  const spellSaveDc = spellAbilityModifier === null ? '—' : 8 + proficiency + spellAbilityModifier;
  const spellAttackBonus = spellAbilityModifier === null ? '—' : formatSigned(proficiency + spellAbilityModifier);
  const spellSlots = spellcasting.slots || {};
  const spellSlotsMax = spellcasting.slots_max || {};
  const spellSlotEntries = Array.from({ length: 9 }, (_, index) => {
    const level = index + 1;
    const remaining = Math.max(0, Number(spellSlots[level]) || 0);
    const maximum = Math.max(remaining, Number(spellSlotsMax[level]) || 0);
    return { level, remaining, maximum };
  }).filter((entry) => entry.maximum > 0);
  const visibleResources = resources.filter((resource) => !resource.parent_resource_id && Number(resource.max_uses) > 0);
  const visibleSpells = (Array.isArray(data.spells) ? data.spells : []).filter((spell) => spell.prep_state !== 'unprepared');
  const resourceCastFilters = buildFilterGroup('resources', 'cast', 'Filtra risorse per tempo di lancio', getCastTimeOptions(visibleResources));
  const spellLevelFilters = buildFilterGroup('spells', 'level', 'Filtra incantesimi per livello', [...new Set(visibleSpells.map((spell) => Number(spell.level) || 0))]
    .sort((left, right) => left - right)
    .map((level) => ({ value: String(level), label: level ? `${level}°` : 'Trucchetti' })));
  const spellCastFilters = buildFilterGroup('spells', 'cast', 'Filtra incantesimi per tempo di lancio', getCastTimeOptions(visibleSpells));
  return `<div class="concept-dashboard ${data.is_spellcaster ? '' : 'concept-dashboard--no-spells'}">
    <header class="concept-character-header">
      <div class="concept-character-identity">
        <h1>${escapeHtml(character.name)}</h1>
        <p><strong>${escapeHtml(className)}</strong>${archetype ? `<span>·</span><strong>${escapeHtml(archetype)}</strong>` : ''}<span>•</span>${escapeHtml(data.race || 'Specie non definita')}</p>
      </div>
      <div class="concept-character-badges">
        ${canEditCharacter ? '<button class="concept-edit-character" type="button" data-edit-character><span aria-hidden="true">✎</span> Modifica personaggio</button>' : ''}
        <button class="concept-inspiration ${data.inspiration ? 'is-active' : ''}" type="button" data-toggle-inspiration aria-pressed="${Boolean(data.inspiration)}" aria-label="${data.inspiration ? 'Rimuovi' : 'Attiva'} ispirazione" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">★</span></button>
        <span class="concept-level"><small>Livello</small><strong>${escapeHtml(data.level ?? '—')}</strong></span>
        <span class="concept-proficiency-badge"><small>Competenza</small><strong>${formatSigned(proficiency)}</strong></span>
      </div>
    </header>

    <aside class="concept-portrait-slot" aria-label="Ritratto del personaggio">
      <button class="concept-avatar" type="button" ${canEditCharacter ? 'data-upload-avatar' : ''} aria-label="Ritratto di ${escapeHtml(character.name)}">${avatar ? `<img src="${avatar}" alt="">` : '<span aria-hidden="true">♙</span>'}</button>
    </aside>

    <section class="concept-panel concept-health" aria-labelledby="concept-health-title">
      <header><h2 id="concept-health-title">Salute e Combattimento</h2></header>
      <div class="concept-health__body">
        <div class="concept-hp"><div><small>Punti ferita</small><strong>${currentHp} <i>/ ${maxHp || '—'}</i></strong></div></div>
        <div class="concept-temp-hp"><small>PF temporanei</small><strong>${Math.max(0, Number(hp.temp) || 0)}</strong></div>
        <span class="concept-health-percent">${hpPercent}%</span>
        <div class="concept-health-bar"><i style="width:${hpPercent}%"></i></div>
        <div class="concept-combat-stat"><small>CA</small><strong>${armorClass ?? '—'}</strong></div>
        <button class="concept-combat-stat" type="button" data-special-skill-card="${escapeHtml(initiativeRollKey)}"><small>Iniziativa</small><strong>${formatSigned(initiative)}</strong></button>
        <div class="concept-combat-stat"><small>Velocità</small><strong>${escapeHtml(data.speed ?? '—')}<i> m</i></strong></div>
        <div class="concept-health-actions">
          <button type="button" data-hp-action="damage" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">−</span>Danno</button>
          <button type="button" data-hp-action="heal" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">+</span>Cura</button>
          <button type="button" data-roll-hit-dice ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">◆</span>Dadi vita <strong>${hitDiceRemaining}/${hitDiceMaximum || '—'}</strong></button>
        </div>
      </div>
      <div class="concept-inline-status">
        <div class="concept-inline-status__heading"><strong>Stato del personaggio</strong><button class="concept-section-link" type="button" data-edit-conditions><span>Dettaglio</span><b aria-hidden="true">›</b></button></div>
        <div class="concept-status-grid">
          <button type="button" data-toggle-concentration><small>Concentrazione</small><strong>${data.concentration_active ? 'Attiva' : 'Non attiva'}</strong></button>
          <button type="button" data-edit-weakness><small>Punti indebolimento</small><strong>${weakPoints}/6</strong></button>
          <button type="button" data-edit-conditions><small>Condizioni</small><strong>${conditions.length ? conditions.join(', ') : 'Nessuna'}</strong></button>
          <button type="button" data-manage-death-saves><small>TS contro morte</small><strong>${deathSaveSuccesses} ✓ · ${deathSaveFailures} ✕</strong></button>
        </div>
      </div>
    </section>

    <section class="concept-panel concept-strip concept-attacks" aria-labelledby="concept-attacks-title">
      <header><h2 id="concept-attacks-title">Attacchi</h2>${panelButton('Attacchi', 'Configura Attacchi')}</header>
      <div class="concept-card-row">${buildAttackCards(character, items, homeCardOrder.attacks, canEditCharacter)}</div>
    </section>

    <section class="concept-panel concept-strip concept-resources" aria-labelledby="concept-resources-title">
      <header><h2 id="concept-resources-title">Risorse e abilità</h2><div class="concept-section-tools">${resourceCastFilters}${panelButton('Abilità & Poteri', 'Gestione Risorse & Abilità')}</div></header>
      <div class="concept-card-row">${buildResourceCards(resources, homeCardOrder.resources, canEditCharacter)}</div>
    </section>

    ${data.is_spellcaster ? `<section class="concept-panel concept-strip concept-spells" aria-labelledby="concept-spells-title">
      <header><h2 id="concept-spells-title">Incantesimi</h2><div class="concept-spell-tools"><div class="concept-spell-filters">${spellLevelFilters}${spellCastFilters}</div><div class="concept-spell-summary" aria-label="Riepilogo incantesimi"><span><small>CD inc.</small><strong>${spellSaveDc}</strong></span><span><small>TC inc.</small><strong>${spellAttackBonus}</strong></span>${spellSlotEntries.map((entry) => `<span class="concept-spell-slot"><small>Slot ${entry.level}°</small><strong>${entry.remaining}/${entry.maximum}</strong></span>`).join('')}</div>${panelButton('Lancia incantesimi', 'Gestione Incantesimi')}</div></header>
      <div class="concept-card-row">${buildSpellCards(character, homeCardOrder.spells, canEditCharacter)}</div>
    </section>` : ''}

    <section class="concept-panel concept-equipment" aria-labelledby="concept-equipment-title">
      <header>
        <h2 id="concept-equipment-title">Equipaggiamento</h2>
        <div class="concept-equipment-tools">
          <button class="concept-wallet-row" type="button" data-game-action data-money-action="pay" aria-label="Gestisci monete">
            ${['pp', 'gp', 'sp', 'cp'].map((key) => `<span><i class="concept-coin-avatar concept-coin-avatar--${key}"><img src="${coinIcons[key]}" alt="${key.toUpperCase()}"></i><em>${key.toUpperCase()}</em><strong>${Math.max(0, Number(wallet?.[key]) || 0)}</strong></span>`).join('')}
          </button>
          ${panelButton('Inventario', 'Apri Inventario')}
        </div>
      </header>
      <div class="concept-equipment-body">
        <div class="concept-equipment-row">${buildEquipment(equipped, canEditCharacter)}</div>
      </div>
    </section>

    <aside class="concept-side-rail" aria-label="Statistiche del personaggio">
      <section class="concept-panel concept-abilities" aria-labelledby="concept-abilities-title">
        <header><h2 id="concept-abilities-title">Caratteristiche</h2>${panelButton('Tiri Abilità')}</header>
        <div class="concept-ability-grid">${abilityOrder.map((key) => {
    const score = normalizeNumber(abilities[key]);
    return `<button class="concept-ability concept-ability--${key}" type="button" data-ability-card="${key}"><small>${abilityNames[key]}</small><strong>${score === null ? '—' : formatModifier(score)}</strong><span>${score ?? '—'}</span></button>`;
  }).join('')}</div>
      </section>
      <section class="concept-panel concept-saves" aria-labelledby="concept-saves-title">
        <header><h2 id="concept-saves-title">Tiri salvezza</h2>${panelButton('Tiri salvezza')}</header>
        <div class="concept-roll-list">${savingThrowList.map((save) => {
    const total = (calculateSkillModifier(abilities[save.key], proficiency, savingStates[save.key] ? 1 : 0) ?? 0) + saveBonus;
    return `<button type="button" data-saving-throw-card="${save.key}"><i class="${savingStates[save.key] ? 'is-trained' : ''}"></i><span>${abilityShortLabel[save.key]}</span><strong>${formatSigned(total)}</strong></button>`;
  }).join('')}</div>
      </section>
      <section class="concept-panel concept-skills" aria-labelledby="concept-skills-title">
        <header><h2 id="concept-skills-title">Tiri abilità</h2>${panelButton('Tiri Abilità')}</header>
        <div class="concept-roll-list">${selectedSkills.map((skill) => {
    const rank = masteryStates[skill.key] ? 2 : skillStates[skill.key] ? 1 : 0;
    const total = (calculateSkillModifier(abilities[skill.ability], proficiency, rank) ?? 0) + skillBonus;
    const rankLabel = rank === 2 ? 'Maestria' : rank === 1 ? 'Competente' : 'Non competente';
    return `<button type="button" data-skill-card="${skill.key}" aria-label="${escapeHtml(skill.label)}: ${rankLabel}, ${formatSigned(total)}"><i class="${rank === 2 ? 'is-mastered' : rank === 1 ? 'is-trained' : ''}" title="${rankLabel}"></i><span>${escapeHtml(skill.label)}</span><strong>${formatSigned(total)}</strong></button>`;
  }).join('')}</div>
      </section>
    </aside>
  </div>`;
}
