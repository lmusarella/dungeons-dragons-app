import { attachNumberStepper, buildInput } from '../../../shared/ui/components.js';
import { buildHpShortcutFields } from '../../home/modals/hp/hpModal.view.js';
import { bindMoneyReasonPicker, exchangeFields, moneyBundleFields } from '../../home/shortcuts/inventory/inventoryFields.view.js';
import { enhanceNumericFields } from '../../characterEditor/characterEditor.wizard.view.js';
import { SAMPLE_CHARACTER, SAMPLE_WALLET, demoWith } from '../uiKit.helpers.js';

const STEPPER_COMPONENT = ['number-stepper', 'number-stepper__button'];
const STEPPER_STYLE = 'styles/shared/ui/numberStepper.css';
const stepperMeta = (contextClasses = []) => ({
  componentClasses: STEPPER_COMPONENT,
  contextClasses,
  componentSource: STEPPER_STYLE
});

const numberField = (label, value = 3, extra = {}) => buildInput({ label, name: 'valore', type: 'number', value, min: 0, max: 99, step: 1, ...extra });

const bareStepper = (attach, label = 'Quantità') => demoWith((host) => {
  const field = numberField(label);
  host.append(field);
  attach(field.querySelector('input'));
}, 'uikit-demo--narrow');

const abilityGrid = (decorate) => demoWith((host) => {
  host.innerHTML = '<div class="modal-card--character-editor uikit-ctx-editor"><div class="character-edit-form character-edit-form--guided"><div class="character-edit-section character-edit-section--abilities compact-character-section"><h4>Caratteristiche</h4><div class="compact-ability-grid"></div></div></div></div>';
  const grid = host.querySelector('.compact-ability-grid');
  [['Forza', 10], ['Destrezza', 14], ['Costituzione', 13], ['Intelligenza', 12], ['Saggezza', 18], ['Carisma', 10]].forEach(([label, value]) => grid.append(numberField(label, value, { min: 1, max: 30 })));
  decorate(grid, host);
});

const moneyDemo = (direction, attach) => demoWith((host) => {
  host.innerHTML = moneyBundleFields({ direction, wallet: SAMPLE_WALLET, showDate: false });
  bindMoneyReasonPicker(host);
  host.querySelectorAll('.money-bundle__coin input[type="number"]').forEach((input) => attach(input, { min: 0, max: input.max === '' ? null : Number(input.max) }));
});

const itemEditorDemo = () => demoWith((host) => {
  host.innerHTML = '<div class="drawer-form modal-form-grid ui-form-grid item-editor-form"><div class="modal-form-row ui-form-row ui-form-row--compact modal-form-row--compact"></div></div>';
  const row = host.querySelector('.modal-form-row');
  [['Quantità', 2], ['Peso', 1.5], ['Bonus magico', 1]].forEach(([label, value]) => {
    const field = numberField(label, value, { step: label === 'Peso' ? 0.5 : 1 });
    row.append(field);
    attachNumberStepper(field.querySelector('input'), { decrementLabel: `Riduci ${label}`, incrementLabel: `Aumenta ${label}` });
  });
});

export const steppersSection = {
  id: 'steppers',
  icon: '±',
  title: 'Stepper numerici',
  summary: 'Un solo controllo numerico condiviso, basato sullo stile money-bundle e configurabile tramite variabili CSS. I contesti reali restano visibili per verificare la coerenza.',
  groups: [
    {
      id: 'stepper-implementations',
      title: 'Implementazioni dello stepper',
      description: 'Lo standard unico usato in tutta l’applicazione.',
      variants: [
        {
          id: 'standard', name: 'Stepper numerico standard', surface: 'modal',
          usedIn: ['Tutti i campi numerici con controlli − e +'],
          ...stepperMeta(),
          source: 'shared/ui/components.js › attachNumberStepper',
          render: () => bareStepper((input) => attachNumberStepper(input, { decrementLabel: 'Riduci quantità', incrementLabel: 'Aumenta quantità' }))
        }
      ]
    },
    {
      id: 'stepper-contexts',
      title: 'Stepper nel contesto reale',
      description: 'Come appaiono davvero dentro le schermate in cui vengono usati.',
      variants: [
        {
          id: 'ctx-money-pay', name: 'Paga monete', surface: 'modal',
          usedIn: ['Footer scheda › Paga'], ...stepperMeta(['money-bundle', 'money-bundle__coin']),
          source: 'home/footerShortcuts/wallet/wallet.controller.js',
          render: () => moneyDemo('pay', attachNumberStepper)
        },
        {
          id: 'ctx-money-receive-inventory', name: 'Ricevi monete (da inventario)', surface: 'modal',
          usedIn: ['Inventario › Monete › Ricevi'], ...stepperMeta(['money-bundle', 'money-bundle__coin']),
          source: 'home/shortcuts/inventory/inventory.controller.js',
          render: () => moneyDemo('receive', attachNumberStepper)
        },
        {
          id: 'ctx-exchange', name: 'Cambio monete', surface: 'modal',
          usedIn: ['Inventario › Monete › Converti'], ...stepperMeta(['coin-exchange-editor']),
          source: 'home/shortcuts/inventory/inventoryFields.view.js › exchangeFields',
          render: () => demoWith((host) => {
            host.innerHTML = exchangeFields({ available: SAMPLE_WALLET, source: 'gp', target: 'pp' });
            attachNumberStepper(host.querySelector('input[name="amount"]'), { min: 0 });
          })
        },
        {
          id: 'ctx-hp-shortcut', name: 'Dialog HP (valore + dadi vita)', surface: 'modal',
          usedIn: ['Scheda › HP › Danno / Cura / Dadi vita'], ...stepperMeta(['hp-shortcut-fields']),
          source: 'home/modals/hp/hpModal.view.js › buildHpShortcutFields',
          notes: 'Valore e numero di dadi vita usano lo stesso componente condiviso.',
          render: () => buildHpShortcutFields(SAMPLE_CHARACTER, { allowHitDice: true, allowTempHp: true })
        },
        {
          id: 'ctx-item-editor', name: 'Modifica oggetto', surface: 'modal',
          usedIn: ['Inventario › Modifica oggetto'], ...stepperMeta(['item-editor-form']),
          source: 'home/shortcuts/inventory/modals.js',
          render: itemEditorDemo
        },
        {
          id: 'ctx-editor-current', name: 'Modifica personaggio — attuale', surface: 'modal',
          usedIn: ['Modifica personaggio › Caratteristiche'], ...stepperMeta(['character-edit-form--guided', 'compact-ability-grid']),
          source: 'characterEditor/characterEditor.view.js',
          render: () => abilityGrid((grid) => enhanceNumericFields(grid))
        }
      ]
    }
  ]
};
