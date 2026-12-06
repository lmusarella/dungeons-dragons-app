import { getState } from '../../../../core/state/state.js';
import {
  attachNumberStepper,
  buildInput,
  buildSelect,
  buildTextarea,
  createToast,
  openFormModal
} from '../../../../shared/ui/components.js';
import { createResource, updateResource } from '../../services/character.repository.js';
import { damageTypeList, savingThrowList } from '../../../../shared/constants/character.js';
import { attachUnifiedDetailActions } from '../../../../shared/modal/detailManagement.js';
import {
  buildModalRow as buildRow,
  activateModalWizardStep,
  hasUsableDetailImage,
  validateModalWizardStep
} from '../../../../shared/modal/modalForm.js';
import { escapeHtml, renderSimpleMarkup } from '../../../../shared/utils/html.js';

export function buildResourceFacts(resource, { parent = null } = {}) {
  const recovery = { short_rest: 'Riposo breve', long_rest: 'Riposo lungo', daily: 'Ogni giorno', none: 'Nessun consumo' };
  const max = Math.max(0, Number(resource.max_uses) || 0);
  const remaining = Math.max(0, max - Math.max(0, Number(resource.used) || 0));
  const isPool = resource.resource_type === 'pool';
  const formatCharges = (value) => {
    const amount = Math.max(0, Number(value) || 0);
    if (!amount) return null;
    if (isPool && max) return `${Math.min(100, Math.round((amount / max) * 100))}%`;
    return `${amount} ${amount === 1 ? 'carica' : 'cariche'}`;
  };
  const savingThrowLabels = { str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma' };
  const facts = [
    ['Attivazione', resource.cast_time],
    ['Origine', resource.catalog_key ? 'Catalogo D&D' : null],
    ['Risorsa consumata', parent?.name || null],
    ['Saldo risorsa', parent && Number(parent.max_uses) ? `${Math.max(0, Number(parent.max_uses) - Math.max(0, Number(parent.used) || 0))} / ${Number(parent.max_uses)}` : null],
    ['Disponibili', max ? `${remaining} / ${max}` : null],
    ['Recupero', resource.reset_on ? (recovery[resource.reset_on] || resource.reset_on) : null],
    ['Tiro', resource.damage_dice_notation ? `${resource.damage_dice_notation}${Number(resource.damage_modifier) ? ` ${Number(resource.damage_modifier) > 0 ? '+' : ''}${Number(resource.damage_modifier)}` : ''}` : null],
    ['Tiro salvezza', savingThrowLabels[resource.saving_throw_ability] || null],
    ['Costo', resource.resource_cost_variable ? 'Variabile' : resource.parent_resource_id ? String(Math.max(1, Number(resource.resource_cost) || 1)) : null],
    ['Recupero breve', formatCharges(resource.recovery_short)],
    ['Recupero lungo', formatCharges(resource.recovery_long)]
  ].filter(([, value]) => value !== null && value !== undefined && value !== '');
  if (!facts.length) return '';
  return `<dl class="power-detail-facts">${facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
}

function attachDetailManagementActions(modal, formEl, { onEdit, onDelete } = {}) {
  return attachUnifiedDetailActions(modal, formEl, { onEdit, onDelete });
}

export async function openResourcePoolConsumeModal(resource) {
  const maxUses = Math.max(0, Number(resource?.max_uses) || 0);
  const used = Math.max(0, Math.min(Number(resource?.used) || 0, maxUses));
  const remaining = Math.max(maxUses - used, 0);
  if (!remaining) return null;

  const content = document.createElement('div');
  content.className = 'modal-form-grid ui-form-grid hp-shortcut-fields resource-pool-consume';

  const availability = document.createElement('p');
  availability.className = 'resource-pool-consume__availability';
  availability.innerHTML = `<span>Pool disponibile</span><strong>${remaining}/${maxUses}</strong>`;

  const amountField = buildInput({
    label: 'Quantità da consumare',
    name: 'pool_amount',
    type: 'number',
    value: '1'
  });
  amountField.classList.add('hp-shortcut-fields__amount');
  const amountInput = amountField.querySelector('input');
  if (amountInput) {
    amountInput.min = '1';
    amountInput.max = String(remaining);
    amountInput.required = true;
    attachNumberStepper(amountInput, { min: 1, max: remaining });
  }

  const row = document.createElement('div');
  row.className = 'modal-form-row ui-form-row modal-form-row--balanced ui-form-row--balanced hp-shortcut-fields__row';
  row.appendChild(amountField);
  content.append(availability, row);

  const formData = await openFormModal({
    title: resource?.name ? `Consuma ${resource.name}` : 'Consuma pool',
    submitLabel: 'Consuma',
    cancelLabel: 'Annulla',
    content
  });
  if (!formData) return null;
  return Math.max(1, Math.min(Number(formData.get('pool_amount')) || 1, remaining));
}


export async function openVariableResourceCostModal(resource, parentResource) {
  const maxUses = Math.max(0, Number(parentResource?.max_uses) || 0);
  const used = Math.max(0, Math.min(Number(parentResource?.used) || 0, maxUses));
  const remaining = Math.max(maxUses - used, 0);
  if (!remaining) return null;

  const content = document.createElement('div');
  content.className = 'modal-form-grid ui-form-grid hp-shortcut-fields resource-pool-consume';
  const availability = document.createElement('p');
  availability.className = 'resource-pool-consume__availability';
  availability.innerHTML = `<span>Risorsa disponibile</span><strong>${remaining}/${maxUses}</strong>`;
  const amountField = buildInput({
    label: 'Costo da consumare',
    name: 'variable_resource_cost',
    type: 'number',
    value: '1'
  });
  amountField.classList.add('hp-shortcut-fields__amount');
  const amountInput = amountField.querySelector('input');
  if (amountInput) {
    amountInput.min = '1';
    amountInput.max = String(remaining);
    amountInput.required = true;
    attachNumberStepper(amountInput, { min: 1, max: remaining });
  }
  const row = document.createElement('div');
  row.className = 'modal-form-row ui-form-row modal-form-row--balanced ui-form-row--balanced hp-shortcut-fields__row';
  row.appendChild(amountField);
  content.append(availability, row);

  const formData = await openFormModal({
    title: resource?.name ? `Costo di ${resource.name}` : 'Costo sotto-abilità',
    submitLabel: 'Usa',
    cancelLabel: 'Annulla',
    content
  });
  if (!formData) return null;
  return Math.max(1, Math.min(Number(formData.get('variable_resource_cost')) || 1, remaining));
}

export async function openResourceOptionModal(resource, childResources = [], {
  onRollOption,
  present = openFormModal
} = {}) {
  if (!childResources.length) return null;
  const maxUses = Math.max(0, Number(resource?.max_uses) || 0);
  const used = Math.max(0, Number(resource?.used) || 0);
  const remaining = Math.max(maxUses - used, 0);
  const options = childResources.map((child) => {
    const variableCost = Boolean(child.resource_cost_variable);
    const cost = variableCost ? 1 : Math.max(1, Number(child.resource_cost) || 1);
    return { child, cost, variableCost, available: remaining >= cost };
  });
  const firstAvailableId = options.find((option) => option.available)?.child.id;
  const content = document.createElement('div');
  content.className = 'resource-option-picker';
  content.innerHTML = `
    <p class="muted">Scegli come usare <strong>${escapeHtml(resource?.name || 'questa abilità')}</strong>. Hai <strong>${remaining}</strong> risorse disponibili.</p>
    <div class="resource-option-picker__list">
      ${options.map(({ child, cost, variableCost, available }) => {
    const diceLabel = child.damage_dice_notation
      ? `${child.damage_dice_notation}${Number(child.damage_modifier) ? ` ${Number(child.damage_modifier) > 0 ? '+' : ''}${Number(child.damage_modifier)}` : ''}`
      : '';
    return `
        <div class="resource-option-picker__item ${available ? '' : 'is-disabled'}">
          <label class="resource-option-picker__choice">
            <input type="radio" name="resource_option_id" value="${escapeHtml(child.id)}" ${String(child.id) === String(firstAvailableId) ? 'checked' : ''} ${available ? '' : 'disabled'} />
            <span class="resource-option-picker__content">
              <span class="resource-option-picker__heading">
                <strong>${escapeHtml(child.name || 'Opzione')}</strong>
                <span class="resource-option-picker__cost ${available ? '' : 'is-unavailable'}">${variableCost ? 'Costo variabile' : `Costo ${cost}`}</span>
              </span>
              <small>${[child.cast_time, diceLabel || 'Nessun tiro'].filter(Boolean).map(escapeHtml).join(' · ')}</small>
              ${child.description ? `<span>${escapeHtml(child.description)}</span>` : ''}
              ${available ? '' : `<small class="resource-option-picker__warning">${variableCost ? 'Non ci sono risorse disponibili.' : `Servono ${cost} risorse; disponibili ${remaining}.`}</small>`}
            </span>
          </label>
          ${diceLabel && onRollOption ? `<button class="resource-option-picker__roll" type="button" data-resource-option-roll="${escapeHtml(child.id)}" aria-label="Tira ${escapeHtml(diceLabel)} per ${escapeHtml(child.name || 'opzione')}" ${available ? '' : 'disabled'}>${escapeHtml(diceLabel)}</button>` : ''}
        </div>
      `;
  }).join('')}
    </div>
  `;
  const formData = await present({
    title: `Usa ${resource?.name || 'abilità'}`,
    submitLabel: 'Usa opzione',
    cancelLabel: 'Annulla',
    content,
    onOpen: ({ modal }) => {
      const submitButton = modal.querySelector('[data-form-submit]');
      const rollButtons = [...modal.querySelectorAll('[data-resource-option-roll]')];
      const rollHandlers = rollButtons.map((button) => {
        const handler = () => {
          const child = childResources.find((entry) => String(entry.id) === String(button.dataset.resourceOptionRoll));
          if (child) onRollOption?.(child);
        };
        button.addEventListener('click', handler);
        return [button, handler];
      });
      if (submitButton) submitButton.disabled = !firstAvailableId;
      return () => {
        rollHandlers.forEach(([button, handler]) => button.removeEventListener('click', handler));
        if (submitButton) submitButton.disabled = false;
      };
    }
  });
  return formData?.get('resource_option_id') || null;
}

export function openResourceDetail(resource, {
  present = openFormModal,
  childResources = [],
  canHaveChildren = Boolean(resource?.can_have_children),
  onUse,
  onReset,
  onRecover,
  onEdit,
  onDelete,
  onCreateChild,
  onOpenChild,
  parentResource = null,
  shortcutSize = false
} = {}) {
  const detail = document.createElement('div');
  detail.className = 'resource-detail';
  const maxUses = Number(resource.max_uses) || 0;
  const used = Math.max(0, Number(resource.used) || 0);
  const remaining = Math.max(maxUses - used, 0);
  const isExhausted = Boolean(maxUses && used >= maxUses);
  const isActive = resource.reset_on !== null && resource.reset_on !== 'none';
  const hasAction = Boolean(maxUses && (isExhausted ? onReset : onUse));
  const canRecoverCharge = Boolean(maxUses > 1 && used > 0 && onRecover);
  const description = resource.description?.trim() || 'Nessuna descrizione disponibile per questa risorsa.';
  const isPool = resource.resource_type === 'pool';
  const poolPercent = maxUses ? Math.min(Math.max((remaining / maxUses) * 100, 0), 100) : 0;
  const hasDisplayImage = hasUsableDetailImage(resource.image_url);
  const imageUrl = resource.image_url?.trim() || '';
  const usageLabel = isPool ? 'Pool disponibile' : 'Cariche disponibili';
  const showChildSection = Boolean(canHaveChildren);
  const resourceFacts = buildResourceFacts(resource, { parent: parentResource }).replace(
    'class="power-detail-facts"',
    'class="spell-manual__facts power-detail-facts"'
  );
  const resourceKind = resource.resource_type === 'passive'
    ? 'Sempre attiva'
    : resource.resource_type === 'pool' ? 'Riserva' : 'Abilità consumabile';

  detail.innerHTML = `
    <article class="spell-manual power-manual ${hasDisplayImage ? 'spell-manual--illustrated' : ''}">
      <header class="spell-manual__hero power-manual__hero">
        ${hasDisplayImage ? `<img class="spell-manual__image" src="${escapeHtml(imageUrl)}" alt="Immagine di ${escapeHtml(resource.name || 'abilità')}" />` : '<span class="spell-manual__crest" aria-hidden="true">◆</span>'}
        <div class="spell-manual__heading">
          <span class="spell-manual__kicker">${escapeHtml(resourceKind)}</span>
          <h3>${escapeHtml(resource.name || 'Abilità')}</h3>
        </div>
      </header>
      ${resourceFacts}
    <section class="spell-manual__body resource-parent-overview resource-parent-overview--text-only">
      <div class="resource-parent-overview__content">
        ${isPool && maxUses ? `
          <div class="resource-pool resource-pool--detail" aria-label="${usageLabel} ${remaining} su ${maxUses}">
            <div class="resource-pool__label"><span>${usageLabel}</span><strong><span class="resource-pool__value">${remaining}/${maxUses}</span><small>${Math.round(poolPercent)}%</small></strong></div>
            <div class="resource-pool__track" role="meter" aria-valuemin="0" aria-valuemax="${maxUses}" aria-valuenow="${remaining}">
              <div class="resource-pool__fill" style="width: ${poolPercent}%;"></div>
            </div>
          </div>
        ` : ''}
        <div class="detail-rich-text">${renderSimpleMarkup(description)}</div>
      </div>
    </section>
    ${showChildSection ? `
      <section class="resource-detail-options">
        <div class="resource-detail-options__header">
          <div>
            <span class="resource-detail-options__eyebrow">Sotto-abilità</span>
            <strong>Opzioni collegate</strong>
            <small>Ogni opzione usa le cariche di ${escapeHtml(resource.name || 'questa abilità')}, ma mantiene i propri dadi e dettagli.</small>
          </div>
          ${onCreateChild ? '<button type="button" data-resource-child-create class="cb__ghost resource-detail-options__add"><span aria-hidden="true">＋</span> Aggiungi</button>' : ''}
        </div>
        ${childResources.length ? `<div class="resource-detail-options__list">
          ${childResources.map((child, index) => {
    const childDescription = child.description?.trim();
    const diceLabel = child.damage_dice_notation
      ? `${child.damage_dice_notation}${Number(child.damage_modifier) ? ` ${Number(child.damage_modifier) > 0 ? '+' : ''}${Number(child.damage_modifier)}` : ''}`
      : 'Nessun tiro';
    return `
            <button type="button" class="resource-detail-option" data-resource-child-open="${escapeHtml(child.id)}">
              <span class="resource-detail-option__branch" aria-hidden="true">${index + 1}</span>
              <div class="resource-detail-option__content">
                <div class="resource-detail-option__heading">
                  <strong>${escapeHtml(child.name || 'Opzione')}</strong>
                  <div class="resource-detail-option__badges">
                    ${child.cast_time ? `<span>${escapeHtml(child.cast_time)}</span>` : ''}
                    <span>${escapeHtml(diceLabel)}</span>
                    <span>${child.resource_cost_variable ? 'Costo variabile' : `Costo ${Math.max(1, Number(child.resource_cost) || 1)}`}</span>
                  </div>
                </div>
                ${childDescription ? `<p>${escapeHtml(childDescription)}</p>` : '<p class="muted">Nessuna descrizione.</p>'}
              </div>
            </button>
          `;
  }).join('')}
        </div>` : '<div class="resource-detail-options__empty"><span aria-hidden="true">◇</span><p>Nessuna sotto-abilità configurata.</p></div>'}
      </section>
    ` : ''}
    </article>
  `;

  return present({
    title: 'Scheda abilità',
    submitLabel: hasAction
      ? (isExhausted ? 'Ripristina' : (isPool ? 'Consuma' : 'Usa'))
      : 'Chiudi',
    cancelLabel: isActive ? (hasAction ? 'Chiudi' : null) : null,
    content: detail,
    showFooter: isActive,
    cardClass: ['modal-card--resource-detail', shortcutSize ? 'modal-card--shortcut-size' : ''],
    onOpen: ({ modal, formEl }) => {
      const cleanupManagementActions = attachDetailManagementActions(modal, formEl, { onEdit, onDelete });
      const createButton = detail.querySelector('[data-resource-child-create]');
      const childButtons = [...detail.querySelectorAll('[data-resource-child-open]')];
      const createHandler = () => onCreateChild?.();
      const childHandlers = childButtons.map((button) => {
        const handler = () => onOpenChild?.(button.dataset.resourceChildOpen);
        button.addEventListener('click', handler);
        return [button, handler];
      });
      createButton?.addEventListener('click', createHandler);

      let recoverButton = null;
      if (canRecoverCharge && !isPool) {
        const submitButton = modal.querySelector('[data-form-submit]');
        const actionsRight = submitButton?.parentElement;
        if (actionsRight) {
          recoverButton = document.createElement('button');
          recoverButton.type = 'submit';
          recoverButton.name = 'resource_action';
          recoverButton.value = 'recover';
          recoverButton.className = 'cb__ghost';
          recoverButton.textContent = 'Recupera Carica';
          actionsRight.insertBefore(recoverButton, submitButton);
        }
      }

      return () => {
        createButton?.removeEventListener('click', createHandler);
        childHandlers.forEach(([button, handler]) => button.removeEventListener('click', handler));
        recoverButton?.remove();
        cleanupManagementActions?.();
      };
    }
  }).then(async (formData) => {
    if (!formData) return;
    const detailAction = formData.get('detail_action');
    if (detailAction === 'edit' && onEdit) {
      onEdit();
      return;
    }
    if (detailAction === 'delete' && onDelete) {
      await onDelete();
      return;
    }
    if (!maxUses) return;
    if (formData.get('resource_action') === 'recover' && onRecover) {
      await onRecover();
      return;
    }
    if (isExhausted && onReset) {
      await onReset();
      return;
    }
    if (!isExhausted && onUse) {
      await onUse();
    }
  });
}

export function openResourceDrawer(character, onSave, resource = null, { parentResourceId = null, present = openFormModal } = {}) {
  if (!character) return;
  const enhanceNumericField = (field, labels = {}) => {
    const input = field?.querySelector('input[type="number"]');
    if (!input) return;
    attachNumberStepper(input, labels);
  };
  const form = document.createElement('div');
  form.className = 'drawer-form modal-form-grid ui-form-grid';
  const buildSection = ({ title, description, content, variant = '' }) => {
    const section = document.createElement('section');
    section.className = ['ability-modal-section', 'ui-form-section', variant].filter(Boolean).join(' ');
    const header = document.createElement('div');
    header.className = 'ability-modal-section__header ui-form-section__header';
    header.innerHTML = `
      <h4 class="ui-form-section__title">${title}</h4>
      ${description ? `<p class="ui-form-section__description">${description}</p>` : ''}
    `;
    section.appendChild(header);
    content.filter(Boolean).forEach((element) => section.appendChild(element));
    return section;
  };
  const nameField = buildInput({ label: 'Nome abilità', name: 'name', placeholder: 'Es. Azione Impetuosa', value: resource?.name ?? '' });
  const nameInput = nameField.querySelector('input');
  if (nameInput) {
    nameInput.required = true;
    nameInput.title = 'Inserisci il nome dell’abilità.';
    nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));
    nameInput.addEventListener('invalid', () => {
      if (nameInput.validity.valueMissing) nameInput.setCustomValidity('Inserisci il nome dell’abilità.');
    });
  }
  const imageField = buildInput({
    label: 'Foto (URL)',
    name: 'image_url',
    placeholder: 'https://.../risorsa.png',
    value: resource?.image_url ?? ''
  });
  const castTimeField = document.createElement('label');
  castTimeField.className = 'field';
  castTimeField.innerHTML = '<span>Tipo di lancio</span>';
  const castTimeSelect = buildSelect([
    { value: 'Sempre attiva', label: 'Sempre attiva' },
    { value: 'Azione', label: 'Azione' },
    { value: 'Reazione', label: 'Reazione' },
    { value: 'Azione Bonus', label: 'Azione Bonus' },
    { value: 'Azione Gratuita', label: 'Azione Gratuita' },
    { value: 'Durata', label: 'Durata' }
  ], resource?.cast_time ?? 'Azione');
  castTimeSelect.name = 'cast_time';
  castTimeField.appendChild(castTimeSelect);

  const selectedParentId = resource?.parent_resource_id ?? parentResourceId ?? '';
  const availableParents = (getState().cache?.resources || [])
    .filter((entry) => !entry.parent_resource_id
      && (entry.can_have_children || String(entry.id) === String(selectedParentId))
      && entry.resource_type !== 'passive'
      && entry.reset_on !== null
      && entry.reset_on !== 'none'
      && String(entry.id) !== String(resource?.id));
  const parentField = document.createElement('label');
  parentField.className = 'field ability-parent-field';
  parentField.innerHTML = '<span>Abilità padre (opzionale)</span>';
  const parentSelect = buildSelect([
    { value: '', label: 'Nessuna — abilità principale' },
    ...availableParents.map((entry) => ({ value: entry.id, label: entry.name }))
  ], selectedParentId);
  parentSelect.name = 'parent_resource_id';
  parentField.appendChild(parentSelect);

  const canHaveChildrenField = document.createElement('label');
  canHaveChildrenField.className = 'ability-parent-choice';
  canHaveChildrenField.innerHTML = `
    <input type="checkbox" name="can_have_children" value="1" ${resource?.can_have_children && !resource?.parent_resource_id ? 'checked' : ''} aria-label="Può avere sotto-abilità" />
    <span class="ability-parent-choice__card">
      <i aria-hidden="true">◇</i>
      <span class="ability-parent-choice__copy">
        <strong>Abilità con opzioni</strong>
        <small>Abilita questa risorsa come padre di opzioni selezionabili.</small>
      </span>
      <b aria-hidden="true">✓</b>
    </span>
  `;
  const canHaveChildrenInput = canHaveChildrenField.querySelector('input[name="can_have_children"]');

  const identitySectionRows = [
    buildRow([nameField, castTimeField, imageField], 'balanced'),
    buildRow([canHaveChildrenField, parentField], 'balanced')
  ];

  const resourceTypeField = document.createElement('label');
  resourceTypeField.className = 'field';
  resourceTypeField.innerHTML = '<span>Gestione utilizzi</span>';
  const inferredResourceType = resource?.resource_type
    || ((Number(resource?.max_uses) === 0 || resource?.reset_on === null || resource?.reset_on === 'none') ? 'passive' : 'charges');
  const resourceTypeSelect = buildSelect([
    { value: 'charges', label: 'Cariche' },
    { value: 'pool', label: 'Pool consumabile' },
    { value: 'passive', label: 'Passiva' }
  ], inferredResourceType);
  resourceTypeSelect.name = 'resource_type';
  resourceTypeField.appendChild(resourceTypeSelect);

  const maxUsesField = buildInput({ label: 'Valore massimo', name: 'max_uses', type: 'number', value: resource?.max_uses ?? 1 });
  enhanceNumericField(maxUsesField, { decrementLabel: 'Riduci cariche massime', incrementLabel: 'Aumenta cariche massime' });
  const usedField = buildInput({ label: 'Valore consumato', name: 'used', type: 'number', value: resource?.used ?? 0 });
  enhanceNumericField(usedField, { decrementLabel: 'Riduci cariche consumate', incrementLabel: 'Aumenta cariche consumate' });

  const chargeSectionRows = [buildRow([resourceTypeField, maxUsesField, usedField], 'compact')];

  const inputRiposoCorto = buildInput({
    label: 'Recupero riposo breve',
    name: 'recovery_short',
    type: 'number',
    value: resource?.recovery_short ?? 0
  })
  enhanceNumericField(inputRiposoCorto, { decrementLabel: 'Riduci recupero riposo breve', incrementLabel: 'Aumenta recupero riposo breve' });

  const inputRiposoLungo = buildInput({
    label: 'Recupero riposo lungo',
    name: 'recovery_long',
    type: 'number',
    value: resource?.recovery_long ?? 0
  })
  enhanceNumericField(inputRiposoLungo, { decrementLabel: 'Riduci recupero riposo lungo', incrementLabel: 'Aumenta recupero riposo lungo' });

  const resetField = document.createElement('label');
  resetField.className = 'field';
  resetField.innerHTML = '<span>Tipo ricarica</span>';
  const resetSelect = buildSelect([
    { value: 'short_rest', label: 'Riposo breve' },
    { value: 'long_rest', label: 'Riposo lungo' }
  ], resource?.reset_on ?? 'long_rest');
  resetSelect.name = 'reset_on';
  resetField.appendChild(resetSelect);
  const recoveryRow = buildRow([resetField, inputRiposoCorto, inputRiposoLungo], 'compact');
  recoveryRow.classList.add('ability-modal-row--recovery');
  chargeSectionRows.push(recoveryRow);

  const damageDiceNotationField = buildInput({
    label: 'Notazione dado',
    name: 'damage_dice_notation',
    placeholder: 'Es. 2d8+1d4',
    value: resource?.damage_dice_notation ?? ''
  });
  const damageModifierField = buildInput({
    label: 'Modificatore dado',
    name: 'damage_modifier',
    type: 'number',
    value: resource?.damage_modifier ?? 0
  });
  enhanceNumericField(damageModifierField, { decrementLabel: 'Riduci modificatore dado', incrementLabel: 'Aumenta modificatore dado' });
  const resourceSavingThrowField = document.createElement('label');
  resourceSavingThrowField.className = 'field modal-quick-property';
  resourceSavingThrowField.innerHTML = '<span>Tiro salvezza</span>';
  const resourceSavingThrowSelect = buildSelect([
    { value: '', label: 'Nessun tiro salvezza' },
    ...savingThrowList.map((entry) => ({ value: entry.key, label: entry.label }))
  ], resource?.saving_throw_ability ?? '');
  resourceSavingThrowSelect.name = 'saving_throw_ability';
  resourceSavingThrowField.appendChild(resourceSavingThrowSelect);
  const resourceDamageTypeField = document.createElement('label');
  resourceDamageTypeField.className = 'field modal-quick-property';
  resourceDamageTypeField.innerHTML = '<span>Tipo di danno</span>';
  const resourceDamageTypeSelect = buildSelect([
    { value: '', label: 'Nessun tipo di danno' },
    ...damageTypeList.filter((entry) => entry.key !== 'all').map((entry) => ({ value: entry.key, label: entry.label }))
  ], resource?.damage_type ?? '');
  resourceDamageTypeSelect.name = 'damage_type';
  resourceDamageTypeField.appendChild(resourceDamageTypeSelect);

  const resourceCostField = buildInput({
    label: 'Costo risorsa padre',
    name: 'resource_cost',
    type: 'number',
    value: Math.max(1, Number(resource?.resource_cost) || 1)
  });
  const resourceCostInput = resourceCostField.querySelector('input');
  if (resourceCostInput) {
    resourceCostInput.min = '1';
    resourceCostInput.step = '1';
  }
  enhanceNumericField(resourceCostField, { decrementLabel: 'Riduci costo risorsa', incrementLabel: 'Aumenta costo risorsa' });

  const variableResourceCostField = document.createElement('div');
  variableResourceCostField.className = 'field ability-parent-toggle';
  variableResourceCostField.innerHTML = `
    <label class="ui-choice-card ui-choice-card--wide ability-parent-toggle__control">
      <input class="ui-choice-card__input" type="checkbox" name="resource_cost_variable" value="1" ${resource?.resource_cost_variable ? 'checked' : ''} />
      <span class="ui-choice-card__check" aria-hidden="true">✓</span>
      <span class="ui-choice-card__text"><strong>Costo variabile</strong><small>Scegli la quantità da consumare ogni volta che usi la sotto-abilità.</small></span>
    </label>
  `;
  const variableResourceCostInput = variableResourceCostField.querySelector('input[name="resource_cost_variable"]');

  const descriptionField = buildTextarea({
    label: 'Descrizione',
    name: 'description',
    placeholder: 'Inserisci una descrizione, effetti e note di utilizzo...',
    value: resource?.description ?? ''
  });
  descriptionField.querySelector(':scope > span')?.remove();
  const descriptionInput = descriptionField.querySelector('textarea');
  descriptionInput?.setAttribute('aria-label', 'Descrizione');
  const identitySection = buildSection({
    title: 'Dettagli abilità',
    description: 'Nome, categoria d’azione e immagine opzionale mostrata nelle liste.',
    content: identitySectionRows
  });
  const usageSection = buildSection({
    title: 'Utilizzi, pool e recupero',
    description: 'Scegli Cariche per utilizzi singoli, Pool per consumare quantità variabili oppure Passiva per abilità sempre attive.',
    content: chargeSectionRows
  });
  const childUsageSection = buildSection({
    title: 'Consumo risorsa padre',
    description: 'Configura quante cariche o punti del padre vengono consumati usando questa sotto-abilità.',
    content: [buildRow([resourceCostField, variableResourceCostField], 'balanced')]
  });
  const rollsSection = buildSection({
    title: 'Tiri e CD',
    description: 'Configura il dado opzionale dell’abilità e l’eventuale caratteristica del tiro salvezza richiesto.',
    content: [buildRow([damageDiceNotationField, damageModifierField, resourceDamageTypeField, resourceSavingThrowField], 'compact')]
  });
  const descriptionSection = document.createElement('section');
  descriptionSection.className = 'ability-modal-section ui-form-section ability-modal-section--description ability-modal-section--description-plain';
  descriptionSection.appendChild(descriptionField);

  const wizard = document.createElement('div');
  wizard.className = 'item-editor-wizard ability-editor-wizard';
  const wizardNav = document.createElement('nav');
  wizardNav.className = 'item-editor-wizard__nav ability-editor-wizard__nav ui-wizard-nav';
  wizardNav.setAttribute('aria-label', 'Passaggi modifica abilità');
  const wizardBody = document.createElement('div');
  wizardBody.className = 'item-editor-wizard__body';
  const wizardSteps = [
    { label: 'Identità', hint: 'Nome, organizzazione e descrizione', sections: [identitySection, descriptionSection] },
    { label: 'Utilizzi e tiri', hint: 'Cariche, dadi e CD', sections: [usageSection, childUsageSection, rollsSection] }
  ].map((step, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'item-editor-wizard__step-button ui-wizard-step';
    button.dataset.abilityEditorStep = String(index);
    button.innerHTML = `<span class="ui-wizard-step__index">${index + 1}</span><strong class="ui-wizard-step__title">${step.label}</strong><small class="ui-wizard-step__description">${step.hint}</small>`;
    const panel = document.createElement('div');
    panel.className = 'item-editor-wizard__panel ability-editor-wizard__panel';
    panel.dataset.abilityEditorPanel = String(index);
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', `Passaggio ${index + 1}: ${step.label}`);
    step.sections.forEach((section) => panel.appendChild(section));
    wizardNav.appendChild(button);
    wizardBody.appendChild(panel);
    return { ...step, button, panel };
  });
  const wizardActions = document.createElement('div');
  wizardActions.className = 'item-editor-wizard__actions item-editor-wizard__actions--footer character-edit-stepper-actions character-edit-stepper-actions--footer ui-wizard-actions';
  wizardActions.innerHTML = `
    <button type="button" class="cb__ghost ui-wizard-action ui-wizard-action--back" data-ability-editor-back>Indietro</button>
    <span class="ui-wizard-actions__progress" data-ability-editor-progress aria-live="polite"></span>
    <button type="button" class="cb__primary ui-wizard-action ui-wizard-action--next" data-ability-editor-next>Continua</button>
  `;
  wizard.append(wizardNav, wizardBody, wizardActions);
  form.appendChild(wizard);
  const wizardBack = wizardActions.querySelector('[data-ability-editor-back]');
  const wizardNext = wizardActions.querySelector('[data-ability-editor-next]');
  const wizardProgress = wizardActions.querySelector('[data-ability-editor-progress]');
  let activeWizardStep = 0;
  let wizardSubmitButton = null;

  const validateWizardStep = (index) => validateModalWizardStep(wizardSteps, index);
  const showWizardStep = (nextIndex, { validateForward = false } = {}) => {
    const boundedIndex = Math.max(0, Math.min(wizardSteps.length - 1, nextIndex));
    if (validateForward && boundedIndex > activeWizardStep && !validateWizardStep(activeWizardStep)) return;
    activeWizardStep = boundedIndex;
    activateModalWizardStep(wizardSteps, activeWizardStep);
    const finalStep = activeWizardStep === wizardSteps.length - 1;
    wizardBack.disabled = activeWizardStep === 0;
    wizardNext.disabled = finalStep;
    if (wizardSubmitButton) {
      wizardSubmitButton.hidden = false;
      wizardSubmitButton.disabled = !resource && !finalStep;
    }
    wizardProgress.textContent = `Passaggio ${activeWizardStep + 1} di ${wizardSteps.length}`;
    wizardSteps[activeWizardStep].panel.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };
  wizardBack.addEventListener('click', () => showWizardStep(activeWizardStep - 1));
  wizardNext.addEventListener('click', () => showWizardStep(activeWizardStep + 1, { validateForward: true }));
  wizardSteps.forEach((step, index) => step.button.addEventListener('click', () => {
    showWizardStep(index, { validateForward: index > activeWizardStep });
  }));

  const maxUsesInput = form.querySelector('input[name="max_uses"]');
  const usedInput = form.querySelector('input[name="used"]');
  const recoveryShortInput = form.querySelector('input[name="recovery_short"]');
  const recoveryLongInput = form.querySelector('input[name="recovery_long"]');
  const syncResourceTypeState = () => {
    const isChild = Boolean(parentSelect.value);
    const isPassive = resourceTypeSelect.value === 'passive' || isChild;
    const canBeParent = !isChild && resourceTypeSelect.value !== 'passive';
    usageSection.hidden = isChild;
    childUsageSection.hidden = !isChild;
    canHaveChildrenField.hidden = isChild;
    if (resourceCostInput) resourceCostInput.disabled = !isChild || Boolean(variableResourceCostInput?.checked);
    variableResourceCostField.classList.toggle('is-selected', Boolean(variableResourceCostInput?.checked));
    if (canHaveChildrenInput) {
      canHaveChildrenInput.disabled = !canBeParent;
      if (!canBeParent) canHaveChildrenInput.checked = false;
    }
    if (isPassive) {
      if (maxUsesInput) maxUsesInput.value = '0';
      if (usedInput) usedInput.value = '0';
      if (recoveryShortInput) recoveryShortInput.value = '0';
      if (recoveryLongInput) recoveryLongInput.value = '0';
    }
    if (maxUsesInput) maxUsesInput.disabled = isPassive;
    if (usedInput) usedInput.disabled = isPassive;
    if (recoveryShortInput) recoveryShortInput.disabled = isPassive;
    if (recoveryLongInput) recoveryLongInput.disabled = isPassive;
    resetSelect.disabled = isPassive;
  };
  resourceTypeSelect.addEventListener('change', syncResourceTypeState);
  parentSelect.addEventListener('change', syncResourceTypeState);
  variableResourceCostInput?.addEventListener('change', syncResourceTypeState);
  syncResourceTypeState();

  return present({
    title: resource ? `Modifica abilità: ${resource.name || 'Senza nome'}` : (parentSelect.value ? 'Nuova opzione abilità' : 'Nuova abilità'),
    submitLabel: 'Salva',
    content: form,
    cardClass: ['modal-card--form', 'modal-card--ability-editor'],
    onOpen: ({ modal, formEl }) => {
      modal?.classList.add('ability-editor-modal-active');
      wizardSubmitButton = modal?.querySelector('[data-form-submit]') || formEl?.querySelector('button[type="submit"]');
      const modalActions = modal?.querySelector('.modal-footer .modal-actions');
      const centeredActions = document.createElement('div');
      centeredActions.className = 'modal-actions__center item-editor-wizard__footer-center ability-editor-wizard__footer-center';
      if (modalActions) {
        centeredActions.appendChild(wizardActions);
        modalActions.classList.add('modal-actions--with-center');
        modalActions.insertBefore(centeredActions, modalActions.querySelector('.modal-actions__right'));
      }
      const guardIntermediateSubmit = (event) => {
        if (resource || activeWizardStep === wizardSteps.length - 1) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        showWizardStep(activeWizardStep + 1, { validateForward: true });
      };
      formEl?.addEventListener('submit', guardIntermediateSubmit, true);
      showWizardStep(0);
      nameInput?.focus();
      return () => {
        formEl?.removeEventListener('submit', guardIntermediateSubmit, true);
        if (wizardSubmitButton) {
          wizardSubmitButton.hidden = false;
          wizardSubmitButton.disabled = false;
        }
        modal?.classList.remove('ability-editor-modal-active');
        centeredActions.remove();
        modalActions?.classList.remove('modal-actions--with-center');
        wizard.appendChild(wizardActions);
      };
    }
  }).then(async (formData) => {
    if (!formData) return;
    const name = formData.get('name')?.trim();
    if (!name) {
      createToast('Inserisci un nome per la risorsa', 'error');
      return;
    }
    const currentUser = getState().user;
    const toNumberOrNull = (value) => (value === '' || value === null ? null : Number(value));
    const maxUses = Number(formData.get('max_uses')) || 0;
    const used = Math.min(Number(formData.get('used')) || 0, maxUses || 0);
    const parentId = formData.get('parent_resource_id') || null;
    const resourceType = parentId ? 'passive' : (formData.get('resource_type') || 'charges');
    const isPassive = resourceType === 'passive';
    const canHaveChildren = !parentId && !isPassive && formData.get('can_have_children') === '1';
    const payload = {
      user_id: currentUser?.id ?? character.user_id,
      character_id: character.id,
      parent_resource_id: parentId,
      can_have_children: canHaveChildren,
      resource_cost: parentId ? Math.max(1, Number(formData.get('resource_cost')) || 1) : 1,
      resource_cost_variable: Boolean(parentId && formData.get('resource_cost_variable') === '1'),
      name,
      image_url: formData.get('image_url')?.trim() || null,
      description: formData.get('description')?.trim() || null,
      cast_time: formData.get('cast_time') || null,
      damage_dice_notation: formData.get('damage_dice_notation')?.trim() || null,
      damage_modifier: toNumberOrNull(formData.get('damage_modifier')),
      damage_type: formData.get('damage_type')?.toString() || null,
      saving_throw_ability: formData.get('saving_throw_ability')?.toString() || null,
      resource_type: resourceType,
      max_uses: isPassive ? 0 : maxUses,
      used: isPassive ? 0 : used,
      reset_on: isPassive ? null : formData.get('reset_on'),
      recovery_short: toNumberOrNull(formData.get('recovery_short')),
      recovery_long: toNumberOrNull(formData.get('recovery_long'))
    };

    try {
      let savedResource;
      if (resource) {
        savedResource = await updateResource(resource.id, payload);
        createToast('Risorsa aggiornata');
      } else {
        savedResource = await createResource(payload);
        createToast('Risorsa creata');
      }
      await onSave?.(savedResource);
      return savedResource;
    } catch (error) {
      createToast('Errore salvataggio risorsa', 'error');
    }
  });
}
