import { abilityShortLabel, damageTypeList, savingThrowList, skillList } from '../../../shared/constants/character.js';
import { getEquipSlots } from '../../../shared/domain/equipment.js';
import { escapeHtml, sanitizeImageUrl } from '../../../shared/utils/html.js';
import {
  calculateArmorClass,
  calculatePassivePerception,
  calculateSkillModifier,
  formatModifier,
  formatSigned,
  getAbilityModifier,
  isInitiativeSpecialSkill,
  normalizeNumber
} from '../../../shared/utils/character.js';
import { calcSelectionCarriedWeight } from '../shortcuts/inventory/weight.js';
import { formatWeight } from '../shortcuts/inventory/utils.js';
import { getWeaponMasteryLabel } from '../shortcuts/inventory/weaponProperties.js';
import { coinIcons } from '../shortcuts/inventory/wallet/coinAssets.constants.js';
import { calculateUnarmedAttackBonuses, getWeaponDamageModes } from '../shortcuts/attacks/index.js';
import { SPELL_CAST_TIME_OPTIONS } from '../shortcuts/spells/drawer/constants.js';
import { buildSpellDamageOverlayConfig } from '../shortcuts/spells/spells.model.js';
import {
  getAutomaticRollAdjustment,
  getManualRollAdjustment,
  getRollAdjustmentGroups
} from './rollAdjustments.controller.js';

