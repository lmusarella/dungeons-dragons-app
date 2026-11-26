import { CHARACTER_EDITOR_FIELD_HINTS } from './characterEditor.constants.js';

function attachDrawerNumberStepper(input, {
  decrementLabel = 'Diminuisci valore',
  incrementLabel = 'Aumenta valore'
} = {}) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'number') return;
  if (input.closest('.drawer-number-stepper')) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'number-stepper drawer-number-stepper';
  const dec = document.createElement('button');
  dec.type = 'button';
  dec.className = 'number-stepper__button';
  dec.textContent = '−';
  dec.setAttribute('aria-label', decrementLabel);
  const inc = document.createElement('button');
  inc.type = 'button';
  inc.className = 'number-stepper__button';
  inc.textContent = '+';
  inc.setAttribute('aria-label', incrementLabel);
  const parent = input.parentNode;
  if (!parent) return;
  parent.insertBefore(wrapper, input);
  wrapper.append(dec, input, inc);
  const step = (direction) => {
    const current = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : Number(input.value || 0);
    const stepValue = Number(input.step);
    const delta = Number.isFinite(stepValue) && stepValue > 0 ? stepValue : 1;
    let next = current + (delta * direction);
    const min = input.min !== '' ? Number(input.min) : null;
    const max = input.max !== '' ? Number(input.max) : null;
    if (Number.isFinite(min)) next = Math.max(min, next);
    if (Number.isFinite(max)) next = Math.min(max, next);
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  let pointerHandled = false;
  const onPointerStep = (event, direction) => {
    if (typeof event.button === 'number' && event.button !== 0) return;
    event.preventDefault();
    pointerHandled = true;
    input.focus({ preventScroll: true });
    step(direction);
  };
  const onClickStep = (direction) => {
    if (pointerHandled) {
      pointerHandled = false;
      return;
    }
    step(direction);
  };

  dec.addEventListener('pointerdown', (event) => onPointerStep(event, -1));
  inc.addEventListener('pointerdown', (event) => onPointerStep(event, 1));
  dec.addEventListener('click', () => onClickStep(-1));
  inc.addEventListener('click', () => onClickStep(1));
}

export function enhanceNumericFields(root) {
  root?.querySelectorAll('input[type="number"]').forEach((input) => {
    const fieldLabel = input.closest('.field')?.querySelector('span')?.textContent?.trim();
    attachDrawerNumberStepper(input, {
      decrementLabel: fieldLabel ? `Riduci ${fieldLabel}` : 'Diminuisci valore',
      incrementLabel: fieldLabel ? `Aumenta ${fieldLabel}` : 'Aumenta valore'
    });
  });
}

