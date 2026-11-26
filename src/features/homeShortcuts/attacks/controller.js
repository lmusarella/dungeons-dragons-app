import { getState, updateCache } from '../../../app/state.js';
import { cacheSnapshot } from '../../../lib/offline/cache.js';
import { getEquipSlots } from '../inventory/utils.js';
import { createToast } from '../../../ui/components.js';
import { getActiveWildShape } from '../../character/statBlocks.js';
import { weaponForAttackRange } from './attackRanges.js';
import { openEquipmentMannequin } from '../inventory/equipment/equipmentMannequin.js';
import { openAttackConfigurator, openQuickAttackDetail } from './quickAttacks.js';
import {
  buildWeaponDamageOverlayConfig,
  calculateUnarmedAttackBonuses,
  formatSigned,
  getAbilityModifier,
  getWeaponDamageModes,
  normalizeNumber
} from './utils.js';
import {
  getAutomaticAttackRollEffects,
  getManualRollAdjustment,
  resolveRollModeEffects
} from '../../character/home/flows/rollRules.js';
import { openDiceOverlay, updateDiceOverlayWarning } from '../../dice-roller/overlay/dice.js';
import { updateItem } from '../inventory/inventoryApi.js';
import { ammunitionTypeLabels } from '../inventory/constants.js';

export function buildAttackRollOptions(character, items = [], companions = []) {
  const data = character.data || {};
  const attackBonusMelee = Number(data.attack_bonus_melee ?? data.attack_bonus) || 0;
  const attackBonusRanged = Number(data.attack_bonus_ranged ?? data.attack_bonus) || 0;
  const equippedWeapons = items.filter((item) => item.category === 'weapon' && item.equipable && getEquipSlots(item).length);
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus) ?? 0;
  const proficiencies = data.proficiencies || {};
  const automaticEffects = getAutomaticAttackRollEffects(character);
  const withRollMode = (value, label, modifier) => {
    const rollMode = resolveRollModeEffects([
      ...automaticEffects,
      getManualRollAdjustment(character, 'attack_rolls', value, label)
    ]);
    return { value, label: `${label} (${formatSigned(modifier)})`, shortLabel: label, modifier, ...rollMode };
  };

  const options = equippedWeapons.map((weapon) => {
    const range = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
    const ability = weapon.attack_ability || (range === 'ranged' ? 'dex' : 'str');
    const proficient = weapon.weapon_type === 'simple'
      ? Boolean(proficiencies.weapon_simple)
      : weapon.weapon_type === 'martial' && Boolean(proficiencies.weapon_martial);
    const selectedMode = getWeaponDamageModes(weapon)
      .find((mode) => mode.id === weapon.selected_damage_mode) || getWeaponDamageModes(weapon)[0];
    const modifier = (getAbilityModifier(data.abilities?.[ability]) ?? 0)
      + (proficient ? proficiencyBonus : 0)
      + (Number(selectedMode?.attackModifier) || 0)
      + (range === 'ranged' ? attackBonusRanged : attackBonusMelee);
    return withRollMode(`weapon:${weapon.id ?? weapon.name}`, weapon.name, modifier);
  });

  (Array.isArray(data.unarmed_attacks) ? data.unarmed_attacks : []).forEach((attack, index) => {
    const name = attack.name || `Colpo senz’arma ${index + 1}`;
    options.push(withRollMode(`unarmed:${index}`, name, calculateUnarmedAttackBonuses(data, attack).attackTotal));
  });
  const wildShape = getActiveWildShape(character, companions);
  wildShape?.statBlock.attacks.forEach((attack, index) => {
    const name = attack.name || `Attacco ${index + 1}`;
    options.push(withRollMode(`wildshape:${index}`, name, Number(attack.to_hit) || 0));
  });
  const spellcasting = data.spellcasting || {};
  const spellAbilityMod = getAbilityModifier(data.abilities?.[spellcasting.ability]);
  if (spellcasting.ability && spellAbilityMod !== null) {
    (Array.isArray(data.spells) ? data.spells : [])
      .filter((spell) => (spell.kind === 'cantrip' || Number(spell.level) === 0) && spell.attack_roll)
      .forEach((spell) => options.push(withRollMode(`spell:${spell.id}`, spell.name, spellAbilityMod + proficiencyBonus)));
  }
  return options;
}

