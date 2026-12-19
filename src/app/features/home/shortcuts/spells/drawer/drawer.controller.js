import { SPELL_CAST_TIME_OPTIONS, SPELL_SCHOOL_OPTIONS, SPELL_CASTER_CLASS_OPTIONS, SPELL_RULES_VERSION_OPTIONS } from './constants.js';
import { getState } from '../../../../../core/state/state.js';
import {
  attachNumberStepper, buildInput, buildSelect, buildTextarea,
  createToast, openFormModal
} from '../../../../../shared/ui/components.js';
import { saveCharacterData } from '../../../displayCharacter/characterPersistence.controller.js';
import { damageTypeList, savingThrowList } from '../../../../../shared/constants/character.js';
import {
  assignSharedSpellToCharacter, updateCharacterSpellAssignment
} from '../../../services/spellbook.repository.js';
import { getCharacterSpellLimits, normalizeSpellPreparationState } from '../preparation.js';
import {
  activateModalWizardStep, buildModalRow as buildRow,
  validateModalWizardStep
} from '../../../../../shared/modal/modalForm.js';
import { normalizeSpellSchool, normalizeSpellSource } from '../spells.model.js';


function normalizeSpellCastTime(castTime) {
  const rawValue = castTime?.toString().trim();
  if (!rawValue) return '';
  const normalized = rawValue.toLowerCase();
  if (normalized.includes('bonus')) return 'Azione Bonus';
  if (normalized.includes('reaz')) return 'Reazione';
  if (normalized.includes('gratuit')) return 'Azione Gratuita';
  if (normalized.includes('durata') || normalized.includes('più') || normalized.includes('piu') || normalized.includes('superiore')) return 'Durata';
  if (normalized.includes('azion')) return 'Azione';
  const matchingOption = SPELL_CAST_TIME_OPTIONS.find((option) => option.toLowerCase() === normalized);
  return matchingOption || '';
}


