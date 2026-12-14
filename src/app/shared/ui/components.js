import { normalizeTextFields } from './fields/index.js';

let globalLoadingDepth = 0;
let pageLoadingDepth = 0;

// Compatibilita': le feature esistenti possono continuare a importare i field
// factory da components.js mentre la migrazione passa gradualmente a ui/fields.
export {
  buildInput,
  buildSelect,
  buildTextarea,
  createInputField,
  createSelectControl,
  createSelectField,
  createTextareaField,
  normalizeTextFields
} from './fields/index.js';

function getTopOpenDialog() {
  return [...document.querySelectorAll('dialog[open]')].at(-1) || null;
}
function syncDialogLoadingOverlay() {
  document.querySelectorAll('[data-dialog-loader]').forEach((entry) => entry.remove());
  if (globalLoadingDepth === 0) return;
  const dialog = getTopOpenDialog();
  if (!dialog) return;
  const overlay = document.createElement('div');
  overlay.className = 'app-loading-overlay dialog-loading-overlay is-visible';
  overlay.dataset.dialogLoader = '';
  overlay.innerHTML = '<div class="app-loading-spinner" aria-hidden="true"></div><p class="app-loading-text">Caricamento in corso...</p>';
  dialog.appendChild(overlay);
}
// By default the loader is a translucent overlay above the current screen. `page` loaders
// (route changes, entering a room) replace the screen with the full-page artwork instead.
function lockChrome(locked) {
  document.querySelectorAll('[data-app-header], [data-app-footer]').forEach((element) => element.toggleAttribute('inert', locked));
}

export function setGlobalLoading(isLoading, { page = false } = {}) {
  const loader = document.querySelector('[data-app-loader]');
  if (!loader) return;

  if (isLoading) {
    globalLoadingDepth += 1;
    if (page) pageLoadingDepth += 1;
    loader.hidden = false;
    loader.classList.add('is-visible');
    loader.classList.toggle('is-page', pageLoadingDepth > 0);
    lockChrome(true);
    syncDialogLoadingOverlay();
    return;
  }

  globalLoadingDepth = Math.max(0, globalLoadingDepth - 1);
  if (page) pageLoadingDepth = Math.max(0, pageLoadingDepth - 1);
  loader.classList.toggle('is-page', pageLoadingDepth > 0);
  if (globalLoadingDepth === 0) {
    loader.classList.remove('is-visible', 'is-page');
    loader.hidden = true;
    lockChrome(false);
  }
  syncDialogLoadingOverlay();
}

export function createToast(message, type = 'info') {
  const allowedTypes = new Set(['info', 'success', 'warning', 'error']);
  const toastIcons = {
    info: '✦',
    success: '✓',
    warning: '⚠',
    error: '!'
  };
  const toastTitles = {
    info: 'Nota',
    success: 'Fatto',
    warning: 'Avviso',
    error: 'Attenzione'
  };
  const resolvedType = allowedTypes.has(type) ? type : 'info';
  const toast = document.createElement('div');
  toast.className = `toast toast-${resolvedType}`;
  toast.setAttribute('role', resolvedType === 'error' ? 'alert' : 'status');
  toast.setAttribute('aria-live', resolvedType === 'error' ? 'assertive' : 'polite');
  toast.setAttribute('aria-atomic', 'true');
  toast.setAttribute('aria-label', `${toastTitles[resolvedType]}: ${message}`);
  toast.title = 'Chiudi notifica';

  const icon = document.createElement('span');
  icon.className = 'toast__icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = toastIcons[resolvedType];

  const content = document.createElement('span');
  content.className = 'toast__content';

  const title = document.createElement('span');
  title.className = 'toast__title';
  title.textContent = toastTitles[resolvedType];

  const text = document.createElement('span');
  text.className = 'toast__message';
  text.textContent = message;

  content.append(title, text);
  toast.append(icon, content);

  const openDialog = getTopOpenDialog();
  let container = openDialog?.querySelector('[data-dialog-toast-container]') || null;
  if (openDialog && !container) {
    container = document.createElement('div');
    container.className = 'toast-container toast-container--dialog';
    container.dataset.dialogToastContainer = '';
    openDialog.appendChild(container);
  }
  container ||= document.querySelector('[data-toast-container]');
  if (container) {
    let dismissTimer = null;
    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      if (dismissTimer) clearTimeout(dismissTimer);
      toast.classList.remove('visible');
      toast.classList.add('toast-leaving');
      toast.addEventListener('transitionend', () => toast.remove(), { once: true });
      setTimeout(() => toast.remove(), 420);
    };

    toast.addEventListener('click', dismiss);
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('visible'), 20);
    dismissTimer = setTimeout(dismiss, 3600);
  }
}

