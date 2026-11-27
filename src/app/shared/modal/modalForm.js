export function buildModalRow(elements, variant = 'balanced') {
  const row = document.createElement('div');
  row.className = `modal-form-row ui-form-row modal-form-row--${variant} ui-form-row--${variant}`;
  elements.filter(Boolean).forEach((element) => row.appendChild(element));
  return row;
}

export function validateModalWizardStep(steps, index) {
  const invalid = steps[index]?.panel.querySelector('input:invalid, select:invalid, textarea:invalid');
  if (!invalid) return true;
  invalid.reportValidity?.();
  invalid.focus?.();
  return false;
}

export function activateModalWizardStep(steps, activeIndex) {
  steps.forEach((step, index) => {
    const active = index === activeIndex;
    step.panel.hidden = !active;
    step.button.classList.toggle('is-active', active);
    step.button.classList.toggle('is-complete', index < activeIndex);
    step.button.setAttribute('aria-current', active ? 'step' : 'false');
  });
}

export function hasUsableDetailImage(imageUrl) {
  const value = String(imageUrl || '').trim();
  if (!value) return false;
  const normalized = value.toLowerCase();
  return !normalized.endsWith('/icons/icon.svg') && !normalized.endsWith('icons/icon.svg');
}
