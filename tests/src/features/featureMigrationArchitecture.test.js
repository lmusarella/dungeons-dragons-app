import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

describe('feature migration boundaries', () => {
  it.each([
    ['dndCatalog', 'catalogApi.js', './data/catalog.repository.js'],
    ['dndCatalog', 'catalogRelations.js', './data/catalogRelations.repository.js'],
    ['characterBuilder', 'builderData.js', './data/builder.repository.js'],
    ['startingEquipment', 'bundleApi.js', './data/bundle.repository.js']
  ])('%s espone una facade stabile', (feature, facade, repository) => {
    const source = readFileSync(`src/features/${feature}/${facade}`, 'utf8');
    expect(source).toContain(repository);
    expect(source).not.toContain("from '../../lib/supabase.js'");
  });

  it('mantiene inventory interamente nel dominio home shortcut', () => {
    const source = readFileSync('src/features/homeShortcuts/inventory/inventoryApi.js', 'utf8');
    expect(source).toContain('./data/inventory.repository.js');
    expect(source).not.toContain("from '../../../lib/supabase.js'");
  });

  it('assegna il repository dei compagni alla feature familiars', () => {
    const facade = readFileSync('src/features/homeShortcuts/familiars/api.js', 'utf8');
    const repository = readFileSync('src/features/homeShortcuts/familiars/data/familiars.repository.js', 'utf8');
    expect(facade).toContain("./data/familiars.repository.js");
    expect(repository).toContain('client = supabase');
  });

  it('separa selezione personaggio, risorse e moduli condivisi', () => {
    expect(existsSync('src/features/characterSelection/controller.js')).toBe(true);
    expect(existsSync('src/features/homeShortcuts/resources/catalogResourceSync.js')).toBe(true);
    expect(existsSync('src/shared/constants/character.js')).toBe(true);
    expect(existsSync('src/shared/utils/character.js')).toBe(true);
    expect(existsSync('src/shared/utils/featureMechanicsResolver.js')).toBe(true);
    expect(existsSync('src/shared/utils/resourceFormula.js')).toBe(true);
    expect(existsSync('src/features/character/select.js')).toBe(false);
    expect(existsSync('src/features/character/home/utils.js')).toBe(false);
    expect(existsSync('src/features/character/home/constants.js')).toBe(false);
  });
});
