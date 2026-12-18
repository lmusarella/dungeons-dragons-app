import { getState, updateCache } from '../../../../core/state/state.js';
import { getEquipSlots } from '../inventory/utils.js';
import { createToast, openConfirmModal, openFormModal } from '../../../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../../../shared/utils/html.js';
import {
  formatSigned,
  getAbilityModifier,
  getUnarmedAttackAbility,
  normalizeNumber,
  parseDamageDice
} from '../../../../shared/utils/character.js';
import { getActiveWildShape } from '../../displayCharacter/wildShape.controller.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { openEquipmentMannequin } from '../inventory/equipment/equipmentMannequin.controller.js';
import { openQuickRollEditor } from '../shared/quickRollEditor.js';
import { actionWithValue, detailSurface, textElement, weaponFact } from '../shared/playCardUtils.js';
import {
  getAutomaticAttackRollEffects,
  getManualRollAdjustment,
  resolveRollModeEffects
} from '../../displayCharacter/rollAdjustments.controller.js';
import { openDiceOverlay, updateDiceOverlayWarning } from '../../../../shared/dice-roller/overlay/dice.js';
import { updateItem } from '../inventory/services/inventory.repository.js';
import { ammunitionTypeLabels } from '../inventory/inventory.constants.js';

export function weaponForAttackRange(weapon, range) {
  const original = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
  return { ...weapon, weapon_range: range, attack_ability: weapon.attack_ability || (original === 'ranged' ? 'dex' : 'str') };
}

export function weaponAttackVariants(weapon) {
  const range = weapon.weapon_range || (weapon.range_normal ? 'ranged' : 'melee');
  return (range === 'melee' && weapon.is_thrown ? ['melee', 'ranged'] : [range])
    .map((entry) => weaponForAttackRange(weapon, entry));
}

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
    } catch {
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
  const attackAbility = weapon.attack_ability || (weaponRange === 'ranged' ? 'dex' : 'str');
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
  createToast(`${ammunition.name} consumato (${quantity} rimasti)`, 'warning');
  await onRefresh?.();
  return nextAmmunition;
}

function openAttackRoll({ attackKey, range, character, sheetCharacter, items, companions, canEditCharacter, openRoller, onRefresh, onRequestDamage = null }) {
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
    allowMultipleAttacks: true,
    onRequestDamage,
    warning: ammunitionWarning(weapon, ammunition),
    onRollComplete: ({ attackCount = 1 } = {}) => {
      if (!weapon?.consumes_ammunition) return;
      queue = queue.then(async () => {
        let consumed = null;
        for (let index = 0; index < attackCount; index += 1) {
          consumed = await consumeAmmunition(getState().cache.items || items, weapon, index === attackCount - 1 ? onRefresh : null);
          if (!consumed) {
            createToast('Munizioni esaurite o non disponibili per questa arma.', 'error');
            updateDiceOverlayWarning('Munizioni esaurite o non disponibili per questa arma.');
            return;
          }
        }
        updateDiceOverlayWarning(ammunitionWarning(weapon, consumed));
      }).catch(() => createToast('Errore consumo munizioni', 'error'));
    }
  });
}

function openDamageRoll({ rollKey, button, character, items, companions, initialAttackCount = 1, criticalAttackIndexes = [] }) {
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
  openDiceOverlay({ keepOpen: true, mode: 'generic', rollType: 'DMG', characterId: character.id, sneakAttackDice: character.data?.sneak_attack_dice || null, allowMultipleAttacks: true, initialAttackCount, criticalAttackIndexes, ...config });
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
    const attackCard = control.closest('.attack-card, .concept-attack-card, [data-concept-filter-card="attacks"]');
    const damageButton = attackCard?.querySelector('[data-roll-damage]') || null;
    const onRequestDamage = damageButton
      ? ({ attackCount = 1, criticalAttackIndexes = [] } = {}) => openDamageRoll({ rollKey: damageButton.dataset.rollDamage, button: damageButton, character, items, companions, initialAttackCount: attackCount, criticalAttackIndexes })
      : null;
    openAttackRoll({ attackKey: control.dataset.rollAttack, range: control.dataset.attackRange, character, sheetCharacter, items, companions, canEditCharacter, openRoller, onRefresh, onRequestDamage });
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
    createToast(`Modalità ${nextMode.label}`);
    await onRefresh?.();
  }));
  return {
    configure: createAttackConfigurator({ character, items, onRefresh }),
    openCustomAttack: (index, options) => openQuickAttackDetail(character, index, onRefresh, options)
  };
}

