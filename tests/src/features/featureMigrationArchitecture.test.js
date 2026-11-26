import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

describe('feature migration boundaries', () => {
  it.each([
    ['dndCatalog', 'catalogApi.js', './services/catalog.repository.js'],
    ['dndCatalog', 'catalogRelations.js', './services/catalogRelations.repository.js'],
    ['characterBuilder', 'builderData.js', './services/builder.repository.js'],
    ['startingEquipment', 'bundleApi.js', './services/bundle.repository.js']
  ])('%s espone una facade stabile', (feature, facade, repository) => {
    const source = readFileSync(`src/app/features/${feature}/${facade}`, 'utf8');
    expect(source).toContain(repository);
    expect(source).not.toContain("from '../../lib/supabase.js'");
  });

  it('mantiene inventory interamente nel dominio home shortcut', () => {
    const source = readFileSync('src/app/features/home/shortcuts/inventory/inventoryApi.js', 'utf8');
    expect(source).toContain('./services/inventory.repository.js');
    expect(source).not.toContain("from '../../../lib/supabase.js'");
  });

  it('assegna il repository dei compagni alla feature familiars', () => {
    const facade = readFileSync('src/app/features/home/shortcuts/familiars/api.js', 'utf8');
    const repository = readFileSync('src/app/features/home/shortcuts/familiars/services/familiars.repository.js', 'utf8');
    expect(facade).toContain("./services/familiars.repository.js");
    expect(repository).toContain('client = supabase');
  });

  it('separa selezione personaggio, risorse e moduli condivisi', () => {
    expect(existsSync('src/app/features/characterSelection/characterSelection.controller.js')).toBe(true);
    expect(existsSync('src/app/features/home/shortcuts/resources/catalogResourceSync.js')).toBe(true);
    expect(existsSync('src/app/shared/constants/character.js')).toBe(true);
    expect(existsSync('src/app/shared/utils/character.js')).toBe(true);
    expect(existsSync('src/app/shared/utils/featureMechanicsResolver.js')).toBe(true);
    expect(existsSync('src/app/shared/utils/resourceFormula.js')).toBe(true);
    expect(existsSync('src/app/features/home/select.js')).toBe(false);
    expect(existsSync('src/app/features/home/utils.js')).toBe(false);
    expect(existsSync('src/app/features/home/constants.js')).toBe(false);
  });
});