function findAmmunition(items, weapon) {
  if (!weapon?.consumes_ammunition) return null;
  const requiredType = weapon.required_ammunition_type || weapon.ammunition_type;
  return items
    .filter((item) => item.id !== weapon.id && item.category !== 'container')
    .filter((item) => !requiredType || item.ammunition_type === requiredType)
    .filter((item) => Number(item.qty) > 0)
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'it', { sensitivity: 'base' }))[0] || null;
}

function ammunitionWarning(weapon, ammunition) {
  if (!ammunition) return null;
  const name = ammunition.name || ammunitionTypeLabels.get(weapon.required_ammunition_type || weapon.ammunition_type) || 'munizione';
  const quantity = Number(ammunition.qty) || 0;
  return quantity > 0 ? `Questo tiro consumerà 1 munizione: ${name} (${quantity} disponibili).` : `Munizioni esaurite: ${name}.`;
}

async function consumeAmmunition(items, weapon, onRefresh) {
  const ammunition = findAmmunition(items, weapon);
  if (!ammunition) return null;
  const quantity = Math.max((Number(ammunition.qty) || 0) - 1, 0);
  const saved = await updateItem(ammunition.id, { qty: quantity });
  const nextAmmunition = { ...ammunition, ...(saved || {}), qty: quantity };
  const nextItems = (getState().cache.items || items).map((item) => String(item.id) === String(ammunition.id) ? nextAmmunition : item);
  updateCache('items', nextItems);
  await cacheSnapshot({ items: nextItems });
  createToast(`${ammunition.name} consumato (${quantity} rimasti)`, 'warning');
  await onRefresh?.();
  return nextAmmunition;
}

function openAttackRoll({ attackKey, range, character, sheetCharacter, items, companions, canEditCharacter, openRoller, onRefresh }) {
  if (!character || !attackKey) return;
  const rollItems = range
    ? items.map((item) => `weapon:${item.id ?? item.name}` === attackKey ? weaponForAttackRange(item, range) : item)
    : items;
  const options = buildAttackRollOptions(sheetCharacter || character, rollItems, companions);
  const selected = options.find((entry) => entry.value === attackKey);
  if (!selected) return;
  const weaponId = attackKey.startsWith('weapon:') ? attackKey.replace('weapon:', '') : null;
  const weapon = weaponId ? items.find((item) => String(item.id) === weaponId || item.name === weaponId) : null;
  const ammunition = weapon?.consumes_ammunition ? findAmmunition(items, weapon) : null;
  if (weapon?.consumes_ammunition && !ammunition) return createToast('Munizioni esaurite o non disponibili per questa arma.', 'error');
  let queue = Promise.resolve();
  openRoller({
    title: `Tiro per Colpire • ${selected.shortLabel || selected.label}`,
    mode: 'd20',
    rollType: 'TC',
    selection: { label: 'Attacco', options, value: selected.value },
    allowInspiration: Boolean(character.data?.inspiration) && canEditCharacter,
    weakPoints: Number(character.data?.hp?.weak_points) || 0,
    characterId: character.id,
    historyLabel: selected.shortLabel || selected.label,
    warning: ammunitionWarning(weapon, ammunition),
    onRollComplete: () => {
      if (!weapon?.consumes_ammunition) return;
      queue = queue.then(async () => {
        const consumed = await consumeAmmunition(getState().cache.items || items, weapon, onRefresh);
        if (!consumed) {
          createToast('Munizioni esaurite o non disponibili per questa arma.', 'error');
          updateDiceOverlayWarning('Munizioni esaurite o non disponibili per questa arma.');
          return;
        }
        updateDiceOverlayWarning(ammunitionWarning(weapon, consumed));
      }).catch(() => createToast('Errore consumo munizioni', 'error'));
    }
  });
}

