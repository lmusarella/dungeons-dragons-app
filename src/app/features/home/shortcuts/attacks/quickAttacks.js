import { openConfirmModal, openFormModal } from '../../../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../../../shared/utils/html.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { getEquipSlots } from '../inventory/utils.js';
import { calculateUnarmedAttackBonuses } from './utils.js';
import { openQuickRollEditor } from '../shared/quickRollEditor.js';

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

export async function openQuickAttackDetail(character, index, onRender) {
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
    title: attack.name || 'Attacco', content, submitLabel: 'Chiudi', cancelLabel: null, showFooter: false,
    cardClass: 'modal-card--power-detail',
    onOpen: ({ modal, formEl }) => {
      const actionInput = document.createElement('input');
      actionInput.type = 'hidden'; actionInput.name = 'quick_attack_action'; formEl.append(actionInput);
      const actions = modal.querySelector('[data-form-header-actions]');
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'resource-action-button resource-icon-button'; edit.title = 'Modifica'; edit.setAttribute('aria-label', 'Modifica attacco'); edit.textContent = '✏️';
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'resource-action-button resource-icon-button icon-button--danger'; remove.title = 'Elimina'; remove.setAttribute('aria-label', 'Elimina attacco'); remove.textContent = '🗑️';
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
