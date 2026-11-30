import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createInputField, createSelectControl, createTextareaField } from '../../../src/app/shared/ui/fields/index.js';

function javascriptFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? javascriptFiles(path) : entry.name.endsWith('.js') ? [path] : [];
  });
}

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.className = '';
    this.classList = {
      add: (...tokens) => {
        this.className = [...new Set(`${this.className} ${tokens.join(' ')}`.trim().split(/\s+/).filter(Boolean))].join(' ');
      }
    };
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
    expect(field.className).toBe('ui-field');
    expect(input).toMatchObject({ tagName: 'INPUT', className: 'ui-control', name: 'level', type: 'number', value: '3', required: true, min: '1', max: '20' });
    expect(field.children[2]).toMatchObject({ tagName: 'SMALL', className: 'ui-field__help', textContent: 'Da 1 a 20' });
  });

  it('crea textarea e select senza dipendenze dalla feature chiamante', () => {
    const textarea = createTextareaField({ label: 'Note', name: 'notes', rows: 4 }).children[1];
    const select = createSelectControl([{ value: 'a', label: 'A' }, ['b', 'B']], 'b', { name: 'kind' });
    expect(textarea).toMatchObject({ tagName: 'TEXTAREA', className: 'ui-control ui-textarea', name: 'notes', rows: 4 });
    expect(select).toMatchObject({ tagName: 'SELECT', className: 'ui-control ui-select', name: 'kind' });
    expect(select.children.map((option) => option.selected)).toEqual([false, true]);
  });

  it('usa un solo contratto per tutti gli input testuali applicativi', () => {
    const files = javascriptFiles('src/app')
      .filter((path) => !path.replaceAll('\\', '/').endsWith('shared/dice-roller/overlay/view.js'));
    const violations = [];

    files.forEach((path) => {
      const source = readFileSync(path, 'utf8');
      [...source.matchAll(/<input\b[^>]*>/g)].forEach((match) => {
        const tag = match[0];
        const type = tag.match(/type="([^"]+)"/)?.[1];
        if (type && !['text', 'email', 'password', 'url', 'tel'].includes(type)) return;
        if (!/class="[^"]*\bui-control\b/.test(tag)) violations.push(`${path}: ${tag}`);
      });
    });

    expect(violations).toEqual([]);
    const styles = readFileSync('src/styles/shared/ui/textField.css', 'utf8');
    expect(styles).not.toMatch(/ui-(?:field|control)--(?:compact|small)/);
  });
});
