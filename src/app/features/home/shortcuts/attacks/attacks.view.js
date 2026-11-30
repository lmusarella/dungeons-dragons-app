import { escapeHtml, sanitizeImageUrl } from '../../../../shared/utils/html.js';
import { abilityShortLabel, damageTypeList } from '../../../../shared/constants/character.js';
import { formatSigned, getAbilityModifier, getEquipSlots, getUnarmedAttackAbility, normalizeNumber } from '../../../../shared/utils/character.js';
import { getActiveWildShape } from '../../displayCharacter/wildShape.controller.js';
import { ammunitionTypeLabels } from '../inventory/inventory.constants.js';
import { getWeaponMasteryLabel, getWeaponMasterySummary } from '../inventory/weaponProperties.js';
import { DAMAGE_ACTION_ICON } from '../shared/actionTime.js';
import { calculateUnarmedAttackBonuses, getWeaponDamageModes } from './attacks.controller.js';

export function buildAttackSection(character, items = [], companions = [], canEditCharacter = false) {
  const data = character.data || {};
  const characterProficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const attackBonusMelee = Number(data.attack_bonus_melee ?? data.attack_bonus) || 0;
  const attackBonusRanged = Number(data.attack_bonus_ranged ?? data.attack_bonus) || 0;
  const damageBonusMelee = Number(data.damage_bonus_melee ?? data.damage_bonus) || 0;
  const damageBonusRanged = Number(data.damage_bonus_ranged ?? data.damage_bonus) || 0;
  const extraAttacks = Number(data.extra_attacks) || 0;
  const equippedWeapons = items.filter((item) => item.category === 'weapon' && item.equipable && getEquipSlots(item).length);
  const unarmedAttacks = Array.isArray(data.unarmed_attacks) ? data.unarmed_attacks : [];
  const activeWildShape = getActiveWildShape(character, companions);
  const hasConfiguredAttacks = Boolean(equippedWeapons.length || unarmedAttacks.length || activeWildShape?.statBlock.attacks.length);
  const attacksPerAction = 1 + Math.max(0, extraAttacks);
  return `
    <section class="attack-turn-summary" aria-label="Riepilogo combattimento">
      ${canEditCharacter ? '<button class="attack-turn-summary__edit" type="button" data-edit-general-modifier="damage" aria-label="Modifica bonus generali ai danni" title="Modifica bonus danni">✎</button>' : ''}
      <div class="attack-turn-summary__proficiency">
        <small>Bonus competenza</small>
        <strong>${formatSigned(characterProficiencyBonus)}</strong>
      </div>
      <div class="attack-turn-summary__primary">
        <span class="attack-turn-summary__icon" aria-hidden="true">⚔</span>
        <span><small>Attacchi per azione</small><strong>${attacksPerAction}</strong></span>
      </div>
      <div class="attack-turn-summary__bonuses">
        <span><small>Mischia</small><strong>${formatSigned(attackBonusMelee)} <i>/</i> ${formatSigned(damageBonusMelee)}</strong><em>colpire / danni</em></span>
        <span><small>Distanza</small><strong>${formatSigned(attackBonusRanged)} <i>/</i> ${formatSigned(damageBonusRanged)}</strong><em>colpire / danni</em></span>
      </div>
      ${activeWildShape ? `<div class="attack-turn-summary__form"><small>Forma selvatica</small><strong>${escapeHtml(activeWildShape.companion.name)}</strong><span>FOR, DES e COS sostituite</span></div>` : ''}
    </section>
    <div class="detail-section">
      <div class="detail-grid detail-grid--compact">
        ${hasConfiguredAttacks ? '' : '<p class="muted">Nessun attacco configurato.</p>'}
        ${activeWildShape?.statBlock.attacks.length ? activeWildShape.statBlock.attacks.map((attack, index) => {
      const attackName = attack.name || `Attacco ${index + 1}`;
      const damageModifier = Number(attack.damage_modifier) || 0;
      const damageText = `${attack.damage || '-'}${damageModifier ? ` ${formatSigned(damageModifier)}` : ''}`;
      return `
          <div class="modifier-card attack-card attack-card--wild-shape attack-card--creature" data-attack-range="melee" data-roll-attack="wildshape:${index}" data-attack-origin="Forma" data-attack-magic="false" data-attack-damage-type="${escapeHtml(attack.damage_type ? (damageTypeList.find((type) => type.key === attack.damage_type)?.label || attack.damage_type) : '')}">
            <div class="attack-card__body">
              <span class="spell-card__sigil attack-card__sigil" aria-label="Tiro per colpire ${formatSigned(attack.to_hit || 0)}, caratteristica Forma">
                <small>Forma</small>
                <strong>${formatSigned(attack.to_hit || 0)}</strong>
              </span>
              <div class="attack-card__title">
                <strong class="attack-card__name">${escapeHtml(attackName)}</strong>
              </div>
              <div class="attack-card__meta">
                <span class="attack-card__damage"><small>Danni</small>${escapeHtml(damageText)}</span>
                <span class="muted">${escapeHtml(activeWildShape.companion.name)}</span>
              </div>
            </div>
            <div class="attack-card__actions">
              <button class="icon-button attack-action-button attack-action-button--damage" data-roll-damage="wildshape:${index}" aria-label="Calcola danni ${escapeHtml(attackName)}" title="Tira i danni">
                ${DAMAGE_ACTION_ICON}
              </button>
            </div>
          </div>
        `;
    }).join('') : ''}
        ${unarmedAttacks.map((attack, index) => {
    const attackName = attack.name || `Colpo senz’arma ${index + 1}`;
    const attackStats = calculateUnarmedAttackBonuses(data, attack);
    const abilityKey = attackStats.ability || getUnarmedAttackAbility(attack);
    const abilityLabel = abilityShortLabel[abilityKey] || 'Fisico';
    const damageText = `${attack.damage || '-'}${attackStats.damageModifier ? ` ${formatSigned(attackStats.damageModifier)}` : ''}`;
    return `
          <div class="modifier-card attack-card attack-card--unarmed" data-attack-range="melee" data-roll-attack="unarmed:${index}" data-custom-attack-index="${index}" data-attack-origin="Senz’arma" data-attack-magic="false" data-attack-damage-type="${escapeHtml(attack.damage_type ? (damageTypeList.find((type) => type.key === attack.damage_type)?.label || attack.damage_type) : 'Contundente')}">
            <div class="attack-card__body">
              <span class="spell-card__sigil attack-card__sigil" aria-label="Tiro per colpire ${formatSigned(attackStats.attackTotal)}, caratteristica ${escapeHtml(abilityLabel)}">
                <small>${escapeHtml(abilityLabel)}</small>
                <strong>${formatSigned(attackStats.attackTotal)}</strong>
              </span>
              <div class="attack-card__title">
                <strong class="attack-card__name">${escapeHtml(attackName)}</strong>
              </div>
              <div class="attack-card__meta">
                <span class="attack-card__damage"><small>Danni</small>${escapeHtml(damageText)}</span>
                <span class="muted">Colpo senz’arma · ${escapeHtml(abilityLabel)}</span>
              </div>
            </div>
            <div class="attack-card__actions">
              <button class="icon-button attack-action-button attack-action-button--damage" data-roll-damage="unarmed:${index}" aria-label="Calcola danni ${escapeHtml(attackName)}" title="Tira i danni">
                ${DAMAGE_ACTION_ICON}
              </button>
            </div>
          </div>
        `;
  }).join('')}
        ${equippedWeapons.map((weapon) => {
    const baseWeaponRange = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
    const isHybrid = baseWeaponRange === 'melee' && Boolean(weapon.is_thrown);
    const weaponRange = isHybrid ? 'hybrid' : baseWeaponRange;
    const attackAbility = weapon.attack_ability
      || (baseWeaponRange === 'ranged' ? 'dex' : 'str');
    const abilityMod = getAbilityModifier(data.abilities?.[attackAbility]) ?? 0;
    const proficiencies = data.proficiencies || {};
    const proficient = weapon.weapon_type === 'simple'
      ? Boolean(proficiencies.weapon_simple)
      : weapon.weapon_type === 'martial'
        ? Boolean(proficiencies.weapon_martial)
        : false;
    const proficiencyBonus = proficient ? (normalizeNumber(data.proficiency_bonus) ?? 0) : 0;
    const damageModes = getWeaponDamageModes(weapon).filter((mode) => mode.damageDie);
    const normalRange = Number(weapon.range_normal) || null;
    const disadvantageRange = Number(weapon.range_disadvantage) || null;
    const meleeRange = Number(weapon.melee_range) || 1.5;
    const rangeParts = [];
    if (baseWeaponRange === 'melee' && meleeRange > 1.5) {
      rangeParts.push(`Portata ${meleeRange} m`);
    }
    if (isHybrid && normalRange) {
      rangeParts.push(`${normalRange}${disadvantageRange ? `/${disadvantageRange}` : ''} m`);
    }
    if (baseWeaponRange === 'ranged' && normalRange) {
      rangeParts.push(`${normalRange}${disadvantageRange ? `/${disadvantageRange}` : ''} m`);
    }
    const requiredAmmoType = weapon.required_ammunition_type || weapon.ammunition_type;
    const ammoRemaining = weapon.consumes_ammunition
      ? items
        .filter((item) => item.category !== 'container')
        .filter((item) => requiredAmmoType ? item.ammunition_type === requiredAmmoType : item.ammunition_type)
        .reduce((total, item) => total + (Number(item.qty) || 0), 0)
      : null;
    const ammoLabel = ammunitionTypeLabels.get(requiredAmmoType) || 'Munizioni';
    const ammoText = ammoRemaining !== null ? `${ammoLabel} ${ammoRemaining}` : '';
    const rangeText = rangeParts.join(' · ');
    const abilityLabel = attackAbility === 'dex' ? 'DES' : attackAbility === 'str' ? 'FOR' : attackAbility.toUpperCase();
    const weaponKey = weapon.id ?? weapon.name;
    const renderedModes = damageModes.length ? damageModes : [{ id: 'default', label: '', damageDie: null, damageModifier: Number(weapon.damage_modifier) || 0 }];
    const selectedMode = renderedModes.find((mode) => mode.id === weapon.selected_damage_mode) || renderedModes[0];
    const baseAttackTotal = abilityMod + proficiencyBonus + (Number(selectedMode.attackModifier) || 0);
    const meleeAttackTotal = baseAttackTotal + attackBonusMelee;
    const rangedAttackTotal = baseAttackTotal + attackBonusRanged;
    const attackTotal = baseAttackTotal + (baseWeaponRange === 'ranged' ? attackBonusRanged : attackBonusMelee);
    const baseDamageTotal = abilityMod + (Number(selectedMode.damageModifier) || 0);
    const meleeDamageTotal = baseDamageTotal + damageBonusMelee;
    const rangedDamageTotal = baseDamageTotal + damageBonusRanged;
    const modeDamageTotal = baseDamageTotal + (baseWeaponRange === 'ranged' ? damageBonusRanged : damageBonusMelee);
    const damageText = selectedMode.damageDie
      ? `${selectedMode.damageDie}${modeDamageTotal ? ` ${formatSigned(modeDamageTotal)}` : ''}`
      : '-';
    const meleeDamageText = selectedMode.damageDie ? `${selectedMode.damageDie}${meleeDamageTotal ? ` ${formatSigned(meleeDamageTotal)}` : ''}` : '-';
    const rangedDamageText = selectedMode.damageDie ? `${selectedMode.damageDie}${rangedDamageTotal ? ` ${formatSigned(rangedDamageTotal)}` : ''}` : '-';
    const modeLabel = selectedMode.id !== 'default' ? selectedMode.label : '';
    const masteryLabel = weapon.weapon_mastery ? getWeaponMasteryLabel(weapon.weapon_mastery) : '';
    const masteryKnown = weapon.weapon_mastery && Array.isArray(data.weapon_masteries) && data.weapon_masteries.includes(weapon.weapon_mastery);
    const masteryText = masteryLabel ? `Maestria: ${masteryLabel}${masteryKnown ? '' : ' (non selezionata)'}` : '';
    const damageType = selectedMode.damageType || weapon.damage_type || '';
    const damageTypeLabel = damageType ? (damageTypeList.find((type) => type.key === damageType)?.label || damageType) : '';
    const rollDamageKey = `weapon:${weaponKey}:${selectedMode.id}`;
    return `
          <div class="modifier-card attack-card attack-card--weapon" data-attack-range="${weaponRange}" data-attack-range-label="${escapeHtml(rangeText)}" data-attack-ammo-label="${escapeHtml(ammoLabel)}" data-attack-ammo-value="${ammoRemaining ?? ''}" data-attack-grip-label="${escapeHtml(damageModes.length > 1 ? (selectedMode.label || '') : '')}" data-roll-attack="weapon:${weapon.id ?? weapon.name}" data-attack-item-id="${escapeHtml(weapon.id ?? '')}" data-attack-origin="Arma" data-attack-magic="${Boolean(weapon.is_magic)}" data-attack-damage-type="${escapeHtml(damageTypeLabel)}" data-attack-melee-bonus="${formatSigned(meleeAttackTotal)}" data-attack-ranged-bonus="${formatSigned(rangedAttackTotal)}" data-attack-melee-damage="${escapeHtml(meleeDamageText)}" data-attack-ranged-damage="${escapeHtml(rangedDamageText)}">
            ${sanitizeImageUrl(weapon.image_url) ? `<img class="attack-item-thumbnail" data-attack-item-image src="${sanitizeImageUrl(weapon.image_url)}" alt="" loading="lazy" />` : ''}
            <div class="attack-card__body">
              <span class="spell-card__sigil attack-card__sigil" aria-label="Tiro per colpire ${formatSigned(attackTotal)}, caratteristica ${abilityLabel}">
                <small>${abilityLabel}</small>
                <strong>${formatSigned(attackTotal)}</strong>
              </span>
              <div class="attack-card__title">
                <strong class="attack-card__name">${weapon.name}</strong>
              </div>
              <div class="attack-card__meta">
                <span class="attack-card__damage"><small>Danni</small>${damageText}</span>
                ${masteryText ? `<span class="muted" title="${getWeaponMasterySummary(weapon.weapon_mastery)}">${masteryText}</span>` : ''}
                ${rangeText ? `<span class="muted">${rangeText}</span>` : ''}
              </div>
            </div>
            <div class="attack-card__actions">
              <button class="icon-button attack-action-button attack-action-button--damage" data-roll-damage="${rollDamageKey}" aria-label="Calcola danni ${weapon.name}${modeLabel ? ` ${modeLabel}` : ''}" title="Tira i danni">
                ${DAMAGE_ACTION_ICON}
              </button>
            </div>
          </div>
        `;
  }).join('')}
      </div>
    </div>
  `;
}