export function openDrawer(content) {
  const drawer = document.querySelector('[data-drawer]');
  const body = document.querySelector('[data-drawer-body]');
  if (!drawer || !body) return;
  body.innerHTML = '';
  body.appendChild(content);
  const isMainMenu = content.classList.contains('menu-list');
  drawer.classList.toggle('drawer--menu-background', isMainMenu);
  drawer.classList.add('open');
}

export function closeDrawer() {
  const drawer = document.querySelector('[data-drawer]');
  if (drawer) {
    drawer.classList.remove('open');
    drawer.classList.remove('drawer--menu-background');
  }
}

export function attachNumberStepper(input, {
  decrementLabel = 'Diminuisci valore',
  incrementLabel = 'Aumenta valore',
  min = null,
  max = null
} = {}) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'number') return null;
  const existing = input.closest('.number-stepper');
  if (existing) return existing;

  if (min !== null && Number.isFinite(Number(min))) input.min = String(min);
  if (max !== null && Number.isFinite(Number(max))) input.max = String(max);

  const wrapper = document.createElement('div');
  wrapper.className = 'number-stepper';

  const decrementButton = document.createElement('button');
  decrementButton.type = 'button';
  decrementButton.className = 'number-stepper__button';
  decrementButton.setAttribute('aria-label', decrementLabel);
  decrementButton.textContent = '−';

  const incrementButton = document.createElement('button');
  incrementButton.type = 'button';
  incrementButton.className = 'number-stepper__button';
  incrementButton.setAttribute('aria-label', incrementLabel);
  incrementButton.textContent = '+';

  const parent = input.parentNode;
  if (!parent) return null;
  parent.insertBefore(wrapper, input);
  wrapper.append(decrementButton, input, incrementButton);

  const updateButtonState = () => {
    const disabled = input.disabled || input.readOnly;
    decrementButton.disabled = disabled;
    incrementButton.disabled = disabled;
  };

  const stepValue = (direction) => {
    if (input.disabled || input.readOnly) return;
    if (!Number.isFinite(input.valueAsNumber) && input.value === '') {
      input.value = input.min || '0';
    }
    const fallbackStepValue = () => {
      const fallbackStep = 1;
      const currentValue = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : Number(input.value || 0);
      const parseOptionalBound = (value) => {
        if (value === '') return null;
        const parsedValue = Number(value);
        return Number.isFinite(parsedValue) ? parsedValue : null;
      };
      const minValue = parseOptionalBound(input.min);
      const maxValue = parseOptionalBound(input.max);
      let nextValue = currentValue + (fallbackStep * direction);
      if (minValue !== null) nextValue = Math.max(minValue, nextValue);
      if (maxValue !== null) nextValue = Math.min(maxValue, nextValue);
      input.value = String(nextValue);
    };
    const numericStep = Number(input.step);
    const hasValidStep = input.step !== 'any' && Number.isFinite(numericStep) && numericStep > 0;
    if (hasValidStep) {
      try {
        if (direction < 0) input.stepDown();
        if (direction > 0) input.stepUp();
      } catch (error) {
        fallbackStepValue();
      }
    } else {
      fallbackStepValue();
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const onStepButtonKeydown = (event, direction) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    stepValue(direction);
  };

  // Do not force focus back to the number input when the step buttons are
  // tapped. On tablets that opens the virtual keyboard and can swallow the
  // following tap on the same stepper. Let the clicked button keep focus
  // instead; keyboard users can still activate it with Enter/Space below.
  decrementButton.addEventListener('click', () => stepValue(-1));
  incrementButton.addEventListener('click', () => stepValue(1));
  decrementButton.addEventListener('keydown', (event) => onStepButtonKeydown(event, -1));
  incrementButton.addEventListener('keydown', (event) => onStepButtonKeydown(event, 1));

  const observer = new MutationObserver(updateButtonState);
  observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });

  updateButtonState();
  return wrapper;
}

