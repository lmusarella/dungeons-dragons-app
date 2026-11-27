import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInputField, createSelectControl, createTextareaField } from '../../../src/app/shared/ui/fields/index.js';

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.className = '';
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
}

describe('ui/fields', () => {
  const previousDocument = globalThis.document;

  beforeEach(() => {
    globalThis.document = { createElement: (tagName) => new FakeElement(tagName) };
  });

  afterEach(() => {
    globalThis.document = previousDocument;
  });

  it('crea input accessibili e mantiene gli attributi dichiarativi', () => {
    const field = createInputField({
      label: 'Livello', name: 'level', type: 'number', value: 3,
      required: true, min: 1, max: 20, helpText: 'Da 1 a 20'
    });
    const input = field.children[1];
    expect(field.className).toBe('field ui-field');
    expect(input).toMatchObject({ tagName: 'INPUT', className: 'ui-control', name: 'level', type: 'number', value: '3', required: true, min: '1', max: '20' });
    expect(field.children[2]).toMatchObject({ tagName: 'SMALL', className: 'field__help ui-field__help', textContent: 'Da 1 a 20' });
  });

  it('crea textarea e select senza dipendenze dalla feature chiamante', () => {
    const textarea = createTextareaField({ label: 'Note', name: 'notes', rows: 4 }).children[1];
    const select = createSelectControl([{ value: 'a', label: 'A' }, ['b', 'B']], 'b', { name: 'kind' });
    expect(textarea).toMatchObject({ tagName: 'TEXTAREA', name: 'notes', rows: 4 });
    expect(select).toMatchObject({ tagName: 'SELECT', name: 'kind' });
    expect(select.children.map((option) => option.selected)).toEqual([false, true]);
  });
});
