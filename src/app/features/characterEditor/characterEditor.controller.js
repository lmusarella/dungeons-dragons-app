import { createCharacter, deleteCharacterCascade, updateCharacter } from '../home/services/character.repository.js';
import { navigate } from '../../core/router/router.js';
import { getState, setActiveCharacter, setState } from '../../core/state/state.js';
import { createToast, openConfirmModal, openFormModal } from '../../shared/ui/components.js';
import { getCharacterRulesVersion } from '../home/shortcuts/spells/preparation.js';
import { buildCharacterEditorView } from './characterEditor.view.js';
import { enhanceNumericFields } from './characterEditor.wizard.view.js';
import { readCharacterEditorPayload } from './characterEditor.model.js';

export async function openCharacterEditor(user, onSave, character = null) {
  if (!user) return;
  const characterData = character?.data || {};
  const characterRulesVersion = getCharacterRulesVersion(character || characterData);
  const items = getState().cache?.items;
  const { form, adjustmentEntriesByScope, stepper, stepperActions } = buildCharacterEditorView({
    character, characterData, characterRulesVersion, cachedItems: Array.isArray(items) ? items : []
  });
  const modal = document.querySelector('[data-form-modal]');
  const modalCard = modal?.querySelector('.modal-card');
  modalCard?.classList.add('modal-card--wide', 'modal-card--character-editor');

  let characterDeleted = false;
  const formData = await openFormModal({
    title: character ? 'Modifica personaggio' : 'Nuovo personaggio',
    submitLabel: character ? 'Salva' : 'Crea',
    content: form,
    onOpen: ({ modal, fieldsEl }) => {
      enhanceNumericFields(fieldsEl || form);
      const headerActions = character ? modal.querySelector('[data-form-header-actions]') : null;
      let deleteButton = null;
      if (headerActions) {
        deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'icon-button character-delete-button';
        deleteButton.title = 'Elimina personaggio';
        deleteButton.setAttribute('aria-label', 'Elimina personaggio');
        deleteButton.innerHTML = '<span aria-hidden="true">🗑</span>';
        deleteButton.addEventListener('click', async () => {
          const confirmed = await openConfirmModal({
            title: 'Elimina personaggio',
            message: `Eliminare definitivamente “${character.name}” con inventario, risorse, monete, incantesimi e diario? L’operazione non può essere annullata.`,
            confirmLabel: 'Elimina'
          });
          if (!confirmed) return;
          deleteButton.disabled = true;
          try {
            await deleteCharacterCascade(character.id);
            const remaining = getState().characters.filter((entry) => entry.id !== character.id);
            setState({ characters: remaining });
            if (String(getState().activeCharacterId) === String(character.id)) setActiveCharacter(remaining[0]?.id ?? null);
            createToast('Personaggio eliminato');
            characterDeleted = true;
            modal.querySelector('[data-form-cancel]')?.click();
          } catch (error) {
            console.error('Eliminazione personaggio non riuscita', error);
            createToast(`Eliminazione non riuscita: ${error?.message || 'errore'}`, 'error');
            deleteButton.disabled = false;
          }
        });
        headerActions.appendChild(deleteButton);
      }
      const footer = modal.querySelector('.modal-footer');
      if (!footer) return null;
      const modalActions = footer.querySelector('.modal-actions');
      if (!modalActions) return null;
      const centeredActions = document.createElement('div');
      centeredActions.className = 'modal-actions__center';
      centeredActions.appendChild(stepperActions);
      modalActions.classList.add('modal-actions--with-center');
      modalActions.insertBefore(centeredActions, modalActions.querySelector('.modal-actions__right'));
      return () => {
        deleteButton?.remove();
        centeredActions.remove();
        modalActions.classList.remove('modal-actions--with-center');
        stepper.appendChild(stepperActions);
      };
    }
  });
  modalCard?.classList.remove('modal-card--wide', 'modal-card--character-editor');
  if (!formData) {
    if (characterDeleted) navigate('characters');
    return;
  }
  const name = formData.get('name')?.trim();
  if (!name) {
    createToast('Inserisci un nome per il personaggio', 'error');
    return;
  }
  const payload = readCharacterEditorPayload(formData, { name, characterData, characterRulesVersion, adjustmentEntriesByScope });

  try {
    if (character) {
      const updated = await updateCharacter(character.id, payload);
      const nextCharacters = getState().characters.map((char) => (char.id === updated.id ? updated : char));
      setState({ characters: nextCharacters });
      createToast('Personaggio aggiornato');
    } else {
      const created = await createCharacter({ ...payload, user_id: user.id });
      const nextCharacters = [...getState().characters, created];
      setState({ characters: nextCharacters });
      setActiveCharacter(created.id);
      createToast('Personaggio creato');
    }
    onSave();
  } catch (error) {
    createToast(character ? 'Errore aggiornamento personaggio' : 'Errore creazione personaggio', 'error');
  }
}
