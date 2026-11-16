import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('feature migration boundaries', () => {
  it.each([
    ['dndCatalog', 'catalogApi.js', './data/catalog.repository.js'],
    ['dndCatalog', 'catalogRelations.js', './data/catalogRelations.repository.js'],
    ['inventory', 'inventoryApi.js', './data/inventory.repository.js'],
    ['characterBuilder', 'builderData.js', './data/builder.repository.js'],
    ['startingEquipment', 'bundleApi.js', './data/bundle.repository.js']
  ])('%s espone una facade stabile', (feature, facade, repository) => {
    const source = readFileSync(`src/features/${feature}/${facade}`, 'utf8');
    expect(source).toContain(repository);
    expect(source).not.toContain("from '../../lib/supabase.js'");
  });

  it('assegna il repository dei compagni alla feature familiars', () => {
    const facade = readFileSync('src/features/character/companionsApi.js', 'utf8');
    const repository = readFileSync('src/features/familiars/data/familiars.repository.js', 'utf8');
    expect(facade).toContain("../familiars/data/familiars.repository.js");
    expect(repository).toContain('client = supabase');
  });
});
