import { attachNumberStepper, buildInput, buildSelect, buildTextarea, createToast, openConfirmModal, openFormModal } from '../../../shared/ui/components.js';
import { buildHpActionFields, buildHpShortcutFields } from '../../home/modals/hp/hpModal.view.js';
import { bindMoneyReasonPicker, exchangeFields, moneyBundleFields } from '../../home/shortcuts/inventory/inventoryFields.view.js';
import { buildCharacterEditorView } from '../../characterEditor/characterEditor.view.js';
import { enhanceNumericFields } from '../../characterEditor/characterEditor.wizard.view.js';
import { SAMPLE_CHARACTER, SAMPLE_WALLET, actionButton, demoWith } from '../uiKit.helpers.js';

const opener = (label, open) => () => demoWith((host) => host.append(actionButton(label, open)));

const attachMoney = (attach) => ({ fieldsEl }) => {
  bindMoneyReasonPicker(fieldsEl);
  fieldsEl?.querySelectorAll('.money-bundle__coin input[type="number"]').forEach((input) => attach(input, { min: 0, max: input.max === '' ? null : Number(input.max) }));
};

const openMoney = (direction, attach) => () => openFormModal({
  title: direction === 'pay' ? 'Paga monete' : 'Ricevi monete',
  submitLabel: direction === 'pay' ? 'Paga' : 'Ricevi',
  cardClass: 'modal-card--quick-action',
  content: moneyBundleFields({ direction, wallet: SAMPLE_WALLET, showDate: false }),
  onOpen: attachMoney(attach)
});

const openHpAction = (action) => () => openFormModal({
  title: action === 'heal' ? 'Cura' : 'Danno',
  submitLabel: 'Applica',
  cardClass: ['modal-card--quick-action', 'modal-card--hp-action'],
  content: buildHpActionFields(SAMPLE_CHARACTER, action)
});

const openEditorPreview = () => {
  const characterData = SAMPLE_CHARACTER.data;
  const { form, stepper, stepperActions } = buildCharacterEditorView({ character: SAMPLE_CHARACTER, characterData, characterRulesVersion: '2024', cachedItems: [] });
  const modalCard = document.querySelector('[data-form-modal] .modal-card');
  modalCard?.classList.add('modal-card--wide', 'modal-card--character-editor');
  openFormModal({
    title: 'Modifica personaggio (anteprima)',
    submitLabel: 'Chiudi',
    content: form,
    onOpen: ({ modal, fieldsEl }) => {
      enhanceNumericFields(fieldsEl || form);
      const modalActions = modal.querySelector('.modal-footer .modal-actions');
      if (!modalActions) return null;
      const centered = document.createElement('div');
      centered.className = 'modal-actions__center';
      centered.append(stepperActions);
      modalActions.classList.add('modal-actions--with-center');
      modalActions.insertBefore(centered, modalActions.querySelector('.modal-actions__right'));
      return () => {
        centered.remove();
        modalActions.classList.remove('modal-actions--with-center');
        stepper.append(stepperActions);
      };
    }
  }).then(() => modalCard?.classList.remove('modal-card--wide', 'modal-card--character-editor'));
};

const openSimpleForm = () => {
  const content = document.createElement('div');
  content.className = 'modal-form-grid ui-form-grid';
  const select = document.createElement('label');
  select.className = 'field';
  select.innerHTML = '<span>Categoria</span>';
  select.append(buildSelect([{ value: 'weapon', label: 'Arma' }, { value: 'gear', label: 'Equipaggiamento' }], 'weapon'));
  content.append(
    buildInput({ label: 'Nome', name: 'name', placeholder: 'Es. Spada lunga' }),
    select,
    buildInput({ label: 'Quantità', name: 'qty', type: 'number', value: 1, min: 0 }),
    buildTextarea({ label: 'Descrizione', name: 'desc', placeholder: 'Dettagli…' })
  );
  return openFormModal({ title: 'Form standard', submitLabel: 'Salva', content });
};

