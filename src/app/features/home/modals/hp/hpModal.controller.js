export function attachModalValueStepper(input, { min = null, max = null } = {}) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'number') return;
  if (input.closest('.modal-value-stepper')) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'number-stepper modal-value-stepper';
  const decrement = document.createElement('button');
  decrement.type = 'button';
  decrement.className = 'number-stepper__button modal-value-stepper__button';
  decrement.textContent = '−';
  decrement.setAttribute('aria-label', 'Diminuisci valore');
  const increment = document.createElement('button');
  increment.type = 'button';
  increment.className = 'number-stepper__button modal-value-stepper__button';
  increment.textContent = '+';
  increment.setAttribute('aria-label', 'Aumenta valore');
  const parent = input.parentNode;
  if (!parent) return;
  parent.insertBefore(wrapper, input);
  wrapper.append(decrement, input, increment);
  const step = direction => {
    const current = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : 0;
    const configuredStep = Number(input.step);
    const amount = Number.isFinite(configuredStep) && configuredStep > 0 ? configuredStep : 1;
    let next = current + amount * direction;
    const minValue = min ?? (input.min !== '' ? Number(input.min) : null);
    const maxValue = max ?? (input.max !== '' ? Number(input.max) : null);
    if (Number.isFinite(minValue)) next = Math.max(minValue, next);
    if (Number.isFinite(maxValue)) next = Math.min(maxValue, next);
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  decrement.addEventListener('click', () => step(-1));
  increment.addEventListener('click', () => step(1));
}
