import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/shared/ui/components.js', () => {
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('does not clamp number steppers to zero when optional bounds are missing', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const attachNumberStepperStart = source.indexOf('export function attachNumberStepper');
    const attachNumberSteppersStart = source.indexOf('export function attachNumberSteppers');
    const attachNumberStepperSource = source.slice(attachNumberStepperStart, attachNumberSteppersStart);

    expect(attachNumberStepperSource).toContain("if (value === '') return null");
    expect(attachNumberStepperSource).not.toContain('const maxValue = Number(input.max)');
    expect(attachNumberStepperSource).not.toContain('const minValue = Number(input.min)');
  });

  it('does not force number steppers to focus the input on pointer use', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const attachNumberStepperStart = source.indexOf('export function attachNumberStepper');
    const attachNumberSteppersStart = source.indexOf('export function attachNumberSteppers');
    const attachNumberStepperSource = source.slice(attachNumberStepperStart, attachNumberSteppersStart);

    expect(attachNumberStepperSource).not.toContain('input.focus');
    expect(attachNumberStepperSource).not.toContain('touchstart');
    expect(attachNumberStepperSource).toContain('keydown');
  });

  it('normalizes multiple modal card classes before adding them to classList', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const openFormModalStart = source.indexOf('export function openFormModal');
    const openFormModalSource = source.slice(openFormModalStart);

    expect(openFormModalSource).toContain(".flatMap((value) => String(value || '').split(/\\s+/))");
    expect(openFormModalSource).toContain('.filter(Boolean)');
  });

  it('exposes the shared content modal used by read-only details', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const start = source.indexOf('export function openContentModal');
    const contentModal = source.slice(start);
    expect(start).toBeGreaterThan(-1);
    expect(contentModal).toContain('modal-header ui-modal__header');
    expect(contentModal).toContain('modal-body ui-modal__body');
    expect(contentModal).toContain('modal-footer ui-modal__footer');
  });

  it('resets the shared form submit button before opening a new modal', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const openFormModalStart = source.indexOf('export function openFormModal');
    const openFormModalSource = source.slice(openFormModalStart);
    const resetIndex = openFormModalSource.indexOf('submitButton.disabled = false');
    const onOpenIndex = openFormModalSource.indexOf('const cleanupCandidate = normalizedOnOpen');

    expect(resetIndex).toBeGreaterThan(-1);
    expect(onOpenIndex).toBeGreaterThan(resetIndex);
  });

  it('normalizes legacy text inputs before running modal hooks', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const openFormModalStart = source.indexOf('export function openFormModal');
    const openFormModalSource = source.slice(openFormModalStart);
    const normalizeIndex = openFormModalSource.indexOf('normalizeTextFields(context?.fieldsEl)');
    const hookIndex = openFormModalSource.indexOf("typeof onOpen === 'function'");

    expect(normalizeIndex).toBeGreaterThan(-1);
    expect(hookIndex).toBeGreaterThan(normalizeIndex);
  });

  it('raises confirmation dialogs above an already open form modal', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const openConfirmModalStart = source.indexOf('export function openConfirmModal');
    const openFormModalStart = source.indexOf('export function openFormModal');
    const openConfirmModalSource = source.slice(openConfirmModalStart, openFormModalStart);
    const styles = readFileSync('src/styles/shared/modals.css', 'utf8');

    expect(openConfirmModalSource).toContain("modal.classList.add('open', 'modal--foreground')");
    expect(openConfirmModalSource).toContain("modal.classList.remove('open', 'modal--foreground')");
    expect(styles).toContain('.modal.modal--foreground');
    expect(styles).toContain('z-index: 80');
  });

  it('mounts loading and toast feedback inside an open native dialog top layer', () => {
    const source = readFileSync('src/app/shared/ui/components.js', 'utf8');
    const feedbackStyles = readFileSync('src/styles/shared/feedback.css', 'utf8');
    expect(source).toContain("document.querySelectorAll('dialog[open]')");
    expect(source).toContain("overlay.dataset.dialogLoader = ''");
    expect(source).toContain("container.dataset.dialogToastContainer = ''");
    expect(source).toContain('openDialog.appendChild(container)');
    expect(feedbackStyles).toContain('.toast-container');
    expect(feedbackStyles).toContain('.toast.toast-leaving');
  });

});
