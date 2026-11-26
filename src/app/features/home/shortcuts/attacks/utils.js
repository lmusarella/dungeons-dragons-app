import {
  getAbilityModifier,
  getUnarmedAttackAbility,
  normalizeNumber,
  parseDamageDice
} from '../../../../shared/utils/character.js';

export { formatSigned } from '../../../../shared/utils/character.js';
export { getAbilityModifier, normalizeNumber };

export function calculateUnarmedAttackBonuses(characterData = {}, attack = {}) {
  const generalDamageBonus = Number(characterData?.damage_bonus_melee ?? characterData?.damage_bonus) || 0;
  const hasCalculatedFields = attack?.ability || attack?.attack_bonus !== undefined || attack?.damage_bonus !== undefined;
  if (!hasCalculatedFields) {
    return {
      ability: null,
      abilityMod: 0,
      attackTotal: Number(attack?.to_hit) || 0,
      damageModifier: (Number(attack?.damage_modifier) || 0) + generalDamageBonus,
      attackBonus: 0,
      damageBonus: 0,
      legacy: true
    };
  }
  const ability = getUnarmedAttackAbility(attack);
  const abilityMod = getAbilityModifier(characterData?.abilities?.[ability]) ?? 0;
  const proficiencyBonus = normalizeNumber(characterData?.proficiency_bonus) ?? 0;
  const attackBonus = Number(attack?.attack_bonus) || 0;
  const damageBonus = Number(attack?.damage_bonus) || 0;
  return {
    ability,
    abilityMod,
    attackTotal: abilityMod + proficiencyBonus + attackBonus,
    damageModifier: abilityMod + damageBonus + generalDamageBonus,
    attackBonus,
    damageBonus: damageBonus + generalDamageBonus,
    generalDamageBonus,
    legacy: false
  };
}

export function getWeaponDamageModes(weapon) {
  if (!weapon) return [];
  const modes = [{
    id: 'default',
    label: weapon.damage_mode_label || 'Una mano',
    damageDie: weapon.damage_die || null,
    damageModifier: Number(weapon.damage_modifier) || 0,
    attackModifier: Number(weapon.attack_modifier) || 0,
    damageType: weapon.damage_type || null
  }];
  const rawModes = weapon.weapon_damage_modes;
  let customModes = [];
  if (Array.isArray(rawModes)) {
    customModes = rawModes;
  } else if (typeof rawModes === 'string' && rawModes.trim()) {
    try {
      const parsed = JSON.parse(rawModes);
      customModes = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      customModes = [];
    }
  }
  customModes
    .map((mode, index) => ({
      id: mode.id || `mode-${index + 1}`,
      label: mode.label || mode.name || `Impugnatura ${index + 1}`,
      damageDie: mode.damage_die || mode.damageDie || null,
      damageModifier: Number(mode.damage_modifier ?? mode.damageModifier) || 0,
      attackModifier: Number(mode.attack_modifier ?? mode.attackModifier ?? weapon.attack_modifier) || 0,
      damageType: mode.damage_type || mode.damageType || weapon.damage_type || null
    }))
    .filter((mode) => mode.damageDie)
    .forEach((mode) => modes.push(mode));
  if (modes.length === 1 && weapon.has_alternate_damage_mode && weapon.alternate_damage_die) {
    modes.push({
      id: 'alternate',
      label: weapon.alternate_damage_label || 'Due mani',
      damageDie: weapon.alternate_damage_die,
      damageModifier: Number(weapon.alternate_damage_modifier) || 0,
      attackModifier: Number(weapon.alternate_attack_modifier ?? weapon.attack_modifier) || 0,
      damageType: weapon.alternate_damage_type || weapon.damage_type || null
    });
  }
  return modes;
}

export function buildWeaponDamageOverlayConfig(character, weapon, modeId = 'default') {
  if (!character || !weapon) return null;
  const data = character.data || {};
  const weaponRange = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
  const attackAbility = weapon.attack_ability
    || (weaponRange === 'ranged' ? 'dex' : 'str');
  const abilityMod = getAbilityModifier(data.abilities?.[attackAbility]) ?? 0;
  const damageBonusMelee = Number(data.damage_bonus_melee ?? data.damage_bonus) || 0;
  const damageBonusRanged = Number(data.damage_bonus_ranged ?? data.damage_bonus) || 0;
  const damageBonus = weaponRange === 'ranged' ? damageBonusRanged : damageBonusMelee;
  const mode = getWeaponDamageModes(weapon).find((entry) => entry.id === modeId) || getWeaponDamageModes(weapon)[0];
  const damageTotal = abilityMod + (Number(mode?.damageModifier) || 0) + damageBonus;
  const dice = parseDamageDice(mode?.damageDie);
  if (!dice) return null;
  const modeLabel = mode?.id && mode.id !== 'default' ? ` (${mode.label})` : '';
  return {
    title: `Danni ${weapon.name}${modeLabel}`,
    notation: dice.notation,
    modifier: damageTotal,
    damageType: mode?.damageType || null
  };
}