const abilityNames = Object.freeze({ str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma' });
const abilityOrder = Object.freeze(['str', 'dex', 'con', 'int', 'wis', 'cha']);
const coinLabels = Object.freeze({ pp: 'Platino', gp: 'Oro', sp: 'Argento', cp: 'Rame' });
const toTextItems = (value) => Array.isArray(value)
  ? value.map((entry) => typeof entry === 'string' ? entry : (entry?.name || entry?.label || '')).filter(Boolean)
  : String(value || '').split(/[,;\n]+/).map((entry) => entry.trim()).filter(Boolean);
function getDamageTypeLabel(value) {
  const key = String(value || '').trim();
  return key ? (damageTypeList.find((entry) => entry.key === key)?.label || key) : '';
}

function buildSavingThrowInfo(ability) {
  const label = abilityShortLabel[ability];
  return label ? `<span class="concept-card-saving-throw" aria-label="Tiro salvezza ${label}"><small>TS</small><strong>${label}</strong></span>` : '';
}

function buildDamageAction({ id, notation, damageType = '', kind }) {
  if (!notation) return '';
  return `<button class="play-card__button play-card__button--damage" type="button" data-roll-damage="${kind}:${escapeHtml(id)}" ${kind === 'spell' ? `data-damage-notation="${escapeHtml(notation)}"` : ''} aria-label="Tira ${escapeHtml(notation)}${damageType ? `, danno ${escapeHtml(damageType)}` : ''}"><strong>${escapeHtml(notation)}</strong>${damageType ? `<small class="play-card__button-damage-type">${escapeHtml(damageType)}</small>` : ''}</button>`;
}
function editLink(title, label) {
  return `<button class="concept-section-link concept-health-edit" type="button" data-concept-panel="${escapeHtml(title)}" aria-label="${escapeHtml(label)}"><span>${escapeHtml(label)}</span><b aria-hidden="true">›</b></button>`;
}

function panelButton(title, label = 'Dettaglio', placement = 'header') {
  const edgeClass = placement === 'edge' ? ' concept-section-link--edge' : '';
  const button = `<button class="concept-section-link${edgeClass}" type="button" data-concept-panel="${escapeHtml(title)}" aria-label="${escapeHtml(label)} ${escapeHtml(title)}"><i class="concept-section-link__media" aria-hidden="true"></i><span>${escapeHtml(label)}</span><b aria-hidden="true">›</b></button>`;
  return placement === 'edge' ? `<div class="concept-section-entry">${button}</div>` : button;
}

function normalizeFilterToken(value, fallback = 'azione') {
  return String(value || fallback).trim().toLocaleLowerCase('it');
}

function buildFilterGroup(section, key, label, options = []) {
  if (!options.length) return '';
  return `<div class="concept-filter-group" role="group" aria-label="${escapeHtml(label)}">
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

function buildResourceCards(resources = []) {
  const recoveryLabels = { short_rest: 'Riposo breve', long_rest: 'Riposo lungo', daily: 'Giornaliero', none: 'Nessun recupero' };
  const visible = resources.filter((resource) => !resource.parent_resource_id);
  if (!visible.length) return '<p class="concept-empty">Nessuna risorsa configurata.</p>';
  return visible.map((resource) => {
    const isPassive = resource.resource_type === 'passive' || Number(resource.max_uses) <= 0;
    const maximum = isPassive ? 0 : Math.max(1, Number(resource.max_uses) || 1);
    const remaining = isPassive ? 0 : Math.max(0, maximum - Math.max(0, Number(resource.used) || 0));
    const damageDice = String(resource.damage_dice_notation || '').trim();
    const damageModifier = Number(resource.damage_modifier) || 0;
    const damageNotation = damageDice ? `${damageDice}${damageModifier ? ` ${formatSigned(damageModifier)}` : ''}` : '';
    const dots = isPassive ? '' : maximum <= 6
      ? `<span class="concept-use-dots" aria-hidden="true">${Array.from({ length: maximum }, (_, index) => `<i class="${index < remaining ? 'is-full' : ''}"></i>`).join('')}</span>`
      : `<span class="concept-use-bar" aria-hidden="true"><i style="width:${Math.round((remaining / maximum) * 100)}%"></i></span>`;
    const hasDice = Boolean(damageNotation);
    const damageType = getDamageTypeLabel(resource.damage_type);
    const savingThrow = buildSavingThrowInfo(resource.saving_throw_ability);
    const recoveryLabel = isPassive ? 'Sempre attiva' : (recoveryLabels[resource.reset_on] || 'Recupero manuale');
    return `<article class="concept-mini-card concept-resource-card ${isPassive ? 'concept-resource-card--passive' : ''} concept-card--clickable" data-concept-filter-card="resources" data-concept-filter-kind="${isPassive ? 'passive' : 'consumable'}" data-concept-filter-cast="${escapeHtml(normalizeFilterToken(resource.cast_time))}">
      <button class="concept-card-detail-surface" type="button" data-resource-card="${escapeHtml(resource.id)}" data-concept-card-detail aria-label="Apri dettaglio ${escapeHtml(resource.name || 'Risorsa')}"></button>
      <header class="concept-compact-card__title"><strong>${escapeHtml(resource.name || 'Risorsa')}</strong><span class="concept-compact-card__timing">${escapeHtml(resource.cast_time || 'Azione')}</span></header>
      <footer class="concept-compact-card__footer">
        <span class="concept-card-meta">${dots}<b ${isPassive ? '' : `aria-label="${remaining} utilizzi su ${maximum}"`}>${isPassive ? 'Passiva' : `${remaining}/${maximum}`}</b><em>${escapeHtml(recoveryLabel)}</em></span>
        <span class="concept-card-play-actions">
          ${hasDice ? `<button class="play-card__button play-card__button--damage" type="button" data-roll-resource="${escapeHtml(resource.id)}" aria-label="Tira ${escapeHtml(damageNotation)}${damageType ? `, danno ${escapeHtml(damageType)}` : ''}"><strong>${escapeHtml(damageNotation)}</strong>${damageType ? `<small class="play-card__button-damage-type">${escapeHtml(damageType)}</small>` : ''}</button>` : ''}
          ${savingThrow}
          ${isPassive ? '' : `<button class="play-card__button play-card__button--launch" type="button" data-use-resource="${escapeHtml(resource.id)}" ${remaining < 1 ? 'disabled aria-disabled="true" title="Cariche esaurite"' : ''}>${resource.resource_type === 'pool' ? 'Consuma' : 'Usa'}</button>`}
        </span>
      </footer>
    </article>`;
  }).join('');
}

function buildAttackCards(character, items = []) {
  const data = character.data || {};
  const proficiency = normalizeNumber(data.proficiency_bonus) ?? 0;
  const proficiencies = data.proficiencies || {};
  const weapons = items.filter((item) => item.category === 'weapon' && item.equipable && getEquipSlots(item).length);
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
    const rangeLabel = range === 'ranged'
      ? `Gittata ${weapon.range_normal ?? '—'}${weapon.range_disadvantage ? ` / ${weapon.range_disadvantage}` : ''} m`
      : 'Mischia';
    return {
      key: `weapon:${weapon.id ?? weapon.name}`,
      damageKey: `weapon:${weapon.id ?? weapon.name}:${mode.id || 'default'}`,
      range: range === 'ranged' ? 'ranged' : 'melee',
      name: weapon.name || 'Arma',
      meta: [rangeLabel, mode.label].filter(Boolean).join(' · '),
      hit: formatSigned(hit),
      damage: mode.damageDie ? `${mode.damageDie}${damageModifier ? ` ${formatSigned(damageModifier)}` : ''}` : '—',
      image: sanitizeImageUrl(weapon.image_url),
      detailType: 'item',
      detailId: weapon.id
    };
  });
  unarmed.forEach((attack, index) => {
    const stats = calculateUnarmedAttackBonuses(data, attack);
    cards.push({
      key: `unarmed:${index}`,
      damageKey: `unarmed:${index}`,
      range: 'melee',
      name: attack.name || `Colpo senz’armi ${index + 1}`,
      meta: 'Mischia · Attacco naturale',
      hit: formatSigned(stats.attackTotal),
      damage: `${attack.damage || '—'}${stats.damageModifier ? ` ${formatSigned(stats.damageModifier)}` : ''}`,
      image: '',
      detailType: 'custom',
      detailId: index
    });
  });
  if (!cards.length) return '<p class="concept-empty">Nessun attacco configurato.</p>';
  return cards.map((attack) => `<article class="concept-mini-card concept-attack-card concept-card--clickable" data-concept-filter-card="attacks" data-concept-filter-range="${attack.range}">
    <button class="concept-card-detail-surface" type="button" ${attack.detailType === 'item'
    ? `data-item-preview="${escapeHtml(attack.detailId)}" data-concept-attack-detail`
    : `data-concept-custom-attack="${escapeHtml(attack.detailId)}"`} aria-label="Apri dettaglio ${escapeHtml(attack.name)}"></button>
    <span class="concept-attack-card__image">${attack.image ? `<img src="${attack.image}" alt="" loading="lazy">` : '<span aria-hidden="true">✊</span>'}</span>
    <span class="concept-attack-card__content"><strong>${escapeHtml(attack.name)}</strong><small>${escapeHtml(attack.meta)}</small></span>
    <span class="concept-card-play-actions concept-attack-card__actions">
      <button class="play-card__button play-card__button--with-value play-card__button--primary" type="button" data-roll-attack="${escapeHtml(attack.key)}"><span class="play-card__button-label">Colpire</span><strong class="play-card__button-value">${escapeHtml(attack.hit)}</strong></button>
      <button class="play-card__button play-card__button--damage" type="button" data-roll-damage="${escapeHtml(attack.damageKey)}">${escapeHtml(String(attack.damage))}</button>
    </span>
  </article>`).join('');
}

function buildSpellCards(character, spellAttackBonus = '—') {
  const spells = (Array.isArray(character.data?.spells) ? character.data.spells : [])
    .filter((spell) => spell.prep_state !== 'unprepared');
  if (!character.data?.is_spellcaster) return '<p class="concept-empty">Il personaggio non usa incantesimi.</p>';
  if (!spells.length) return '<p class="concept-empty">Nessun incantesimo preparato.</p>';
  return spells.map((spell) => {
    const level = Number(spell.level) || 0;
    const damageOverlay = buildSpellDamageOverlayConfig(spell, Number(spell.cast_level ?? level) || 0);
    const damageNotation = damageOverlay
      ? `${damageOverlay.notation}${damageOverlay.modifier ? ` ${formatSigned(damageOverlay.modifier)}` : ''}`
      : '';
    const damageType = getDamageTypeLabel(spell.damage_type);
    const savingThrow = buildSavingThrowInfo(spell.saving_throw_ability);
    const hasFooter = Boolean(spell.attack_roll || damageOverlay || level > 0 || savingThrow);
    return `<article class="concept-mini-card concept-spell-card ${hasFooter ? '' : 'concept-spell-card--no-actions'} concept-card--clickable" data-concept-filter-card="spells" data-concept-filter-level="${level}" data-concept-filter-cast="${escapeHtml(normalizeFilterToken(spell.cast_time))}">
      <button class="concept-card-detail-surface" type="button" data-spell-quick-open="${escapeHtml(spell.id)}" data-concept-card-detail aria-label="Apri dettaglio ${escapeHtml(spell.name || 'Incantesimo')}"></button>
      <header class="concept-compact-card__title"><span class="concept-spell-card__heading"><strong>${escapeHtml(spell.name || 'Incantesimo')}</strong><b>Liv. ${level}</b></span><span class="concept-compact-card__timing">${escapeHtml(spell.cast_time || 'Azione')}</span></header>
      ${hasFooter ? `<footer class="concept-compact-card__footer concept-compact-card__footer--actions-only">
        <span class="concept-card-play-actions concept-spell-card__actions">
          ${spell.attack_roll ? `<button class="play-card__button play-card__button--with-value play-card__button--primary" type="button" data-roll-attack="spell:${escapeHtml(spell.id)}" data-attack-range="${spell.attack_range_type === 'melee' ? 'melee' : 'ranged'}" data-attack-modifier="${escapeHtml(spellAttackBonus)}"><span class="play-card__button-label">Colpire</span><strong class="play-card__button-value">${escapeHtml(spellAttackBonus)}</strong></button>` : ''}
          ${damageOverlay ? buildDamageAction({ id: spell.id, notation: damageNotation, damageType, kind: 'spell' }) : ''}
          ${savingThrow}
          ${level > 0 ? `<button class="play-card__button play-card__button--launch" type="button" data-use-spell="${escapeHtml(spell.id)}">Lancia</button>` : ''}
        </span>
      </footer>` : ''}
    </article>`;
  }).join('');
}

function buildEquipment(items = [], canEditCharacter = false) {
  const equipped = items.filter((item) => item.equipped || getEquipSlots(item).length);
  if (!equipped.length) return '<p class="concept-empty">Nessun oggetto equipaggiato.</p>';
  return equipped.map((item) => {
    const image = sanitizeImageUrl(item.image_url);
    return `<article class="concept-equipment-card" data-concept-filter-card="equipment" data-concept-filter-magic="${Boolean(item.is_magic)}" data-concept-filter-attunement="${Boolean(item.attunement_active)}">
      <button class="concept-equipment-card__media" type="button" data-item-preview="${escapeHtml(item.id)}" data-concept-card-detail aria-label="Apri dettaglio ${escapeHtml(item.name || 'Oggetto')}">${image ? `<img src="${image}" alt="" loading="lazy">` : '<span aria-hidden="true">◇</span>'}</button>
      <button class="concept-equipment-card__name" type="button" data-item-preview="${escapeHtml(item.id)}" data-concept-card-detail><strong>${escapeHtml(item.name || 'Oggetto')}</strong></button>
      <button class="concept-icon-remove concept-equipment-card__remove" type="button" data-unequip-item="${escapeHtml(item.id)}" aria-label="Disequipaggia ${escapeHtml(item.name || 'Oggetto')}" title="Disequipaggia" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">×</span></button>
    </article>`;
  }).join('');
}

export function buildEmptyState(canCreateCharacter, offline) {
  if (!canCreateCharacter) {
    const message = offline
      ? 'Modalità offline attiva: crea un personaggio quando torni online.'
      : 'Accedi per creare un personaggio.';
    return `<p class="muted">${message}</p>`;
  }
  return `
    <div>
      <p>Non hai ancora un personaggio.</p>
      <div class="button-row">
        <button class="cb__primary" data-create-character>Nuovo personaggio</button>
      </div>
    </div>
  `;
}

export function buildConceptHomeLayout(overview, shortcutSources) {
  return `<div class="home-layout concept-home"><main class="home-column home-column--center">${overview}</main>${shortcutSources}</div>`;
}

export function buildConceptHomeOverview(character, canEditCharacter, items = [], resources = [], wallet = null) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const hp = data.hp || {};
  const currentHp = normalizeNumber(hp.current) ?? 0;
  const maxHp = normalizeNumber(hp.max) ?? 0;
  const tempHp = Math.max(0, Number(hp.temp) || 0);
  const hpPercent = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100))) : 0;
  const tempHpPercent = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((tempHp / maxHp) * 100))) : 0;
  const hitDice = data.hit_dice || {};
  const hitDiceMaximum = Math.max(0, Number(hitDice.max) || 0);
  const hitDiceRemaining = Math.max(0, hitDiceMaximum - (Number(hitDice.used) || 0));
  const proficiency = normalizeNumber(data.proficiency_bonus) ?? 0;
  const savingStates = data.saving_throws || {};
  const saveBonus = Number(data.saving_throw_bonus) || 0;
  const skillStates = data.skills || {};
  const masteryStates = data.skill_mastery || {};
  const skillBonus = Number(data.skill_check_bonus) || 0;
  const passivePerception = calculatePassivePerception(abilities, proficiency, skillStates, masteryStates);
  const hasDarkvision = Boolean(data.darkvision_enabled);
  const darkvisionRange = normalizeNumber(data.darkvision_range_m);
  const armorClass = calculateArmorClass(data, abilities, items);
  const initiative = normalizeNumber(data.initiative) ?? getAbilityModifier(abilities.dex) ?? 0;
  const configuredSpecialSkills = Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [];
  const initiativeRoll = configuredSpecialSkills.find(isInitiativeSpecialSkill);
  const initiativeRollKey = String(initiativeRoll?.id ?? 'default_initiative');
  const equipped = items.filter((item) => item.equipped || getEquipSlots(item).length);
  const attacksPerAction = 1 + Math.max(0, Number(data.extra_attacks) || 0);
  const fightingStyles = toTextItems(data.fighting_styles);
  const weaponMasteries = data.weapon_mastery_enabled
    ? [...new Set((Array.isArray(data.weapon_masteries) ? data.weapon_masteries : []).map(getWeaponMasteryLabel).filter(Boolean))]
    : [];
  const conditions = Array.isArray(data.conditions) ? data.conditions : [];
  const weakPoints = Math.max(0, Math.min(6, Number(hp.weak_points) || 0));
  const deathSaveSuccesses = Math.max(0, Math.min(3, Number(data.death_saves?.successes) || 0));
  const deathSaveFailures = Math.max(0, Math.min(3, Number(data.death_saves?.failures) || 0));
  const avatar = sanitizeImageUrl(data.avatar_url);
  const selectedSkills = [...skillList]
    .sort((left, right) => Number(Boolean(skillStates[right.key])) - Number(Boolean(skillStates[left.key])));
  const specialSkillRows = configuredSpecialSkills.filter((skill) => !isInitiativeSpecialSkill(skill)).map((skill, index) => {
    const abilityKey = abilityShortLabel[skill.ability] ? skill.ability : 'str';
    const proficient = Boolean(skill.proficient);
    const mastery = Boolean(skill.mastery) && proficient;
    const baseTotal = calculateSkillModifier(abilities[abilityKey], proficiency, proficient ? (mastery ? 2 : 1) : 0);
    const total = (baseTotal ?? 0) + (Number(skill.bonus) || 0) + skillBonus;
    const rankLabel = mastery ? 'Maestria' : proficient ? 'Competente' : 'Tiro speciale';
    const label = skill.name?.trim() || `Tiro speciale ${index + 1}`;
    return `<button class="concept-skill-row--special" type="button" data-special-skill-card="${escapeHtml(String(skill.id ?? index))}" aria-label="${escapeHtml(label)} (${abilityShortLabel[abilityKey]}): ${rankLabel}, ${formatSigned(total)}"><i class="${mastery ? 'is-mastered' : proficient ? 'is-trained' : ''}" title="${rankLabel}"></i><span>${escapeHtml(label)}</span><small class="concept-skill-ability">${abilityShortLabel[abilityKey]}</small><strong>${formatSigned(total)}</strong></button>`;
  }).join('');
  const abilityCards = abilityOrder.map((key) => {
    const score = normalizeNumber(abilities[key]);
    return `<button class="concept-ability concept-ability--${key}" type="button" data-ability-card="${key}"><small>${abilityNames[key]}</small><strong>${score ?? '—'}</strong><span>${score === null ? '—' : formatModifier(score)}</span></button>`;
  }).join('');
  const damageDefenses = data.damage_defenses || {};
  const damageLabels = (keys = []) => (Array.isArray(keys) ? keys : [])
    .map((key) => damageTypeList.find((type) => type.key === key)?.label || key)
    .filter(Boolean);
  const strategicEffects = getRollAdjustmentGroups(character, items).flatMap(({ scope, entries }) => entries.flatMap((entry) => {
    const manual = getManualRollAdjustment(character, scope, entry.key, entry.label);
    const automatic = getAutomaticRollAdjustment(character, items, scope, entry).effects;
    return [manual, ...automatic].filter(Boolean).map((effect) => ({
      ...effect,
      target: entry.label || entry.key || scope,
      detail: String(effect.reason || '').replace(/^(Vantaggio|Svantaggio):\s*/i, '')
    }));
  })).concat(Object.entries(data.roll_adjustments?.saving_throw_situations || {}).flatMap(([ability, entries]) =>
    (Array.isArray(entries) ? entries : []).map((entry) => ({
      mode: entry.mode,
      target: `Tiro salvezza: ${abilityNames[ability] || ability}`,
      detail: `${entry.mode === 'advantage' ? 'Vantaggio' : 'Svantaggio'} al tiro salvezza su ${abilityNames[ability] || ability}${entry.label ? ` · ${entry.label}` : ''}${entry.source && entry.source !== 'situational' ? ` · ${entry.source}` : ''}`
    }))));
  const strategicValues = (mode) => [...strategicEffects
    .filter((effect) => effect.mode === mode)
    .reduce((values, effect) => {
      const label = String(effect.target || effect.detail || '').trim();
      const detail = String(effect.detail || label).trim();
      if (label) values.set(`${label}|${detail}`.toLocaleLowerCase('it'), { label, detail });
      return values;
    }, new Map()).values()];
  const profileEntries = [
    { key: 'resistances', label: 'Resistenza', avatar: 'R', values: damageLabels(damageDefenses.resistances).map((value) => ({ label: value, detail: `Resistenza: ${value}` })) },
    { key: 'immunities', label: 'Immunità', avatar: 'I', values: damageLabels(damageDefenses.immunities).map((value) => ({ label: value, detail: `Immunità: ${value}` })) },
    { key: 'advantages', label: 'Vantaggio', avatar: '+', values: strategicValues('advantage') },
    { key: 'disadvantages', label: 'Svantaggio', avatar: '−', values: strategicValues('disadvantage') }
  ].filter(({ values }) => values.length);
  const profileCards = profileEntries
    .flatMap(({ key, label, avatar: profileAvatar, values }) => values.map((value, index) => {
      const tooltipId = `concept-profile-${key}-${index}`;
      const detail = value.detail || `${label}: ${value.label}`;
      return `<button class="concept-profile-card concept-profile-card--${key}" type="button" aria-describedby="${tooltipId}"><small>${label}</small><span class="concept-profile-card__avatar" data-profile-avatar="${key}" aria-hidden="true">${profileAvatar}</span><strong>${escapeHtml(value.label)}</strong><span class="concept-profile-card__tooltip" id="${tooltipId}" role="tooltip">${escapeHtml(detail)}</span></button>`;
    }))
    .join('');
  const spellcasting = data.spellcasting || {};
  const spellAbilityModifier = spellcasting.ability ? getAbilityModifier(abilities[spellcasting.ability]) : null;
  const spellDcBonus = Number(data.spell_dc_bonus ?? spellcasting.dc_bonus) || 0;
  const spellExtraAttackBonus = Number(data.spell_attack_bonus ?? spellcasting.attack_bonus) || 0;
  const spellSaveDc = spellAbilityModifier === null ? '—' : 8 + proficiency + spellAbilityModifier + spellDcBonus;
  const spellAttackBonus = spellAbilityModifier === null ? '—' : formatSigned(proficiency + spellAbilityModifier + spellExtraAttackBonus);
  const spellSlots = spellcasting.slots || {};
  const spellSlotsMax = spellcasting.slots_max || {};
  const spellSlotEntries = Array.from({ length: 9 }, (_, index) => {
    const level = index + 1;
    const remaining = Math.max(0, Number(spellSlots[level]) || 0);
    const maximum = Math.max(remaining, Number(spellSlotsMax[level]) || 0);
    return { level, remaining, maximum };
  }).filter((entry) => entry.maximum > 0);
  const visibleResources = resources.filter((resource) => !resource.parent_resource_id);
  const visibleSpells = (Array.isArray(data.spells) ? data.spells : []).filter((spell) => spell.prep_state !== 'unprepared');
  const resourceCastFilters = buildFilterGroup('resources', 'cast', 'Filtra risorse per tempo di lancio', getCastTimeOptions(visibleResources));
  const attackRangeFilters = buildFilterGroup('attacks', 'range', 'Filtra attacchi per portata', [{ value: 'melee', label: 'Mischia' }, { value: 'ranged', label: 'Distanza' }]);
  const resourceKindFilters = buildFilterGroup('resources', 'kind', 'Filtra risorse consumabili o passive', [{ value: 'consumable', label: 'Consumabili' }, { value: 'passive', label: 'Passive' }]);
  const spellLevelFilters = buildFilterGroup('spells', 'level', 'Filtra incantesimi per livello', [...new Set(visibleSpells.map((spell) => Number(spell.level) || 0))]
    .sort((left, right) => left - right)
    .map((level) => ({ value: String(level), label: level ? `${level}°` : '0' })));
  const spellCastFilters = buildFilterGroup('spells', 'cast', 'Filtra incantesimi per tempo di lancio', SPELL_CAST_TIME_OPTIONS
    .map((label) => ({ value: normalizeFilterToken(label), label })));
  const equipmentFilters = `${buildFilterGroup('equipment', 'magic', 'Filtra equipaggiamento magico', [{ value: 'true', label: 'Magici' }])}${buildFilterGroup('equipment', 'attunement', 'Filtra equipaggiamento in sintonia', [{ value: 'true', label: 'In sintonia' }])}`;
  const identityDetails = [data.class_name ?? data.class_archetype, data.archetype, data.race]
    .map((value) => String(value || '').trim()).filter(Boolean);
  return `<div class="concept-dashboard ${data.is_spellcaster ? '' : 'concept-dashboard--no-spells'}">
    <div class="concept-identity-strip" aria-label="Personaggio attivo">
      <div class="concept-identity-strip__lead">
        <div class="concept-identity-strip__primary">
          <strong class="concept-identity-strip__name" title="${escapeHtml(character.name)}">${escapeHtml(character.name)}</strong>
          <div class="concept-identity-strip__primary-metrics">
            <button class="concept-inspiration ${data.inspiration ? 'is-active' : ''}" type="button" data-toggle-inspiration aria-pressed="${Boolean(data.inspiration)}" aria-label="${data.inspiration ? 'Rimuovi' : 'Attiva'} ispirazione" title="Ispirazione" ${canEditCharacter ? '' : 'disabled'}><b aria-hidden="true">${data.inspiration ? '★' : '☆'}</b></button>
          </div>
        </div>
        <span class="concept-identity-strip__details">${identityDetails.map((value) => `<b>${escapeHtml(value)}</b>`).join('')}</span>
      </div>
      <div class="concept-identity-strip__metrics">
        <span><small>Livello</small><b>${escapeHtml(data.level ?? '—')}</b></span>
        <span><small>Competenza</small><b>${formatSigned(proficiency)}</b></span>
      </div>
    </div>
    <aside class="concept-portrait-slot" aria-label="Ritratto del personaggio">
      <button class="concept-avatar" type="button" ${canEditCharacter ? 'data-upload-avatar' : ''} aria-label="Ritratto di ${escapeHtml(character.name)}">${avatar ? `<img src="${avatar}" alt="">` : '<span aria-hidden="true">♙</span>'}</button>
      <button class="concept-portrait-info" type="button" data-show-background aria-label="Informazioni su ${escapeHtml(character.name)}">Informazioni su ${escapeHtml(character.name)}</button>
    </aside>

    <section class="concept-panel concept-health" aria-labelledby="concept-health-title">
      <header><h2 id="concept-health-title">Salute e Combattimento</h2>${canEditCharacter ? '<button class="concept-section-link concept-health-edit concept-health-edit--floating" type="button" data-edit-character aria-label="Modifica personaggio"><span>Modifica personaggio</span><b aria-hidden="true">›</b></button>' : ''}</header>
      <div class="concept-health__body concept-health-grid">
        <div class="concept-health-main">
          <div class="concept-health-vitals">
            <button class="concept-health-action concept-health-action--damage" type="button" data-hp-action="damage" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">−</span><strong>Danno</strong></button>
            <div class="concept-health-core">
              <div class="concept-health-core__top"><span><small>Punti ferita</small><strong>${currentHp} <i>/ ${maxHp || '—'}</i></strong></span><b>${hpPercent}%</b></div>
              <div class="concept-health-bar"><i style="width:${hpPercent}%"></i></div>
              ${tempHp > 0 ? `<div class="concept-temp-health" aria-label="Punti ferita temporanei ${tempHp}"><span>Punti ferita temporanei <strong>${tempHp}</strong></span><i><b style="width:${tempHpPercent}%"></b></i></div>` : ''}
            </div>
            <button class="concept-health-action concept-health-action--heal" type="button" data-hp-action="heal" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">+</span><strong>Cura</strong></button>
            <div class="concept-health-tools">
              <button class="concept-hit-dice" type="button" data-roll-hit-dice ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">◆</span><small>Dadi vita</small><strong>${hitDiceRemaining}/${hitDiceMaximum || '—'}</strong></button>
            </div>
          </div>
          <div class="concept-health-stats">
            <div class="concept-health-stat-cluster">
              <div class="concept-combat-stat concept-combat-stat--armor"><small>Classe Armatura</small><strong>${armorClass ?? '—'}</strong></div>
              <div class="concept-combat-stat concept-combat-stat--speed"><small>Velocità</small><strong>${escapeHtml(data.speed ?? '—')}<i> m</i></strong></div>
              <div class="concept-combat-stat concept-combat-stat--sense"><small>Scurovisione</small><strong>${hasDarkvision ? `${darkvisionRange ?? 18}<i> m</i>` : 'No'}</strong></div>
              <div class="concept-combat-stat concept-combat-stat--sense"><small>Percezione passiva</small><strong>${passivePerception ?? '—'}</strong></div>
            </div>
          </div>
          <div class="concept-health-actions">
            <button class="concept-combat-stat concept-combat-stat--initiative concept-combat-stat--interactive" type="button" data-special-skill-card="${escapeHtml(initiativeRollKey)}" aria-label="Tira iniziativa: ${formatSigned(initiative)}"><small>Tira iniziativa</small><strong>${formatSigned(initiative)}</strong></button>
            <button class="ui-choice-card ui-choice-card--wide concept-combat-stat concept-combat-stat--concentration concept-combat-stat--interactive ${data.concentration_active ? 'is-selected is-active' : ''}" type="button" data-toggle-concentration role="switch" aria-checked="${Boolean(data.concentration_active)}" aria-pressed="${Boolean(data.concentration_active)}"><span class="ui-choice-card__text"><strong>Concentrazione</strong></span></button>
            <button class="concept-transform-action concept-familiars-action" type="button" data-concept-panel="Famigli &amp; Evocazioni"><span aria-hidden="true">♞</span><strong>Famigli &amp; Evocazioni</strong></button>
            ${data.wild_shape_enabled ? `<button class="concept-transform-action ${data.wild_shape?.active_companion_id ? 'is-active' : ''}" type="button" data-open-wild-shape ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">♞</span><strong>${data.wild_shape?.active_companion_id ? 'Forma attiva' : 'Trasformati'}</strong></button>` : ''}
          </div>
        </div>
        <div class="concept-status-grid">
          <button class="concept-status-card ${conditions.length ? 'is-active' : ''}" type="button" data-edit-conditions><span class="concept-status-avatar concept-status-avatar--conditions" data-state-avatar="conditions" aria-hidden="true">◆</span><span><small>Condizioni</small><strong>${conditions.length ? conditions.join(', ') : 'Nessuna'}</strong></span></button>
          <button class="concept-status-card ${weakPoints > 0 ? 'is-active' : ''}" type="button" data-edit-weakness><span class="concept-status-avatar concept-status-avatar--weakness" data-state-avatar="weakness" aria-hidden="true">${weakPoints || '—'}</span><span><small>Punti indebolimento</small><strong>${weakPoints}/6</strong></span></button>
          <button class="concept-status-card ${deathSaveSuccesses + deathSaveFailures > 0 ? 'is-active' : ''}" type="button" data-manage-death-saves><span class="concept-status-avatar concept-status-avatar--death" aria-hidden="true">†</span><span><small>TS contro morte</small><strong>${deathSaveSuccesses} ✓ · ${deathSaveFailures} ✕</strong></span></button>
        </div>
      </div>
    </section>

    <div class="concept-profile-row" aria-label="Caratteristiche, difese e competenze">
      <section class="concept-panel concept-characteristics" aria-labelledby="concept-abilities-title"><header><h2 id="concept-abilities-title">Caratteristiche</h2></header><div class="concept-inline-abilities" aria-label="Caratteristiche">${abilityCards}</div></section>
      <section class="concept-panel concept-profile concept-profile-defenses" aria-labelledby="concept-profile-title"><header><h2 id="concept-profile-title">Condizioni extra</h2>${canEditCharacter ? '<button class="concept-section-link concept-health-edit" type="button" data-edit-extra-conditions aria-label="Modifica condizioni extra"><span>Modifica</span><b aria-hidden="true">›</b></button>' : ''}</header>${profileCards ? `<div class="concept-profile-strip">${profileCards}</div>` : ''}</section>
    </div>

    <div class="concept-scroll" data-concept-scroll>
    <section class="concept-panel concept-strip concept-attacks" aria-labelledby="concept-attacks-title">
      <header><h2 id="concept-attacks-title">Attacchi</h2><div class="concept-resource-filters">${attackRangeFilters}</div>${editLink('Attacchi', 'Gestione attacchi')}</header>
      <div class="concept-attacks__body">
        <div class="concept-spell-summary concept-attack-summary" aria-label="Riepilogo attacchi">
          <span><small>Numero attacchi</small><strong>${attacksPerAction}</strong></span>
          ${fightingStyles.length ? `<span><small>Stile combattimento</small><strong>${escapeHtml(fightingStyles.join(', '))}</strong></span>` : ''}
          ${weaponMasteries.length ? `<span><small>Maestrie</small><strong>${escapeHtml(weaponMasteries.join(', '))}</strong></span>` : ''}
        </div>
        <div class="concept-card-row">${buildAttackCards(character, items, canEditCharacter)}</div>
      </div>
    </section>

    <section class="concept-panel concept-strip concept-resources" aria-labelledby="concept-resources-title">
      <header><h2 id="concept-resources-title">Abilità</h2><div class="concept-resource-filters">${resourceKindFilters}${resourceCastFilters}</div>${editLink('Abilità & Poteri', 'Gestione abilità')}</header>
      <div class="concept-card-row">${buildResourceCards(resources)}</div>
    </section>

    ${data.is_spellcaster ? `<section class="concept-panel concept-strip concept-spells" aria-labelledby="concept-spells-title">
      <header><h2 id="concept-spells-title">Incantesimi</h2><div class="concept-spell-filters">${spellLevelFilters}${spellCastFilters}</div>${editLink('Lancia incantesimi', 'Gestione incantesimi')}</header>
      <div class="concept-spells__body">
        <div class="concept-spell-summary" aria-label="Riepilogo incantesimi"><span class="concept-spell-casting-stats"><span class="concept-spell-stat"><small>Classe difficoltà</small><strong>${spellSaveDc}</strong></span><span class="concept-spell-stat"><small>Tiro per colpire</small><strong>${spellAttackBonus}</strong></span></span>${spellSlotEntries.map((entry) => `<span class="concept-spell-slot"><small>Slot di ${entry.level}°</small><span class="concept-spell-slot__dots" aria-hidden="true">${Array.from({ length: entry.maximum }, (_, index) => `<i class="${index < entry.remaining ? 'is-full' : ''}"></i>`).join('')}</span><strong>${entry.remaining}/${entry.maximum}</strong></span>`).join('')}</div>
        <div class="concept-card-row">${buildSpellCards(character, spellAttackBonus)}</div>
      </div>
    </section>` : ''}

    <section class="concept-panel concept-equipment" aria-labelledby="concept-equipment-title">
      <header>
        <h2 id="concept-equipment-title">Equipaggiamento</h2>
        <div class="concept-spell-filters concept-equipment-filters">${equipmentFilters}</div>
        ${editLink('Inventario', 'Inventario')}
      </header>
      <div class="concept-equipment-body">
        <div class="concept-spell-summary concept-equipment-summary" aria-label="Riepilogo equipaggiamento"><span class="concept-spell-stat"><small>Peso equipaggiato:</small><strong>${formatWeight(calcSelectionCarriedWeight(equipped, items), 'kg')}</strong></span></div>
        <div class="concept-equipment-row">${buildEquipment(equipped, canEditCharacter)}</div>
      </div>
    </section>

    <section class="concept-panel concept-wallet" aria-labelledby="concept-wallet-title">
      <header><h2 id="concept-wallet-title">Sacchetto monete</h2>${editLink('Monete', 'Apri')}</header>
      <div class="concept-wallet-layout" aria-label="Monete possedute">
        ${[['pp', 'gp'], ['sp', 'cp']].map((keys) => `<div class="concept-wallet-column">${keys.map((key) => `<span class="concept-wallet-coin"><i class="concept-coin-avatar concept-coin-avatar--${key}"><img src="${coinIcons[key]}" alt=""></i><em>${coinLabels[key]}</em><strong>${Math.max(0, Number(wallet?.[key]) || 0)}</strong></span>`).join('')}</div>`).join('')}
      </div>
    </section>
    </div>

    <aside class="concept-side-rail" aria-label="Statistiche del personaggio">
      <section class="concept-panel concept-saves" aria-labelledby="concept-saves-title">
        <header><h2 id="concept-saves-title">Tiri salvezza</h2><button class="concept-section-link concept-health-edit" type="button" data-concept-panel="Tiri salvezza" aria-label="Modifica Tiri salvezza"><span>Modifica</span><b aria-hidden="true">›</b></button></header>
        <div class="concept-roll-list concept-save-list">${savingThrowList.map((save) => {
    const isTrained = Boolean(savingStates[save.key]);
    const total = (calculateSkillModifier(abilities[save.key], proficiency, isTrained ? 1 : 0) ?? 0) + saveBonus;
    const trainingLabel = isTrained ? 'Competente' : 'Non competente';
    return `<button type="button" data-saving-throw-card="${save.key}" aria-label="${escapeHtml(save.label)}: ${trainingLabel}, ${formatSigned(total)}"><i class="${isTrained ? 'is-trained' : ''}" title="${trainingLabel}"></i><span>${escapeHtml(save.label)}</span><small class="concept-skill-ability">${abilityShortLabel[save.key]}</small><strong>${formatSigned(total)}</strong></button>`;
  }).join('')}</div>
      </section>
      <section class="concept-panel concept-skills" aria-labelledby="concept-skills-title">
        <header><h2 id="concept-skills-title">Tiri abilità</h2><button class="concept-section-link concept-health-edit" type="button" data-concept-panel="Tiri Abilità" aria-label="Modifica Tiri Abilità"><span>Modifica</span><b aria-hidden="true">›</b></button></header>
        <div class="concept-roll-list">${selectedSkills.map((skill) => {
    const rank = masteryStates[skill.key] ? 2 : skillStates[skill.key] ? 1 : 0;
    const total = (calculateSkillModifier(abilities[skill.ability], proficiency, rank) ?? 0) + skillBonus;
    const rankLabel = rank === 2 ? 'Maestria' : rank === 1 ? 'Competente' : 'Non competente';
    return `<button type="button" data-skill-card="${skill.key}" aria-label="${escapeHtml(skill.label)} (${abilityShortLabel[skill.ability]}): ${rankLabel}, ${formatSigned(total)}"><i class="${rank === 2 ? 'is-mastered' : rank === 1 ? 'is-trained' : ''}" title="${rankLabel}"></i><span>${escapeHtml(skill.label)}</span><small class="concept-skill-ability">${abilityShortLabel[skill.ability]}</small><strong>${formatSigned(total)}</strong></button>`;
  }).join('')}${specialSkillRows}</div>
      </section>
    </aside>
  </div>`;
}
