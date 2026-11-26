export function attachDrawerNumberStepper(input, {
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