function openDamageRoll({ rollKey, button, character, items, companions }) {
  if (!character || !rollKey || rollKey.startsWith('spell:')) return;
  let config = null;
  if (rollKey.startsWith('wildshape:')) {
    const wildShape = getActiveWildShape(character, companions);
    const attack = wildShape?.statBlock.attacks?.[Number(rollKey.replace('wildshape:', '')) || 0];
    if (attack?.damage && attack.damage !== '-') {
      config = { title: `${wildShape.companion.name} · Danni ${attack.name || 'Attacco'}`, notation: attack.damage, modifier: Number(attack.damage_modifier) || 0, historyLabel: `${wildShape.companion.name} · ${attack.name || 'Danni'}` };
    }
  } else if (rollKey.startsWith('unarmed:')) {
    const attack = character.data?.unarmed_attacks?.[Number(rollKey.replace('unarmed:', '')) || 0];
    if (attack?.damage && attack.damage !== '-') {
      const stats = calculateUnarmedAttackBonuses(character.data || {}, attack);
      config = { title: `Danni ${attack.name || 'Colpo senz’arma'}`, notation: attack.damage, modifier: stats.damageModifier, historyLabel: attack.name || 'Colpo senz’arma' };
    }
  } else {
    const [, lookup, mode = 'default'] = rollKey.startsWith('weapon:') ? rollKey.split(':') : [null, rollKey, 'default'];
    const weapon = items.find((item) => String(item.id) === lookup || item.name === lookup);
    if (weapon) config = buildWeaponDamageOverlayConfig(character, button.closest('[data-attack-range]') ? weaponForAttackRange(weapon, button.closest('[data-attack-range]').dataset.attackRange) : weapon, mode);
  }
  if (!config) return createToast('Danno non calcolabile per questo attacco.', 'error');
  openDiceOverlay({ keepOpen: true, mode: 'generic', rollType: 'DMG', characterId: character.id, sneakAttackDice: character.data?.sneak_attack_dice || null, ...config });
}

export function createAttackConfigurator({ character, items, onRefresh }) {
  return () => openAttackConfigurator(character, items, onRefresh, {
    onEquipWeapon: async (weapon) => {
      const result = await openEquipmentMannequin({
        items, initialItemId: weapon.id, singleItem: true, canEdit: true,
        title: `Equipaggia · ${weapon.name || 'Arma'}`,
        onEquip: async (item, slots, currentItems) => {
          if (!item.weapon_type) return createToast('Definisci il tipo di arma prima di equipaggiarla', 'error'), false;
          const proficiencies = character?.data?.proficiencies || {};
          const proficient = item.weapon_type === 'improvised' || (item.weapon_type === 'simple' ? proficiencies.weapon_simple : proficiencies.weapon_martial);
          if (!proficient) return createToast('Non hai la competenza per equipaggiare questa arma', 'error'), false;
          const occupied = currentItems.some((entry) => String(entry.id) !== String(item.id) && !entry.sovrapponibile && getEquipSlots(entry).some((slot) => slots.includes(slot)));
          if (occupied) return createToast('Lo slot selezionato è già occupato', 'error'), false;
          return updateItem(item.id, { equip_slot: slots[0] || null, equip_slots: slots });
        },
        onUnequip: (item) => updateItem(item.id, { equip_slot: null, equip_slots: [] })
      });
      if (result?.changed) await onRefresh?.();
    }
  });
}

export function bindAttackShortcut({ container, character, sheetCharacter, items = [], companions = [], canEditCharacter, openRoller, onRefresh }) {
  container.querySelectorAll('[data-roll-attack]').forEach((control) => control.addEventListener('click', (event) => {
    if (!control.matches('button') && event.target.closest('button')) return;
    openAttackRoll({ attackKey: control.dataset.rollAttack, range: control.dataset.attackRange, character, sheetCharacter, items, companions, canEditCharacter, openRoller, onRefresh });
  }));
  container.querySelectorAll('[data-roll-damage]').forEach((button) => button.addEventListener('click', () => {
    openDamageRoll({ rollKey: button.dataset.rollDamage, button, character, items, companions });
  }));
  container.querySelectorAll('[data-cycle-weapon-mode]').forEach((button) => button.addEventListener('click', async () => {
    const weapon = items.find((item) => String(item.id) === button.dataset.cycleWeaponMode || item.name === button.dataset.cycleWeaponMode);
    const modes = weapon ? getWeaponDamageModes(weapon).filter((mode) => mode.damageDie) : [];
    if (modes.length <= 1) return;
    const currentIndex = Math.max(modes.findIndex((mode) => mode.id === (weapon.selected_damage_mode || modes[0].id)), 0);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    const saved = await updateItem(weapon.id, { selected_damage_mode: nextMode.id });
    const nextItems = (getState().cache.items || items).map((item) => String(item.id) === String(weapon.id) ? { ...item, ...(saved || {}), selected_damage_mode: nextMode.id } : item);
    updateCache('items', nextItems);
    await cacheSnapshot({ items: nextItems });
    createToast(`Modalità ${nextMode.label}`);
    await onRefresh?.();
  }));
  return {
    configure: createAttackConfigurator({ character, items, onRefresh }),
    openCustomAttack: (index) => openQuickAttackDetail(character, index, onRefresh)
  };
}
