import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SECTIONS } from '../../../../src/app/features/uiKit/sections/index.js';
import { groupMode, isGroupDecided, selectedVariantIds } from '../../../../src/app/features/uiKit/uiKit.model.js';
import { clearChoices, getChoices, setChoice, toggleChoice } from '../../../../src/app/features/uiKit/uiKit.storage.js';
import { buildGroupView, buildSummaryView, summaryEntries, summaryText } from '../../../../src/app/features/uiKit/uiKit.view.js';
import { mountFeatureStyles, unmountFeatureStyles } from '../../../../src/app/features/uiKit/uiKit.styles.js';

const storage = new Map();

beforeEach(() => {
  storage.clear();
  globalThis.window = {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value)
    }
  };
});

afterEach(() => {
  unmountFeatureStyles();
  delete globalThis.window;
  delete globalThis.document;
});

describe('UI test book contract', () => {
  it('uses unique ids, explicit decision modes and section-scoped feature styles', () => {
    const knownStyles = new Set(['home', 'characterEditor', 'characterSelection', 'characterBuilder', 'library', 'dndCatalog', 'gameRooms', 'itemAliases', 'startingEquipment']);
    const sectionIds = SECTIONS.map((section) => section.id);
    const groups = SECTIONS.flatMap((section) => section.groups);
    const groupIds = groups.map((group) => group.id);
    const variantIds = groups.flatMap((group) => group.variants.map((variant) => `${group.id}/${variant.id}`));

    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    expect(new Set(groupIds).size).toBe(groupIds.length);
    expect(new Set(variantIds).size).toBe(variantIds.length);
    expect(groups.every((group) => ['single', 'multiple', 'reference'].includes(groupMode(group)))).toBe(true);
    expect(SECTIONS.every((section) => Array.isArray(section.styles))).toBe(true);
    expect(SECTIONS.every((section) => section.styles.every((style) => knownStyles.has(style)))).toBe(true);
    expect(SECTIONS.find((section) => section.id === 'tokens').styles).toEqual([]);
  });

  it('supports single, multiple and legacy saved selections', () => {
    const single = { mode: 'single' };
    const multiple = { mode: 'multiple' };
    expect(selectedVariantIds(single, { variant: 'a' })).toEqual(['a']);
    expect(selectedVariantIds(multiple, { variant: 'legacy' })).toEqual(['legacy']);
    expect(selectedVariantIds(multiple, { variants: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(isGroupDecided(multiple, { variants: [] })).toBe(false);
    expect(isGroupDecided(multiple, { variants: ['a'] })).toBe(true);
  });

  it('migrates old local choices and persists multiple selections with a versioned payload', () => {
    storage.set('dd-ui-kit-choices', JSON.stringify({ group: { variant: 'legacy' } }));
    expect(getChoices().group.variant).toBe('legacy');

    toggleChoice('group', 'second');
    expect(getChoices().group.variants).toEqual(['legacy', 'second']);
    toggleChoice('group', 'legacy');
    expect(getChoices().group.variants).toEqual(['second']);
    setChoice('single', 'only');
    expect(getChoices().single).toEqual({ variant: 'only' });
    clearChoices();
    expect(getChoices()).toEqual({});
    expect(JSON.parse(storage.get('dd-ui-kit-choices')).version).toBe(2);
  });

  it('renders multiple selections and exports every retained variant', () => {
    const group = {
      id: 'sample', title: 'Campione', mode: 'multiple',
      variants: [
        { id: 'a', name: 'Prima', render: () => '' },
        { id: 'b', name: 'Seconda', render: () => '' }
      ]
    };
    const section = { id: 'section', title: 'Sezione', groups: [group] };
    const choices = { sample: { variants: ['a', 'b'] } };
    const entries = summaryEntries([section], choices);

    expect(buildGroupView(group, choices.sample)).toContain('Puoi mantenerne più di una');
    expect(buildGroupView(group, choices.sample).match(/Mantenuta/g)).toHaveLength(2);
    expect(summaryText(entries)).toContain('variante A — Prima; variante B — Seconda');
    expect(buildSummaryView([section], choices)).toContain('A · Prima · B · Seconda');
  });

  it('separates shared component classes from domain context classes', () => {
    const group = {
      id: 'stepper-context', title: 'Stepper', mode: 'reference',
      variants: [{
        id: 'money', name: 'Paga', render: () => '',
        componentClasses: ['number-stepper', 'number-stepper__button'],
        contextClasses: ['money-bundle', 'money-bundle__coin'],
        componentSource: 'styles/shared/ui/numberStepper.css'
      }]
    };
    const view = buildGroupView(group);

    expect(view).toContain('<dt>Componente UI</dt>');
    expect(view).toContain('<dt>Contesto</dt>');
    expect(view).toContain('<dt>Stile UI</dt>');
    expect(view).not.toContain('<dt>Classi</dt>');
  });

  it('shows a single retained text-field implementation', () => {
    const fields = SECTIONS.find((section) => section.id === 'fields');
    const textFields = fields.groups.find((group) => group.id === 'field-text');

    expect(textFields.mode).toBe('single');
    expect(textFields.variants).toHaveLength(1);
    expect(fields.groups.some((group) => group.id === 'field-text-contexts')).toBe(false);
  });

  it('retains exactly the approved UI variants in decided groups', () => {
    const groups = new Map(SECTIONS.flatMap((section) => section.groups.map((group) => [group.id, group])));
    const ids = (groupId) => groups.get(groupId).variants.map((variant) => variant.id);

    expect(ids('field-select')).toEqual(['select-standard']);
    expect(ids('field-search')).toEqual(['search-library']);
    expect(ids('field-textarea')).toEqual(['textarea-editor']);
    expect(ids('choice-toggle')).toEqual(['binary-choice-card', 'check-card']);
    expect(ids('choice-pills')).toEqual(['chip-selectable', 'pill-money']);
    expect(ids('choice-cards')).toEqual(['choice-hp', 'choice-cb-rule', 'choice-cb-tile']);
    expect(ids('choice-tabs')).toEqual(['tabs-catalog']);
    expect(ids('button-actions')).toEqual(['btn-builder']);
    expect(ids('button-icons')).toEqual(['icon-round']);
    expect(ids('card-stats')).toEqual(['stat-wallet']);
    expect(ids('card-content')).toEqual(['content-library-spell', 'content-library-item', 'content-builder', 'content-picker']);
    expect(ids('feedback-loading')).toEqual(['loading-spinner', 'loading-context']);
  });

  it('mounts only the feature styles requested by the active section', async () => {
    const nodes = [];
    globalThis.document = {
      createElement: () => ({ dataset: {}, remove() { this.removed = true; } }),
      head: { append: (node) => nodes.push(node) }
    };

    await mountFeatureStyles(['home', 'library']);
    expect(nodes.map((node) => node.dataset.uikitFeatureStyle)).toEqual(['home', 'library']);
    await mountFeatureStyles(['gameRooms']);
    expect(nodes.slice(0, 2).every((node) => node.removed)).toBe(true);
    expect(nodes.at(-1).dataset.uikitFeatureStyle).toBe('gameRooms');
  });
});