export async function openAttackConfigurator(character, items = [], onRender, { onEquipWeapon } = {}) {
  if (!character) return;
  const availableWeapons = items.filter((item) => item.category === 'weapon' && item.equipable && !getEquipSlots(item).length);
  const content = document.createElement('div');
  content.className = 'attack-configurator';
  content.innerHTML = `
    <section class="attack-configurator__section">
      <div class="attack-configurator__heading"><span aria-hidden="true">✦</span><div><strong>Attacco senz’armi</strong><small>Crea pugni, calci, morsi o altri attacchi personalizzati.</small></div></div>
      <label class="attack-configurator__option attack-configurator__option--unarmed">
        <input type="radio" name="attack_configuration" value="unarmed" />
        <span class="attack-configurator__visual" aria-hidden="true">⚔</span>
        <span><strong>Aggiungi attacco senz’armi</strong><small>Configura caratteristica, tiro per colpire e danni.</small></span>
        <b aria-hidden="true">✓</b>
      </label>
    </section>
    <section class="attack-configurator__section">
      <div class="attack-configurator__heading"><span aria-hidden="true">◇</span><div><strong>Armi equipaggiabili</strong><small>Seleziona un’arma dell’inventario e assegnala al manichino.</small></div></div>
      ${availableWeapons.length ? `<div class="attack-configurator__weapon-grid">
        ${availableWeapons.map((item) => {
    const image = sanitizeImageUrl(item.image_url);
    return `
          <label class="attack-configurator__option">
            <input type="radio" name="attack_configuration" value="weapon:${escapeHtml(item.id)}" />
            ${image ? `<img class="attack-configurator__weapon-image" src="${image}" alt="" />` : '<span class="attack-configurator__visual" aria-hidden="true">◇</span>'}
            <span><strong>${escapeHtml(item.name || 'Arma')}</strong><small>${escapeHtml(item.weapon_type || 'Arma equipaggiabile')}</small></span>
            <b aria-hidden="true">✓</b>
          </label>`;
  }).join('')}
      </div>` : '<p class="attack-configurator__empty">Non ci sono armi equipaggiabili libere nell’inventario.</p>'}
    </section>
  `;
  const result = await openFormModal({
    title: 'Configura attacco',
    content,
    submitLabel: 'Continua',
    cancelLabel: 'Annulla',
    cardClass: 'modal-card--attack-configurator',
    onOpen: ({ modal }) => {
      const submit = modal.querySelector('[data-form-submit]');
      const sync = () => { if (submit) submit.disabled = !content.querySelector('input[name="attack_configuration"]:checked'); };
      content.addEventListener('change', sync);
      sync();
      return () => content.removeEventListener('change', sync);
    }
  });
  const selection = result?.get('attack_configuration')?.toString() || '';
  if (!selection) return;
  if (selection === 'unarmed') {
    await openQuickRollEditor(character, 'attack', onRender);
    return;
  }
  const weaponId = selection.startsWith('weapon:') ? selection.slice('weapon:'.length) : '';
  const weapon = availableWeapons.find((item) => String(item.id) === weaponId);
  if (weapon) await onEquipWeapon?.(weapon, availableWeapons);
}

export async function openQuickAttackDetail(character, index, onRender, { shortcutSize = false } = {}) {
  const attack = character?.data?.unarmed_attacks?.[index];
  if (!attack) return;
  const totals = calculateUnarmedAttackBonuses(character.data || {}, attack);
  const content = document.createElement('section');
  content.className = 'power-detail-layout quick-attack-detail';
  content.innerHTML = `
    <div class="power-detail-hero">
      <span class="power-detail-hero__icon" aria-hidden="true">⚔</span>
      <div><span class="eyebrow">Attacco personalizzato</span><h3>${escapeHtml(attack.name || 'Colpo senz’arma')}</h3></div>
    </div>
    <dl class="power-detail-facts">
      <div><dt>Caratteristica</dt><dd>${String(attack.ability || 'str').toUpperCase()}</dd></div>
      <div><dt>Tiro per colpire</dt><dd>${totals.attackTotal >= 0 ? '+' : ''}${totals.attackTotal}</dd></div>
      <div><dt>Danni</dt><dd>${escapeHtml(attack.damage || '1')}${totals.damageModifier ? ` ${totals.damageModifier >= 0 ? '+' : ''}${totals.damageModifier}` : ''}</dd></div>
    </dl>`;
  const result = await openFormModal({
    title: attack.name || 'Attacco', content, submitLabel: 'Chiudi', cancelLabel: null, showFooter: true,
    cardClass: ['modal-card--power-detail', shortcutSize ? 'modal-card--shortcut-size' : ''],
    onOpen: ({ modal, formEl }) => {
      const actionInput = document.createElement('input');
      actionInput.type = 'hidden'; actionInput.name = 'quick_attack_action'; formEl.append(actionInput);
      const actions = modal.querySelector('[data-form-header-actions]');
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'icon-button'; edit.title = 'Modifica'; edit.setAttribute('aria-label', 'Modifica attacco'); edit.textContent = '✏️';
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'icon-button icon-button--danger'; remove.title = 'Elimina'; remove.setAttribute('aria-label', 'Elimina attacco'); remove.textContent = '🗑️';
      edit.addEventListener('click', () => { actionInput.value = 'edit'; formEl.requestSubmit(); });
      remove.addEventListener('click', () => { actionInput.value = 'delete'; formEl.requestSubmit(); });
      actions?.append(edit, remove);
      return () => { edit.remove(); remove.remove(); actionInput.remove(); };
    }
  });
  const action = result?.get('quick_attack_action');
  if (action === 'edit') {
    await openQuickRollEditor(character, 'attack', onRender, { index });
  } else if (action === 'delete') {
    const confirmed = await openConfirmModal({ title: 'Elimina attacco', message: `Eliminare “${attack.name || 'Colpo senz’arma'}”?`, confirmLabel: 'Elimina', cancelLabel: 'Annulla' });
    if (!confirmed) return;
    const data = character.data || {};
    const attacks = (data.unarmed_attacks || []).filter((_, attackIndex) => attackIndex !== index);
    await saveCharacterData(character, { ...data, unarmed_attacks: attacks }, 'Attacco eliminato', onRender);
  }
}