export function attachNumberSteppers(root, labels = {}) {
  if (!root) return;
  root.querySelectorAll('input[type="number"]').forEach((input) => {
    const fieldLabel = input.closest('.ui-field, .field')?.querySelector('.ui-field__label, span')?.textContent?.trim();
    attachNumberStepper(input, {
      decrementLabel: fieldLabel ? `Riduci ${fieldLabel}` : (labels.decrementLabel || 'Diminuisci valore'),
      incrementLabel: fieldLabel ? `Aumenta ${fieldLabel}` : (labels.incrementLabel || 'Aumenta valore')
    });
  });
}
export function openConfirmModal({
  title = 'Conferma',
  message,
  confirmLabel = 'Conferma',
  cancelLabel = 'Annulla',
  cardClass = ''
} = {}) {
  const sheetHost = document.querySelector('dialog.sheet-detail[open]');
  if (sheetHost?.presentForm) {
    const content = document.createElement('p');
    content.textContent = message || '';
    return sheetHost.presentForm({ title, content, submitLabel: confirmLabel, cancelLabel })
      .then(result => Boolean(result));
  }
  return new Promise((resolve) => {
    const modal = document.querySelector('[data-confirm-modal]');
    if (!modal) {
      resolve(false);
      return;
    }
    const titleEl = modal.querySelector('[data-confirm-title]');
    const messageEl = modal.querySelector('[data-confirm-message]');
    const confirmButton = modal.querySelector('[data-confirm-ok]');
    const cancelButton = modal.querySelector('[data-confirm-cancel]');
    const overlay = modal.querySelector('[data-confirm-overlay]');

    if (titleEl) titleEl.textContent = title;
    if (messageEl) messageEl.textContent = message || '';
    if (confirmButton) confirmButton.textContent = confirmLabel;
    if (cancelButton) cancelButton.textContent = cancelLabel;

    const card = modal.querySelector('.modal-card');
    const extraClasses = String(cardClass).split(' ').filter(Boolean);
    card?.classList.add(...extraClasses);
    modal.hidden = false;
    modal.classList.add('open', 'modal--foreground');

    const cleanup = (result) => {
      card?.classList.remove(...extraClasses);
      modal.classList.remove('open', 'modal--foreground');
      modal.hidden = true;
      confirmButton?.removeEventListener('click', onConfirm);
      cancelButton?.removeEventListener('click', onCancel);
      overlay?.removeEventListener('click', onCancel);
      resolve(result);
    };

    const onConfirm = () => cleanup(true);
    const onCancel = () => cleanup(false);

    confirmButton?.addEventListener('click', onConfirm);
    cancelButton?.addEventListener('click', onCancel);
    overlay?.addEventListener('click', onCancel);
  });
}
export function openFormModal({
  title = 'Inserisci dati',
  content = '',
  submitLabel = 'Conferma',
  cancelLabel = 'Annulla',
  cardClass = '',
  showFooter = true,
  showCloseButton = false,
  onOpen,
  closeOnOverlay
} = {}) {
  const normalizedOnOpen = (context) => {
    normalizeTextFields(context?.fieldsEl);
    return typeof onOpen === 'function' ? onOpen(context) : null;
  };
  const sheetHost = document.querySelector('dialog.sheet-detail[open]');
  if (sheetHost?.presentForm) {
    return sheetHost.presentForm({ title, content, submitLabel, cancelLabel, cardClass, showFooter, showCloseButton, onOpen: normalizedOnOpen, closeOnOverlay });
  }
  return new Promise((resolve) => {
    const modal = document.querySelector('[data-form-modal]');
    if (!modal) {
      resolve(null);
      return;
    }
    const modalCard = modal.querySelector('.modal-card');
    const titleEl = modal.querySelector('[data-form-title]');
    const formEl = modal.querySelector('[data-form-body]');
    const fieldsEl = modal.querySelector('[data-form-fields]');
    const submitButton = modal.querySelector('[data-form-submit]');
    const cancelButton = modal.querySelector('[data-form-cancel]');
    const footerEl = modal.querySelector('.modal-footer');
    const headerActions = modal.querySelector('[data-form-header-actions]');
    const overlay = modal.querySelector('[data-form-overlay]');
    const previousClasses = modal.dataset.formCardClasses?.split(' ').filter(Boolean) ?? [];
    if (modalCard && previousClasses.length) {
      previousClasses.forEach((cls) => modalCard.classList.remove(cls));
    }
    const nextClasses = (Array.isArray(cardClass) ? cardClass : [cardClass])
      .flatMap((value) => String(value || '').split(/\s+/))
      .filter(Boolean);
    if (modalCard && nextClasses.length) {
      nextClasses.forEach((cls) => modalCard.classList.add(cls));
    }
    modal.dataset.formCardClasses = nextClasses.join(' ');
    headerActions?.querySelector('[data-form-close-button]')?.remove();
    const closeButton = showCloseButton && headerActions ? document.createElement('button') : null;
    if (closeButton) {
      closeButton.type = 'button';
      closeButton.className = 'sheet-detail-x';
      closeButton.dataset.formCloseButton = '';
      closeButton.setAttribute('aria-label', 'Chiudi');
      closeButton.title = 'Chiudi';
      closeButton.textContent = '×';
      headerActions.append(closeButton);
    }

    if (titleEl) titleEl.textContent = title;
    if (submitButton) {
      submitButton.textContent = submitLabel;
      // The form modal is shared by every workflow. Some dialogs temporarily
      // disable their submit action, so always restore its default state before
      // the next dialog's onOpen hook applies its own rules.
      submitButton.disabled = false;
    }
    if (footerEl) {
      footerEl.hidden = !showFooter;
    }
    if (cancelButton) {
      if (cancelLabel === null) {
        cancelButton.hidden = true;
      } else {
        cancelButton.hidden = false;
        cancelButton.textContent = cancelLabel;
      }
    }
    if (fieldsEl) {
      fieldsEl.innerHTML = '';
      if (typeof content === 'string') {
        fieldsEl.innerHTML = content;
      } else if (content) {
        fieldsEl.appendChild(content);
      }
    }

    modal.hidden = false;
    modal.classList.add('open');

    const shouldCloseOnOverlay = typeof closeOnOverlay === 'boolean' ? closeOnOverlay : cancelLabel === null;

    let onOpenCleanup = null;
    {
      const cleanupCandidate = normalizedOnOpen({ modal, formEl, fieldsEl });
      if (typeof cleanupCandidate === 'function') {
        onOpenCleanup = cleanupCandidate;
      }
    }

    const cleanup = (result) => {
      modal.classList.remove('open');
      modal.hidden = true;
      if (modalCard && modal.dataset.formCardClasses) {
        modal.dataset.formCardClasses.split(' ').filter(Boolean)
          .forEach((cls) => modalCard.classList.remove(cls));
        modal.dataset.formCardClasses = '';
      }
      if (onOpenCleanup) {
        onOpenCleanup();
      }
      formEl?.removeEventListener('submit', onSubmit);
      cancelButton?.removeEventListener('click', onCancel);
      closeButton?.removeEventListener('click', onCancel);
      closeButton?.remove();
      if (shouldCloseOnOverlay) overlay?.removeEventListener('click', onCancel);
      resolve(result);
    };

    const onSubmit = (event) => {
      event.preventDefault();
      let data = null;
      if (formEl) {
        try {
          data = new FormData(formEl, event.submitter);
        } catch (error) {
          data = new FormData(formEl);
          const submitter = event.submitter;
          if (submitter?.name) {
            data.set(submitter.name, submitter.value ?? '');
          }
        }
      }
      cleanup(data);
    };

    const onCancel = () => cleanup(null);

    formEl?.addEventListener('submit', onSubmit);
    cancelButton?.addEventListener('click', onCancel);
    closeButton?.addEventListener('click', onCancel);
    if (shouldCloseOnOverlay) overlay?.addEventListener('click', onCancel);
  });
}