export function openSpellDrawer(character, onSave, spell = null, options = {}) {
  const { catalogMode = false, present = openFormModal, defaultRulesVersion = '2024' } = options;
  if (!character && !catalogMode) return;
  const enhanceSpellNumericField = (field) => {
    const input = field?.querySelector('input[type="number"]');
    if (!input) return;
    const fieldLabel = field.querySelector('span')?.textContent?.trim();
    attachNumberStepper(input, {
      decrementLabel: fieldLabel ? `Riduci ${fieldLabel}` : 'Diminuisci valore',
      incrementLabel: fieldLabel ? `Aumenta ${fieldLabel}` : 'Aumenta valore'
    });
  };
  const canPrepare = !catalogMode && Boolean(character?.data?.is_spellcaster);
  const form = document.createElement('div');
  form.className = 'drawer-form modal-form-grid ui-form-grid spell-form spell-editor-form';
  const buildSection = (title, description = '') => {
    const section = document.createElement('section');
    section.className = 'spell-form-section ui-form-section';
    section.innerHTML = `
      <div class="spell-form-section__header ui-form-section__header">
        <h4 class="ui-form-section__title">${title}</h4>
        ${description ? `<p class="ui-form-section__description">${description}</p>` : ''}
      </div>
    `;
    return section;
  };
  const spellKindField = document.createElement('label');
  spellKindField.className = 'field';
  spellKindField.innerHTML = '<span>Tipo incantesimo</span>';
  const initialKind = spell?.kind ?? (Number(spell?.level) === 0 ? 'cantrip' : 'spell');
  const spellKindSelect = buildSelect([
    { value: 'cantrip', label: 'Trucchetto' },
    { value: 'spell', label: 'Incantesimo' }
  ], initialKind);
  spellKindSelect.name = 'spell_kind';
  spellKindField.appendChild(spellKindSelect);
  const nameField = buildInput({
    label: 'Nome incantesimo',
    name: 'spell_name',
    placeholder: 'Es. Palla di fuoco',
    value: spell?.name ?? ''
  });
  const nameInput = nameField.querySelector('input');
  if (nameInput) {
    nameInput.required = true;
    nameInput.title = 'Inserisci il nome dell’incantesimo.';
    const clearNameValidation = () => nameInput.setCustomValidity('');
    nameInput.addEventListener('input', clearNameValidation);
    nameInput.addEventListener('invalid', () => {
      if (nameInput.validity.valueMissing) nameInput.setCustomValidity('Inserisci il nome dell’incantesimo.');
    });
  }
  const levelField = buildInput({
    label: 'Livello incantesimo',
    name: 'spell_level',
    type: 'number',
    value: spell?.level ?? 1
  });
  const levelInput = levelField.querySelector('input');
  if (levelInput) {
    levelInput.min = '1';
    levelInput.max = '9';
  }
  const prepStateField = canPrepare ? document.createElement('div') : null;
  if (prepStateField) {
    const selectedPrepState = ['always', 'always_prepared'].includes(spell?.prep_state) ? 'always' : 'prepared';
    prepStateField.className = 'spell-choice-group';
    prepStateField.innerHTML = `
      <span class="spell-choice-group__label">Preparazione</span>
      <div class="spell-choice-card-grid spell-choice-card-grid--preparation">
        ${[
    { value: 'prepared', label: 'Preparato' },
    { value: 'always', label: 'Sempre preparato' }
  ].map((entry) => `
          <label class="spell-choice-card">
            <input type="radio" name="spell_prep_state" value="${entry.value}" ${selectedPrepState === entry.value ? 'checked' : ''} />
            <span><strong>${entry.label}</strong><b aria-hidden="true">✓</b></span>
          </label>
        `).join('')}
      </div>
    `;
  }
  const identitySection = buildSection('Identità', 'Nome, livello e regole base dell\'incantesimo.');
  identitySection.appendChild(buildRow([nameField, spellKindField, levelField], 'compact'));

  const castTimeField = document.createElement('label');
  castTimeField.className = 'field';
  castTimeField.innerHTML = '<span>Tipo di lancio</span>';
  const castTimeSelect = buildSelect(
    [
      { value: '', label: 'Seleziona tipo' },
      ...SPELL_CAST_TIME_OPTIONS.map((value) => ({ value, label: value }))
    ],
    normalizeSpellCastTime(spell?.cast_time)
  );
  castTimeSelect.name = 'spell_cast_time';
  castTimeField.appendChild(castTimeSelect);
  const schoolField = document.createElement('label');
  schoolField.className = 'field';
  schoolField.innerHTML = '<span>Scuola di magia</span>';
  const schoolSelect = buildSelect(
    SPELL_SCHOOL_OPTIONS.map((value) => ({ value, label: value || 'N/D' })),
    normalizeSpellSchool(spell?.school)
  );
  schoolSelect.name = 'spell_school';
  schoolField.appendChild(schoolSelect);
  const rulesVersionField = document.createElement('label');
  rulesVersionField.className = 'field';
  rulesVersionField.innerHTML = '<span>Versione regole</span>';
  const rulesVersionSelect = buildSelect(
    SPELL_RULES_VERSION_OPTIONS.map((value) => ({ value, label: value })),
    spell?.rules_version ?? defaultRulesVersion
  );
  rulesVersionSelect.name = 'spell_rules_version';
  rulesVersionField.appendChild(rulesVersionSelect);
  const sourceField = buildInput({
    label: 'Manuale / fonte',
    name: 'spell_source',
    placeholder: 'Es. Xanathar\'s Guide to Everything',
    value: normalizeSpellSource(spell?.source)
  });
  identitySection.appendChild(buildRow([schoolField, rulesVersionField, sourceField], 'compact'));
  form.appendChild(identitySection);
  const selectedCasterClasses = new Set(
    Array.isArray(spell?.caster_classes)
      ? spell.caster_classes.map((entry) => String(entry).trim().toLowerCase()).filter(Boolean)
      : []
  );
  const casterClassesField = document.createElement('div');
  casterClassesField.className = 'field';
  casterClassesField.innerHTML = `
    <span>Classi incantatrici</span>
    <div class="spell-caster-class-grid">
      ${SPELL_CASTER_CLASS_OPTIONS.map((entry) => `
        <label class="spell-caster-class-option spell-choice-card">
          <input type="checkbox" name="spell_caster_classes" value="${entry}" ${selectedCasterClasses.has(entry) ? 'checked' : ''} />
          <span><strong>${entry}</strong><b aria-hidden="true">✓</b></span>
        </label>
      `).join('')}
    </div>
  `;
  const classesSection = buildSection('Classi', 'Seleziona le classi che possono impararlo o prepararlo.');
  classesSection.appendChild(casterClassesField);
  form.appendChild(classesSection);

  const castingSection = buildSection('Lancio', 'Tempi, gittata, durata e componenti in un colpo d\'occhio.');
  castingSection.appendChild(buildRow([
    castTimeField,
    buildInput({
      label: 'Durata',
      name: 'spell_duration',
      placeholder: 'Es. 1 minuto',
      value: spell?.duration ?? ''
    }),
    buildInput({
      label: 'Range',
      name: 'spell_range',
      placeholder: 'Es. 18 m',
      value: spell?.range ?? ''
    }),
    buildInput({
      label: 'Componenti',
      name: 'spell_components',
      placeholder: 'Es. V, S, M',
      value: spell?.components ?? ''
    }),
    buildInput({
      label: 'Componenti materiali',
      name: 'spell_material',
      placeholder: 'Es. una perla del valore di 100 mo',
      value: spell?.material ?? ''
    })
  ], 'compact'));
  form.appendChild(castingSection);

  const traitsSection = buildSection('Proprietà rapide', 'Seleziona solo le regole applicate dall’incantesimo.');
  const buildSpellTraitCard = (name, label, icon) => {
    const field = document.createElement('label');
    field.className = 'spell-trait-card';
    field.innerHTML = `
      <input type="checkbox" name="${name}" />
      <span><i aria-hidden="true">${icon}</i><strong>${label}</strong><b aria-hidden="true">✓</b></span>
    `;
    const input = field.querySelector('input');
    input.addEventListener('change', () => field.classList.toggle('is-selected', input.checked));
    return field;
  };
  const concentrationField = buildSpellTraitCard('spell_concentration', 'Concentrazione', '◉');
  const attackRollField = buildSpellTraitCard('spell_attack_roll', 'Tiro per colpire', '⚔');
  const savingThrowField = document.createElement('label');
  savingThrowField.className = 'spell-trait-card spell-trait-card--described';
  savingThrowField.innerHTML = `
    <input type="checkbox" name="spell_has_saving_throw" ${spell?.saving_throw_ability ? 'checked' : ''} />
    <span>
      <i aria-hidden="true">◈</i>
      <span class="spell-trait-card__copy"><strong>Tiro salvezza</strong><small>L’incantesimo fa effettuare un tiro salvezza.</small></span>
      <b aria-hidden="true">✓</b>
    </span>
  `;
  const savingThrowToggle = savingThrowField.querySelector('input[name="spell_has_saving_throw"]');
  const savingThrowAbilityField = document.createElement('label');
  savingThrowAbilityField.className = 'field spell-saving-throw-ability';
  savingThrowAbilityField.innerHTML = '<span>Caratteristica</span>';
  const savingThrowAbilitySelect = buildSelect(
    savingThrowList.map((entry) => ({ value: entry.key, label: entry.label })),
    spell?.saving_throw_ability ?? savingThrowList[0]?.key ?? 'str'
  );
  savingThrowAbilitySelect.name = 'spell_saving_throw_ability';
  savingThrowAbilityField.appendChild(savingThrowAbilitySelect);
  const ritualField = buildSpellTraitCard('spell_is_ritual', 'Rituale', '✦');
  traitsSection.appendChild(buildRow([concentrationField, attackRollField, ritualField], 'compact'));
  form.appendChild(traitsSection);
  const launchOptionsRow = buildRow([savingThrowField, savingThrowAbilityField, prepStateField], 'compact');
  launchOptionsRow.classList.add('spell-launch-options-row');
  traitsSection.appendChild(launchOptionsRow);
  const damageDieField = buildInput({
    label: 'Notazione dado',
    name: 'spell_damage_die',
    placeholder: 'Es. 1d10',
    value: spell?.damage_die ?? ''
  });
  const damageModifierField = buildInput({
    label: 'Modificatore',
    name: 'spell_damage_modifier',
    type: 'number',
    value: spell?.damage_modifier ?? ''
  });
  const damageTypeField = document.createElement('label');
  damageTypeField.className = 'field';
  damageTypeField.innerHTML = '<span>Tipo di danno</span>';
  const damageTypeSelect = buildSelect([
    { value: '', label: 'Nessun tipo' },
    ...damageTypeList.filter((type) => type.key !== 'all').map((type) => ({ value: type.key, label: type.label }))
  ], spell?.damage_type ?? '');
  damageTypeSelect.name = 'spell_damage_type';
  damageTypeField.appendChild(damageTypeSelect);
  const upcastDamageDieField = buildInput({
    label: 'Dado extra per slot superiore',
    name: 'spell_upcast_damage_die',
    placeholder: 'Es. 1d8',
    value: spell?.upcast_damage_die ?? ''
  });
  const upcastDamageModifierField = buildInput({
    label: 'Modificatore extra/slot',
    name: 'spell_upcast_damage_modifier',
    type: 'number',
    value: spell?.upcast_damage_modifier ?? ''
  });
  const upcastStartLevelField = buildInput({
    label: 'Slot minimo upcast',
    name: 'spell_upcast_start_level',
    type: 'number',
    value: spell?.upcast_start_level ?? ''
  });
  const upcastStartLevelInput = upcastStartLevelField.querySelector('input');
  if (upcastStartLevelInput) {
    upcastStartLevelInput.min = '1';
    upcastStartLevelInput.max = '9';
  }
  const damageSection = buildSection('Danni e upcast', 'Compila solo i campi utili: puoi lasciare vuoto ciò che non serve.');
  damageSection.appendChild(buildRow([damageDieField, damageModifierField, damageTypeField], 'compact'));
  const upcastDetails = document.createElement('details');
  upcastDetails.className = 'spell-form-advanced';
  upcastDetails.innerHTML = '<summary>Progressione con slot superiori</summary>';
  upcastDetails.appendChild(buildRow([upcastDamageDieField, upcastDamageModifierField, upcastStartLevelField], 'compact'));
  damageSection.appendChild(upcastDetails);
  form.appendChild(damageSection);

  const descriptionSection = buildSection('Descrizione');
  descriptionSection.appendChild(buildTextarea({
    label: 'Descrizione',
    name: 'spell_description',
    placeholder: 'Descrizione dell\'incantesimo...',
    value: spell?.description ?? ''
  }));
  form.appendChild(descriptionSection);

  const concentrationInput = form.querySelector('input[name="spell_concentration"]');
  if (concentrationInput) {
    concentrationInput.checked = Boolean(spell?.concentration);
    concentrationField.classList.toggle('is-selected', concentrationInput.checked);
  }
  const attackRollInput = form.querySelector('input[name="spell_attack_roll"]');
  if (attackRollInput) {
    attackRollInput.checked = Boolean(spell?.attack_roll);
    attackRollField.classList.toggle('is-selected', attackRollInput.checked);
  }
  const ritualInput = form.querySelector('input[name="spell_is_ritual"]');
  if (ritualInput) {
    ritualInput.checked = Boolean(spell?.is_ritual);
    ritualField.classList.toggle('is-selected', ritualInput.checked);
  }
  const syncSavingThrow = () => {
    const enabled = Boolean(savingThrowToggle?.checked);
    savingThrowField.classList.toggle('is-selected', enabled);
    savingThrowAbilityField.hidden = !enabled;
    savingThrowAbilitySelect.disabled = !enabled;
  };
  savingThrowToggle?.addEventListener('change', syncSavingThrow);
  syncSavingThrow();

  const syncSpellKind = () => {
    if (!levelInput) return;
    if (spellKindSelect.value === 'cantrip') {
      levelInput.value = '0';
      levelInput.min = '0';
      levelInput.max = '0';
      levelInput.readOnly = true;
      levelInput.disabled = true;
    } else {
      if (Number(levelInput.value) === 0) {
        levelInput.value = '1';
      }
      levelInput.min = '1';
      levelInput.max = '9';
      levelInput.readOnly = false;
      levelInput.disabled = false;
    }
  };
  spellKindSelect.addEventListener('change', syncSpellKind);
  syncSpellKind();

  form.querySelectorAll('input[type="number"]').forEach((input) => {
    const field = input.closest('.ui-field, .field');
    enhanceSpellNumericField(field);
  });

  const wizard = document.createElement('div');
  wizard.className = 'item-editor-wizard spell-editor-wizard';
  const wizardNav = document.createElement('nav');
  wizardNav.className = 'item-editor-wizard__nav spell-editor-wizard__nav ui-wizard-nav';
  wizardNav.setAttribute('aria-label', 'Passaggi modifica incantesimo');
  const wizardBody = document.createElement('div');
  wizardBody.className = 'item-editor-wizard__body';
  const wizardSteps = [
    { label: 'Identità', hint: 'Nome, livello e classi', sections: [identitySection, classesSection] },
    { label: 'Lancio', hint: 'Tempi e proprietà', sections: [castingSection, traitsSection] },
    { label: 'Effetti', hint: 'Danni e progressione', sections: [damageSection] },
    { label: 'Descrizione', hint: 'Dettagli dell’incantesimo', sections: [descriptionSection] }
  ].map((step, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'item-editor-wizard__step-button ui-wizard-step';
    button.dataset.spellEditorStep = String(index);
    button.innerHTML = `<span class="ui-wizard-step__index">${index + 1}</span><strong class="ui-wizard-step__title">${step.label}</strong><small class="ui-wizard-step__description">${step.hint}</small>`;
    const panel = document.createElement('div');
    panel.className = 'item-editor-wizard__panel spell-editor-wizard__panel';
    panel.dataset.spellEditorPanel = String(index);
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
    <button type="button" class="cb__ghost ui-wizard-action ui-wizard-action--back" data-spell-editor-back>Indietro</button>
    <span class="ui-wizard-actions__progress" data-spell-editor-progress aria-live="polite"></span>
    <button type="button" class="cb__primary ui-wizard-action ui-wizard-action--next" data-spell-editor-next>Continua</button>
  `;
  wizard.append(wizardNav, wizardBody, wizardActions);
  form.replaceChildren(wizard);
  const wizardBack = wizardActions.querySelector('[data-spell-editor-back]');
  const wizardNext = wizardActions.querySelector('[data-spell-editor-next]');
  const wizardProgress = wizardActions.querySelector('[data-spell-editor-progress]');
  let activeWizardStep = 0;
  let wizardSubmitButton = null;

  const validateWizardStep = (index) => validateModalWizardStep(wizardSteps, index);
  const showWizardStep = (nextIndex, { validateForward = false } = {}) => {
    const boundedIndex = Math.max(0, Math.min(wizardSteps.length - 1, nextIndex));
    if (validateForward && boundedIndex > activeWizardStep && !validateWizardStep(activeWizardStep)) return;
    activeWizardStep = boundedIndex;
    activateModalWizardStep(wizardSteps, activeWizardStep);
    wizardBack.disabled = activeWizardStep === 0;
    wizardNext.disabled = activeWizardStep === wizardSteps.length - 1;
    if (wizardSubmitButton) {
      wizardSubmitButton.hidden = false;
      wizardSubmitButton.disabled = !spell && activeWizardStep !== wizardSteps.length - 1;
    }
    wizardProgress.textContent = `Passaggio ${activeWizardStep + 1} di ${wizardSteps.length}`;
    wizardSteps[activeWizardStep].panel.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };
  wizardBack.addEventListener('click', () => showWizardStep(activeWizardStep - 1));
  wizardNext.addEventListener('click', () => showWizardStep(activeWizardStep + 1, { validateForward: true }));
  wizardSteps.forEach((step, index) => step.button.addEventListener('click', () => {
    showWizardStep(index, { validateForward: index > activeWizardStep });
  }));
  return present({
    title: spell ? `Modifica incantesimo: ${spell.name || 'Senza nome'}` : 'Nuovo incantesimo',
    submitLabel: 'Salva',
    content: form,
    cardClass: ['modal-card--form', 'modal-card--spell-editor'],
    onOpen: ({ modal, formEl }) => {
      modal?.classList.add('spell-editor-modal-active');
      wizardSubmitButton = modal?.querySelector('[data-form-submit]') || formEl?.querySelector('button[type="submit"]');
      const modalActions = modal?.querySelector('.modal-footer .modal-actions');
      const centeredActions = document.createElement('div');
      centeredActions.className = 'modal-actions__center spell-editor-wizard__footer-center';
      if (modalActions) {
        centeredActions.appendChild(wizardActions);
        modalActions.classList.add('modal-actions--with-center');
        modalActions.insertBefore(centeredActions, modalActions.querySelector('.modal-actions__right'));
      }
      const guardIntermediateSubmit = (event) => {
        if (spell || activeWizardStep === wizardSteps.length - 1) return;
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
        modal?.classList.remove('spell-editor-modal-active');
        centeredActions.remove();
        modalActions?.classList.remove('modal-actions--with-center');
        wizard.appendChild(wizardActions);
      };
    }
  }).then(async (formData) => {
    if (!formData) return;
    const name = formData.get('spell_name')?.trim();
    if (!name) {
      createToast('Inserisci un nome per l\'incantesimo', 'error');
      return;
    }
    const toNumberOrNull = (value) => (value === '' || value === null ? null : Number(value));
    const selectedKind = formData.get('spell_kind') || null;
    const rawLevel = toNumberOrNull(formData.get('spell_level')) ?? 0;
    const level = selectedKind === 'cantrip'
      ? 0
      : Math.min(9, Math.max(1, rawLevel || 1));
    const damageModifier = toNumberOrNull(formData.get('spell_damage_modifier'));
    const prepState = canPrepare
      ? normalizeSpellPreparationState(formData.get('spell_prep_state'))
      : normalizeSpellPreparationState(spell?.prep_state, 'always');
    const nextSpell = {
      id: spell?.id ?? `spell-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      shared_spell_id: spell?.shared_spell_id || null,
      name,
      level,
      kind: selectedKind || (level === 0 ? 'cantrip' : 'spell'),
      cast_time: formData.get('spell_cast_time') || null,
      duration: formData.get('spell_duration')?.trim() || null,
      range: formData.get('spell_range')?.trim() || null,
      components: formData.get('spell_components')?.trim() || null,
      material: formData.get('spell_material')?.trim() || null,
      concentration: formData.has('spell_concentration'),
      attack_roll: formData.has('spell_attack_roll'),
      saving_throw_ability: formData.get('spell_saving_throw_ability')?.toString() || null,
      attack_range_type: spell?.attack_range_type || null,
      is_ritual: formData.has('spell_is_ritual'),
      image_url: null,
      damage_die: formData.get('spell_damage_die')?.trim() || null,
      damage_modifier: damageModifier,
      damage_type: formData.get('spell_damage_type')?.toString() || null,
      upcast_damage_die: formData.get('spell_upcast_damage_die')?.trim() || null,
      upcast_damage_modifier: toNumberOrNull(formData.get('spell_upcast_damage_modifier')),
      upcast_start_level: toNumberOrNull(formData.get('spell_upcast_start_level')),
      upcast_description: spell?.upcast_description || null,
      description: formData.get('spell_description')?.trim() || null,
      source: normalizeSpellSource(formData.get('spell_source')) || null,
      source_url: spell?.source_url || null,
      source_key: spell?.source_key || null,
      school: formData.get('spell_school')?.trim() || null,
      caster_classes: formData.getAll('spell_caster_classes')
        .map((entry) => String(entry).trim().toLowerCase())
        .filter(Boolean),
      rules_version: (formData.get('spell_rules_version') || defaultRulesVersion).toString().trim(),
      prep_state: prepState
    };
    if (catalogMode) {
      await onSave?.(nextSpell, { isNew: !spell });
      return;
    }
    const limits = getCharacterSpellLimits(character);
    const becomesLeveledSpell = level > 0 && (!spell || Number(spell.level) <= 0);
    if (becomesLeveledSpell && Number.isFinite(limits.knownRemaining) && limits.knownRemaining < 1) {
      createToast(`Hai raggiunto il limite di ${limits.knownLimit} incantesimi conosciuti`, 'error');
      return;
    }
    const becomesPrepared = level > 0 && prepState === 'prepared'
      && (!spell || normalizeSpellPreparationState(spell.prep_state) !== 'prepared');
    if (becomesPrepared && Number.isFinite(limits.preparedRemaining) && limits.preparedRemaining < 1) {
      createToast(`Hai raggiunto il limite di ${limits.preparedLimit} incantesimi preparabili`, 'error');
      return;
    }
    const currentSpells = Array.isArray(character?.data?.spells) ? character.data.spells : [];
    const nextSpells = spell
      ? currentSpells.map((entry) => (entry.id === spell.id ? nextSpell : entry))
      : [...currentSpells, nextSpell];
    const nextData = {
      ...character.data,
      spells: nextSpells
    };
    if (spell?.shared_spell_id && prepState !== spell.prep_state) {
      try {
        const updatedLinks = await updateCharacterSpellAssignment(character.id, spell.shared_spell_id, {
          prep_state: prepState === 'always' ? 'always_prepared' : prepState
        });
        if (!updatedLinks.length) {
          await assignSharedSpellToCharacter({
            user_id: character.user_id || getState().user?.id,
            character_id: character.id,
            shared_spell_id: spell.shared_spell_id,
            prep_state: prepState === 'always' ? 'always_prepared' : prepState
          });
        }
      } catch (error) {
        console.error('Stato preparazione non sincronizzato', error);
        createToast('Non riesco ad aggiornare lo stato dell’incantesimo', 'error');
        return;
      }
    }
    const message = spell ? 'Incantesimo aggiornato' : 'Incantesimo aggiunto';
    await saveCharacterData(character, nextData, message, () => onSave?.(nextSpell, { isNew: !spell }));
  });
}
