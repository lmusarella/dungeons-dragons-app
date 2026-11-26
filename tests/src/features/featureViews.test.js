import { describe, expect, it } from 'vitest';
import { createBuilderStepViews } from '../../../src/app/features/characterBuilder/characterBuilder.view.js';
import { buildFamiliarsView } from '../../../src/app/features/home/shortcuts/familiars/familiars.view.js';
import { buildInventoryView } from '../../../src/app/features/home/shortcuts/inventory/inventory.view.js';
import { buildAliasesTable } from '../../../src/app/features/itemAliases/itemAliases.view.js';
import { spellCard } from '../../../src/app/features/library/library.view.js';

describe('feature view rendering', () => {
  it('renders the wizard identity step from the current state', () => {
    const views = createBuilderStepViews({
      name: '<Nuovo>', alignment: '', level: 1, version: '2024', filterSources: false
    });

    expect(views.version()).toContain('value="&lt;Nuovo&gt;"');
    expect(views.version()).toContain('data-cb-version="2024" aria-pressed="true"');
  });

  it('renders the inventory filters and wallet from the provided view model', () => {
    const html = buildInventoryView({
      items: [], wallet: { gp: 12 }, transactions: [], offline: true, shortcut: true
    });

    expect(html).toContain('data-category-option="weapon"');
    expect(html).toContain('<strong>12</strong>');
    expect(html).toContain('Transazioni disponibili solo online.');
  });

  it('renders selected familiar cards and handles older records with no stat block', () => {
    const html = buildFamiliarsView({
      companions: [{ id: 'companion', name: 'Corvo', kind: 'familiar' }],
      showsShortcutDetail: true,
      selectedCompanionId: 'companion'
    });

    expect(html).toContain('data-select-companion="companion" aria-pressed="true"');
    expect(html).toContain('Salute e combattimento');
  });

  it('renders resolved item aliases and their expanded origins', () => {
    const group = {
      id: 'vestments',
      ref: 'vestments',
      system: 'dnd5eapi',
      status: 'linked',
      itemId: 'item',
      itemName: 'Abbigliamento Religioso',
      occurrences: 1,
      origins: [{ kind: 'bundle', ownerName: 'Dotazione da sacerdote', status: 'linked' }]
    };

    const html = buildAliasesTable([group], new Set([group.id]));
    expect(html).toContain('Abbigliamento Religioso');
    expect(html).toContain('Dotazione da sacerdote');
    expect(html).toContain('Collegato');
  });

  it('renders the normalized school of a spell in the library card', () => {
    expect(spellCard({ id: 'spell', name: 'Dardo incantato', level: 1, school: 'evocazione' }))
      .toContain('1° livello · Evocazione');
  });
});