export function buildCharacterEditorWizard(form, steps) {
  const stepper = document.createElement('div');
  stepper.className = 'character-edit-stepper';
  const stepperNav = document.createElement('ol');
  stepperNav.className = 'character-edit-stepper-nav';
  const stepperContent = document.createElement('div');
  stepperContent.className = 'character-edit-stepper-content';
  const stepperActions = document.createElement('div');
  stepperActions.className = 'character-edit-stepper-actions';
  stepperActions.classList.add('character-edit-stepper-actions--footer');
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'secondary';
  backButton.textContent = 'Indietro';
  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'primary';
  nextButton.textContent = 'Avanti';
  stepperActions.append(backButton, nextButton);

  const stepButtons = [];
  const stepPanels = [];
  steps.forEach((step, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'character-edit-stepper-button';
    button.innerHTML = `
      <span class="step-index">${index + 1}</span>
      <span class="character-edit-stepper-label">
        <span class="character-edit-stepper-title">${step.icon ? `${step.icon} ` : ''}${step.title}</span>
        <span class="character-edit-stepper-description">${step.description ?? ''}</span>
      </span>
    `;
    item.appendChild(button);
    stepperNav.appendChild(item);
    stepButtons.push(button);

    const panel = document.createElement('div');
    panel.className = 'character-edit-step';
    panel.dataset.step = String(index);
    panel.appendChild(step.content);
    stepperContent.appendChild(panel);
    stepPanels.push(panel);
  });

  const getStepFields = (panel) => Array.from(panel.querySelectorAll('input, select, textarea'));
  const isStepComplete = (panel) => {
    const fields = getStepFields(panel);
    if (!fields.length) return true;
    return fields
      .filter((field) => field.required)
      .every((field) => field.checkValidity());
  };

  let activeStepIndex = 0;
  const updateStepperState = () => {
    const completion = stepPanels.map((panel) => isStepComplete(panel));
    const firstIncomplete = completion.findIndex((done) => !done);
    const maxAllowed = firstIncomplete === -1 ? stepPanels.length - 1 : firstIncomplete;
    stepPanels.forEach((panel, index) => {
      panel.classList.toggle('is-active', index === activeStepIndex);
    });
    stepButtons.forEach((button, index) => {
      button.classList.toggle('is-active', index === activeStepIndex);
      button.classList.toggle('is-complete', completion[index]);
      button.disabled = index > maxAllowed;
    });
    backButton.disabled = activeStepIndex === 0;
    nextButton.disabled = !completion[activeStepIndex] || activeStepIndex >= stepPanels.length - 1;
  };

  const setActiveStep = (index) => {
    activeStepIndex = Math.min(Math.max(index, 0), stepPanels.length - 1);
    updateStepperState();
    stepPanels[activeStepIndex]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  stepButtons.forEach((button, index) => {
    button.addEventListener('click', () => setActiveStep(index));
  });
  backButton.addEventListener('click', () => setActiveStep(activeStepIndex - 1));
  nextButton.addEventListener('click', () => setActiveStep(activeStepIndex + 1));
  form.addEventListener('input', updateStepperState);
  form.addEventListener('change', updateStepperState);
  stepper.append(stepperNav, stepperContent);
  form.appendChild(stepper);
  updateStepperState();

  form.querySelectorAll('input, select, textarea').forEach((field) => {
    const name = field.getAttribute('name');
    const hint = name ? CHARACTER_EDITOR_FIELD_HINTS[name] : null;
    if (!hint) return;
    const label = field.closest('.field')?.querySelector('span');
    if (!label || label.querySelector('.field-help')) return;
    const help = document.createElement('button');
    help.type = 'button';
    help.className = 'field-help';
    help.textContent = '?';
    help.setAttribute('aria-label', hint);
    help.setAttribute('aria-expanded', 'false');
    help.setAttribute('data-tooltip', hint);
    label.appendChild(document.createTextNode(' '));
    label.appendChild(help);
  });

  const hideHelpTooltips = (except = null) => {
    form.querySelectorAll('.field-help.is-open').forEach((button) => {
      if (except && button === except) return;
      button.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
    });
  };

  form.querySelectorAll('.field-help').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const willOpen = !button.classList.contains('is-open');
      hideHelpTooltips(button);
      button.classList.toggle('is-open', willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
    });
    button.addEventListener('blur', () => {
      button.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
    });
  });

  const darkvisionInput = form.querySelector('input[name="darkvision_enabled"]');
  const darkvisionRangeInput = form.querySelector('input[name="darkvision_range_m"]');
  const syncDarkvisionRange = () => {
    const enabled = Boolean(darkvisionInput?.checked);
    if (darkvisionRangeInput) {
      darkvisionRangeInput.disabled = !enabled;
      darkvisionRangeInput.required = enabled;
      if (enabled && !darkvisionRangeInput.value) darkvisionRangeInput.value = '18';
    }
  };
  darkvisionInput?.addEventListener('change', syncDarkvisionRange);
  syncDarkvisionRange();

  form.addEventListener('click', (event) => {
    if (!event.target.closest('.field-help')) {
      hideHelpTooltips();
    }
  });
  return { stepper, stepperActions };
}
