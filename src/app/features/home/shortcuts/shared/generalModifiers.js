import { modifierConfigurations } from './constants.js';
import { attachNumberSteppers, buildInput, openFormModal } from '../../../../shared/ui/components.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';


export async function openGeneralModifierEditor(character, kind, onRender, { present = openFormModal } = {}) {
  const configuration = modifierConfigurations[kind];
  if (!character || !configuration) return;
  const data = character.data || {};
  const content = document.createElement('div');
  content.className = `general-modifier-editor general-modifier-editor--${kind}`;
  const intro = document.createElement('div');
  intro.className = 'general-modifier-editor__intro';
  intro.innerHTML = `<span aria-hidden="true">✦</span><p>${configuration.description}</p>`;
  const fields = document.createElement('div');
  fields.className = 'general-modifier-editor__fields';
  configuration.fields.forEach((field) => {
    const currentValue = data[field.key] ?? (field.legacyKey ? data[field.legacyKey] : null) ?? 0;
    fields.appendChild(buildInput({ label: field.label, name: field.key, type: 'number', value: currentValue }));
  });
  content.append(intro, fields);

  const formData = await present({
    title: configuration.title,
    submitLabel: 'Salva',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--form', 'modal-card--general-modifier'],
    onOpen: ({ fieldsEl }) => attachNumberSteppers(fieldsEl || content)
  });
  if (!formData) return;

  const nextData = { ...data };
  configuration.fields.forEach((field) => {
    const value = Number(formData.get(field.key));
    nextData[field.key] = Number.isFinite(value) ? value : 0;
  });
  await saveCharacterData(character, nextData, configuration.successMessage, onRender);
}

export async function openSingleRollBonusEditor(character, kind, key, label, onRender, { present = openFormModal } = {}) {
  const storageKey = kind === 'skills' ? 'skill_roll_bonuses' : kind === 'savingThrows' ? 'saving_throw_roll_bonuses' : null;
  if (!character || !storageKey || !key) return;
  const data = character.data || {};
  const currentValue = Number(data[storageKey]?.[key]) || 0;
  const content = document.createElement('div');
  content.className = `general-modifier-editor general-modifier-editor--${kind}`;
  const intro = document.createElement('div');
  intro.className = 'general-modifier-editor__intro';
  intro.innerHTML = `<span aria-hidden="true">✦</span><p>Questo bonus si applica soltanto a <strong>${label}</strong> e si somma al modificatore della caratteristica, alla competenza e al bonus generale.</p>`;
  const fields = document.createElement('div');
  fields.className = 'general-modifier-editor__fields';
  fields.appendChild(buildInput({ label: `Bonus fisso · ${label}`, name: 'single_roll_bonus', type: 'number', value: currentValue }));
  content.append(intro, fields);

  const formData = await present({
    title: `Bonus del tiro · ${label}`,
    submitLabel: 'Salva',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--form', 'modal-card--general-modifier'],
    onOpen: ({ fieldsEl }) => attachNumberSteppers(fieldsEl || content)
  });
  if (!formData) return;
  const value = Number(formData.get('single_roll_bonus'));
  const nextBonuses = { ...(data[storageKey] || {}) };
  if (Number.isFinite(value) && value !== 0) nextBonuses[key] = value;
  else delete nextBonuses[key];
  await saveCharacterData(character, { ...data, [storageKey]: nextBonuses }, `Bonus di ${label} aggiornato`, onRender);
}

export function bindGeneralModifierEditors({
  container,
  character,
  canEditCharacter,
  onRefresh
}) {
  container?.querySelectorAll('[data-edit-general-modifier]').forEach((button) => {
    if (button.dataset.generalModifierBound) return;
    button.dataset.generalModifierBound = 'true';
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!character || !canEditCharacter) return;
      const dialog = button.closest('dialog.sheet-detail');
      const present = dialog?.open
        ? (options) => presentSheetDetail(dialog, options)
        : openFormModal;
      await openGeneralModifierEditor(
        character,
        button.dataset.editGeneralModifier,
        onRefresh,
        { present }
      );
    });
  });
}