export const modalsSection = {
  id: 'modals',
  icon: '❏',
  title: 'Modali',
  summary: 'Apri le modali reali dell\'app (con dati di esempio: nulla viene salvato) per confrontare struttura, header, footer e contenuto.',
  groups: [
    {
      id: 'modal-system',
      title: 'Modali di sistema',
      variants: [
        {
          id: 'modal-confirm', name: 'Conferma', surface: 'page',
          usedIn: ['Elimina personaggio / oggetto / risorsa'], classes: ['modal-card', 'ui-modal--sm', 'ui-button'], source: 'shared/ui/components.js › openConfirmModal',
          render: opener('Apri conferma', () => openConfirmModal({ title: 'Elimina oggetto', message: 'Vuoi davvero eliminare “Spada lunga +1”?', confirmLabel: 'Elimina' }).then((ok) => createToast(ok ? 'Confermato' : 'Annullato', ok ? 'success' : 'info')))
        },
        {
          id: 'modal-form', name: 'Form standard', surface: 'page',
          usedIn: ['Tutti i form semplici'], classes: ['modal-card', 'modal-form-grid', 'ui-form-grid'], source: 'shared/ui/components.js › openFormModal',
          render: opener('Apri form standard', openSimpleForm)
        }
      ]
    },
    {
      id: 'modal-quick',
      title: 'Azioni rapide (quick-action)',
      variants: [
        {
          id: 'modal-pay', name: 'Paga monete', surface: 'page',
          usedIn: ['Shortcut Monete'], classes: ['modal-card--quick-action', 'money-bundle'], source: 'home/shortcuts/inventory/inventory.controller.js',
          render: opener('Apri Paga monete', openMoney('pay', attachNumberStepper))
        },
        {
          id: 'modal-receive-inventory', name: 'Ricevi monete (inventario)', surface: 'page',
          usedIn: ['Inventario › Monete'],
          componentClasses: ['number-stepper', 'number-stepper__button'],
          contextClasses: ['modal-card--quick-action'],
          componentSource: 'styles/shared/ui/numberStepper.css',
          source: 'home/shortcuts/inventory/inventory.controller.js',
          render: opener('Apri Ricevi monete', openMoney('receive', attachNumberStepper))
        },
        {
          id: 'modal-exchange', name: 'Cambio monete', surface: 'page',
          usedIn: ['Inventario › Monete'], classes: ['modal-card--coin-exchange', 'coin-exchange-editor'], source: 'home/shortcuts/inventory/inventoryFields.view.js',
          render: opener('Apri Cambio monete', () => openFormModal({
            title: 'Cambio monete', submitLabel: 'Converti', cardClass: 'modal-card--coin-exchange',
            content: exchangeFields({ available: SAMPLE_WALLET, source: 'gp', target: 'pp' }),
            onOpen: ({ fieldsEl }) => attachNumberStepper(fieldsEl?.querySelector('input[name="amount"]'), { min: 0 })
          }))
        },
        {
          id: 'modal-hp-damage', name: 'Danno', surface: 'page',
          usedIn: ['Scheda › HP'], classes: ['modal-card--hp-action', 'hp-action-editor'], source: 'home/modals/hp/hpModal.view.js',
          render: opener('Apri Danno', openHpAction('damage'))
        },
        {
          id: 'modal-hp-heal', name: 'Cura', surface: 'page',
          usedIn: ['Scheda › HP'], classes: ['modal-card--hp-action', 'hp-action-editor__choice'], source: 'home/modals/hp/hpModal.view.js',
          render: opener('Apri Cura', openHpAction('heal'))
        },
        {
          id: 'modal-hp-shortcut', name: 'HP: valore + dadi vita', surface: 'page',
          usedIn: ['Scheda › HP (altri punti d\'ingresso)'], classes: ['hp-shortcut-fields', 'ui-choice-card'], source: 'home/modals/hp/hpModal.view.js',
          render: opener('Apri dialog HP', () => openFormModal({ title: 'Punti ferita', submitLabel: 'Applica', cardClass: 'modal-card--quick-action', content: buildHpShortcutFields(SAMPLE_CHARACTER, { allowHitDice: true, allowTempHp: true }) }))
        }
      ]
    },
    {
      id: 'modal-editors',
      title: 'Editor a passi (wizard)',
      variants: [
        {
          id: 'modal-editor-character', name: 'Modifica personaggio', surface: 'page',
          usedIn: ['Selezione personaggio', 'Scheda'], classes: ['modal-card--character-editor', 'character-edit-stepper', 'character-edit-form--guided'], source: 'characterEditor/characterEditor.controller.js',
          notes: 'Anteprima: il pulsante finale chiude soltanto, non salva nulla.',
          render: opener('Apri Modifica personaggio', openEditorPreview)
        }
      ]
    }
  ]
};