export function buildAttackPlayCard({ card, name, footer, header, content }) {
  const rollAttack = card.dataset.rollAttack;
  const attackRange = card.dataset.attackRange;
  const origin = card.dataset.attackOrigin || 'Attacco';
  const magicLabel = card.dataset.attackMagic === 'true' ? 'Magico' : 'Non magico';
  const damageType = card.dataset.attackDamageType;
  const rangeLabel = card.dataset.attackRangeLabel;
  const ammoLabel = card.dataset.attackAmmoLabel;
  const ammoValue = card.dataset.attackAmmoValue;
  const gripLabel = card.dataset.attackGripLabel;
  const bonus = card.querySelector('.attack-card__sigil strong')?.textContent || '—';
  const damageText = card.querySelector('.attack-card__damage')?.textContent.replace(/^\s*Danni\s*/i, '').trim() || '—';
  const damage = card.querySelector('[data-roll-damage]');
  const isHybrid = attackRange === 'hybrid';
  const appendHitAction = (range, value, label = 'Tiro per colpire') => {
    const hit = textElement('button', 'play-card__button', '');
    hit.type = 'button';
    hit.dataset.rollAttack = rollAttack;
    if (range) hit.dataset.attackRange = range;
    hit.setAttribute('aria-label', `${label} con ${name}`);
    footer.append(actionWithValue(hit, label, value, true));
  };
  if (rollAttack && isHybrid) appendHitAction('melee', card.dataset.attackMeleeBonus || bonus);
  else if (rollAttack) appendHitAction(attackRange, bonus);
  if (damage) {
    const damageActions = document.createElement('span');
    damageActions.className = 'play-card__damage-actions';
    const appendDamageAction = (source, range, value, label = '') => {
      if (range) source.dataset.attackRange = range;
      source.className = 'play-card__button play-card__button--damage';
      source.replaceChildren(document.createTextNode(value || 'Danni'));
      if (label) source.setAttribute('aria-label', `${label}: ${value}`);
      damageActions.append(source);
    };
    if (isHybrid) appendDamageAction(damage, 'melee', card.dataset.attackMeleeDamage || damageText, `Danni in mischia con ${name}`);
    else appendDamageAction(damage, attackRange, damageText, `Danni con ${name}`);
    footer.append(damageActions);
  }
  card.className = 'play-card play-card--attack';
  const eyebrow = header.querySelector('.play-card__eyebrow');
  eyebrow.textContent = `${isHybrid ? 'Ibrida' : attackRange === 'ranged' ? 'Distanza' : 'Mischia'} · ${origin}`;
  const metadata = document.createElement('div');
  metadata.className = 'play-card__metadata play-card__metadata--heading';
  eyebrow.replaceWith(metadata);
  metadata.append(eyebrow);
  if (damageType) metadata.append(textElement('span', 'play-card__damage-type', damageType));
  header.append(textElement('span', `play-card__trait play-card__trait--corner ${magicLabel === 'Magico' ? 'is-magic' : ''}`, magicLabel));
  const weaponFacts = [weaponFact('Gittata', rangeLabel), weaponFact(ammoLabel, ammoValue), weaponFact('Impugnatura', gripLabel)].filter(Boolean);
  if (weaponFacts.length) {
    const facts = document.createElement('div');
    facts.className = 'play-card__weapon-facts';
    facts.append(...weaponFacts);
    content.append(facts);
  }
  card._detailSurface = detailSurface(header, content, {
    itemId: card.dataset.attackItemId,
    customAttackIndex: card.dataset.customAttackIndex,
    label: `Apri la scheda di ${name}`
  });
  delete card.dataset.rollAttack;
}
