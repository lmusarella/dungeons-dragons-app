const hasValue = (value) => value !== undefined && value !== null;
const FORM_CONTROL_SELECTOR = [
  'input:not([type])',
  'input[type="text"]',
  'input[type="email"]',
  'input[type="password"]',
  'input[type="url"]',
  'input[type="tel"]',
  'input[type="search"]',
  'select',
  'textarea'
].join(',');

export function normalizeTextFields(root) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll(FORM_CONTROL_SELECTOR).forEach((control) => {
    control.classList.add('ui-control');
    if (control.matches('input[type="search"]')) control.classList.add('ui-control--search');
    if (control.tagName === 'SELECT') control.classList.add('ui-select');
    if (control.tagName === 'TEXTAREA') control.classList.add('ui-textarea');
    const wrapper = control.closest('label');
    if (!wrapper) return;
    wrapper.classList.remove('field');
    wrapper.classList.add('ui-field');
    if (control.matches('input[type="search"]')) wrapper.classList.add('ui-search-field');
    const label = [...wrapper.children].find((child) => child.matches?.('span') && !child.contains(control));
    label?.classList.add('ui-field__label');
  });
}

function applyControlOptions(control, options = {}) {
  const {
    name = '', value = '', placeholder = '', required = false, disabled = false,
    readOnly = false, autocomplete, inputMode, min, max, step, rows,
    ariaLabel, describedBy, className = ''
  } = options;
  control.name = name;
  control.value = String(value ?? '');
  control.placeholder = placeholder;
  control.required = Boolean(required);
  control.disabled = Boolean(disabled);
  control.readOnly = Boolean(readOnly);
  if (autocomplete) control.autocomplete = autocomplete;
  if (inputMode) control.inputMode = inputMode;
  if (hasValue(min)) control.min = String(min);
  if (hasValue(max)) control.max = String(max);
  if (hasValue(step)) control.step = String(step);
  if (hasValue(rows)) control.rows = Number(rows);
  if (ariaLabel) control.setAttribute('aria-label', ariaLabel);
  if (describedBy) control.setAttribute('aria-describedby', describedBy);
  control.className = ['ui-control', className].filter(Boolean).join(' ');
  return control;
}

function createFieldShell({ label = '', helpText = '', fieldClass = '' } = {}) {
  const wrapper = document.createElement('label');
  wrapper.className = ['ui-field', fieldClass].filter(Boolean).join(' ');
  const labelElement = document.createElement('span');
  labelElement.className = 'ui-field__label';
  labelElement.textContent = label;
  wrapper.appendChild(labelElement);
  let helpElement = null;
  if (helpText) {
    helpElement = document.createElement('small');
    helpElement.className = 'ui-field__help';
    helpElement.textContent = helpText;
  }
  return { wrapper, helpElement };
}

export function createInputField(options = {}) {
  const { wrapper, helpElement } = createFieldShell(options);
  const control = applyControlOptions(document.createElement('input'), options);
  control.type = options.type || 'text';
  if (control.type === 'search') control.classList.add('ui-control--search');
  wrapper.appendChild(control);
  if (helpElement) wrapper.appendChild(helpElement);
  return wrapper;
}

export function createTextareaField(options = {}) {
  const { wrapper, helpElement } = createFieldShell(options);
  const control = applyControlOptions(document.createElement('textarea'), options);
  control.classList.add('ui-textarea');
  wrapper.appendChild(control);
  if (helpElement) wrapper.appendChild(helpElement);
  return wrapper;
}

export function createSelectControl(options = [], value = '', attributes = {}) {
  const select = applyControlOptions(document.createElement('select'), { ...attributes, value });
  select.classList.add('ui-select');
  options.forEach((entry) => {
    const normalized = Array.isArray(entry) ? { value: entry[0], label: entry[1] } : entry;
    const option = document.createElement('option');
    option.value = String(normalized?.value ?? '');
    option.textContent = String(normalized?.label ?? normalized?.value ?? '');
    option.selected = String(normalized?.value ?? '') === String(value ?? '');
    option.disabled = Boolean(normalized?.disabled);
    select.appendChild(option);
  });
  return select;
}

export function createSelectField({ options = [], value = '', ...attributes } = {}) {
  const { wrapper, helpElement } = createFieldShell(attributes);
  const control = createSelectControl(options, value, attributes);
  wrapper.appendChild(control);
  if (helpElement) wrapper.appendChild(helpElement);
  return wrapper;
}

// API legacy: rimane stabile durante la migrazione controllata.
export const buildInput = createInputField;
export const buildTextarea = createTextareaField;
export const buildSelect = createSelectControl;