export function openContentModal({
  title = 'Dettaglio',
  subtitle = '',
  content = '',
  headerActions = '',
  footer = '',
  cardClass = '',
  onClose = null
} = {}) {
  const host = document.createElement('div');
  const classes = (Array.isArray(cardClass) ? cardClass : [cardClass])
    .flatMap((value) => String(value || '').split(/\s+/))
    .filter(Boolean)
    .join(' ');
  host.className = 'ui-modal-host';
  host.innerHTML = `<div class="ui-modal__backdrop" data-modal-close></div>
    <section class="modal-card ui-modal ${classes}" role="dialog" aria-modal="true">
      <header class="modal-header ui-modal__header">
        <div class="modal-header__top"><h2 class="modal-title ui-modal__title">${title}</h2><div class="modal-header__actions">${headerActions}</div></div>
        ${subtitle ? `<p class="modal-subtitle">${subtitle}</p>` : ''}
        <div class="modal-divider" aria-hidden="true"></div>
      </header>
      <div class="modal-body ui-modal__body">${content}</div>
      ${footer ? `<footer class="modal-footer ui-modal__footer"><div class="modal-divider" aria-hidden="true"></div>${footer}</footer>` : ''}
    </section>`;
  // Una modale nativa vive nel top layer: il contenuto va montato al suo interno per restare visibile.
  (getTopOpenDialog() || document.body).appendChild(host);
  const onKey = (event) => { if (event.key !== 'Escape') return; event.preventDefault(); close(); };
  const close = () => {
    if (!host.isConnected) return;
    document.removeEventListener('keydown', onKey);
    host.remove();
    onClose?.();
  };
  host.querySelectorAll('[data-modal-close]').forEach((entry) => entry.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  host.querySelector('button, [href], input, select, textarea')?.focus();
  return { host, modal: host.querySelector('.modal-card'), body: host.querySelector('.modal-body'), backdrop: host, close };
}
