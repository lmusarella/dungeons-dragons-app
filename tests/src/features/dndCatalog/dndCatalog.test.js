import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { classProgressionTables } from '../../../../src/app/features/dndCatalog/dndCatalog.model.js';

describe('catalogo D&D condiviso', () => {
  it('deriva la progressione completa degli slot per un incantatore full', () => {
    const tables = classProgressionTables({
      spellcasting_data: {
        casterProgression: 'full',
        cantripProgression: [4, 4, 4, 5],
        preparedSpellsProgression: [2, 4, 6, 7]
      }
    });
    const slots = tables.find((table) => table.title === 'Progressione incantesimi');
    expect(slots.columns).toEqual(['Livello', 'Preparati', 'Trucchetti', 'Slot 1°', 'Slot 2°', 'Slot 3°', 'Slot 4°', 'Slot 5°', 'Slot 6°', 'Slot 7°', 'Slot 8°', 'Slot 9°']);
    expect(slots.rows[0]).toEqual([1, 2, 4, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(slots.rows[19]).toEqual([20, '—', '—', 4, 3, 3, 3, 3, 2, 2, 1, 1]);
    expect(tables.filter((table) => ['Progressione incantesimi', 'Trucchetti conosciuti', 'Incantesimi preparati'].includes(table.title))).toHaveLength(1);
  });

  it('deriva gli slot della Magia del Patto anche se il catalogo Warlock contiene una matrice vuota', () => {
    const tables = classProgressionTables({
      spellcasting_data: {
        casterProgression: 'pact',
        spell_slots: Array.from({ length: 20 }, () => Array(9).fill(0)),
        spellsKnownProgression: Array.from({ length: 20 }, (_, index) => Math.min(15, index + 2))
      }
    });
    const slots = tables.find((table) => table.title === 'Progressione incantesimi');
    expect(slots.rows[0].slice(3, 8)).toEqual([1, 0, 0, 0, 0]);
    expect(slots.rows[8].slice(3, 8)).toEqual([0, 0, 0, 0, 2]);
    expect(slots.rows[10].slice(3, 8)).toEqual([0, 0, 0, 0, 3]);
    expect(slots.rows[16].slice(3, 8)).toEqual([0, 0, 0, 0, 4]);
  });

  it('integra navigazione, cataloghi e modalità amministrativa', () => {
    const source = readFileSync('src/app/features/dndCatalog/dndCatalog.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/dndCatalog/dndCatalog.view.js', 'utf8');
    const config = readFileSync('src/app/features/dndCatalog/dndCatalog.constants.js', 'utf8');
    const main = readFileSync('src/main.js', 'utf8');
    expect(main).toContain("registerRoute('dnd-catalog'");
    expect(source).toContain('await canManageSharedCatalog()');
    expect(source).toContain('Catalogo in consultazione');
    expect(source).toContain('searchCatalog(catalog');
    expect(source).toContain('normalizeCatalogError');
    expect(source).toContain('getCharacterProgression');
    expect(source).toContain('getClassDetails');
    expect(source).toContain('Scelte per livello');
    expect(source).toContain('Disponibili dal livello');
    expect(source).toContain('Progressione della classe');
    expect(source).toContain('renderFeatureTimeline');
    expect(source).toContain('renderClassTables');
    expect(source).toContain('Sottoclassi e relative abilità');
    expect(source).toContain('data-class-detail-tab="progression"');
    expect(source).toContain('data-class-detail-panel="subclasses"');
    expect(source).toContain('catalogName');
    expect(source).toContain('catalogDescription');
    expect(source).toContain('Privilegi e abilità collegate');
    expect(source).toContain('Livello ${escapeHtml(grant.unlock_level');
    expect(config).toContain("table: 'shared_classes'");
    expect(config).toContain("table: 'shared_creatures'");
    expect(config).toContain("table: 'shared_species_variants'");
    expect(config).toContain("existingRoute: 'library'");
  });

  it('risolve grant, scelte e progressione usando UUID e foreign key reali', () => {
    const resolver = readFileSync('src/app/features/dndCatalog/services/catalogRelations.repository.js', 'utf8') + '\n' + readFileSync('src/app/features/dndCatalog/dndCatalog.constants.js', 'utf8');
    const drawer = readFileSync('src/app/features/characterEditor/characterEditor.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/characterEditor/characterEditor.view.js', 'utf8') + '\n' + readFileSync('src/app/features/characterEditor/characterEditor.wizard.view.js', 'utf8') + '\n' + readFileSync('src/app/features/characterEditor/characterEditor.combat.view.js', 'utf8') + '\n' + readFileSync('src/app/features/characterEditor/characterEditor.model.js', 'utf8');
    expect(resolver).toContain("classId: ['shared_class_id', 'source_class_id']");
    expect(resolver).toContain("subclassId: ['shared_subclass_id']");
    expect(resolver).toContain("speciesVariantId: ['shared_species_variant_id', 'source_species_variant_id']");
    expect(resolver).toContain("['granted_feature_id', 'target_feature_id']");
    expect(resolver).toContain('row.new_choices');
    expect(resolver).toContain('getAvailableChoiceOptions');
    expect(resolver).toContain('getCharacterProgression');
    expect(resolver).toContain('getSubclassProgressions');
    expect(resolver).toContain('row.unlock_level ?? row.required_level ?? row.level');
    expect(resolver).toContain('Promise.allSettled');
    expect(drawer).not.toContain('name="shared_class_id"');
    expect(drawer).toContain('shared_class_id: characterData.shared_class_id ?? null');
    expect(drawer).toContain('catalog_choice_option_ids: characterData.catalog_choice_option_ids ?? []');
    expect(drawer).toContain('shared_species_variant_id: characterData.shared_species_variant_id ?? null');
  });

  it('pagina i dati sul server e protegge i payload amministrativi', () => {
    const api = readFileSync('src/app/features/dndCatalog/services/catalog.repository.js', 'utf8');
    expect(api).toContain(".select('*', { count: 'exact' })");
    expect(api).toContain('.range(from, from + safePageSize - 1)');
    expect(api).toContain("error?.code === '23505'");
    expect(api).toContain("error?.code === '23503'");
    expect(api).toContain('delete row.created_by');
    expect(api).toContain("selectColumnValues('shared_grants'");
    expect(api).toContain("['source_class_id', classIds]");
    expect(api).toContain("catalog.key === 'creatures'");
    expect(api).toContain(".eq('challenge_rating', challengeRating.trim())");
    expect(api).toContain('name_it.ilike');
    expect(api).toContain(".order('name_it'");
  });

  it('riutilizza il linguaggio visivo dell archivio centralizzato e mostra i dati strutturati', () => {
    const source = readFileSync('src/app/features/dndCatalog/dndCatalog.controller.js', 'utf8') + '\n' + readFileSync('src/app/features/dndCatalog/dndCatalog.view.js', 'utf8');
    const styles = readFileSync('src/styles/features/dndCatalog.css', 'utf8');
    expect(source).toContain("import '../../../styles/features/library.css'");
    expect(source).toContain('ui-browser-layout');
    expect(source).toContain('library-entry-card library-item-card');
    expect(source).toContain('openContentModal');
    expect(source).not.toContain('modalShell');
    expect(source).toContain('class="catalog-tabs"');
    expect(source).toContain('class="ui-control"');
    expect(source).toContain('class="cb__primary"');
    expect(source).toContain('library-shell--refined');
    expect(source).toContain('library-hero--refined');
    expect(source).toContain('renderCatalogAdvancedDetails(catalog, item)');
    expect(styles).toContain('Domain-specific catalog presentation layered on shared UI components');
    expect(styles).toContain('.dnd-catalog-level-list');
  });

  it('definisce relazioni polimorfe con una sola origine e destinazione', () => {
    const sql = readFileSync('db/dnd_shared_catalogs.sql', 'utf8');
    expect(sql).toContain('shared_grants_one_source');
    expect(sql).toContain('shared_grants_one_target');
    expect(sql).toContain('num_nonnulls');
    expect(sql).toContain('shared_choice_progression');
    expect(sql).toContain('public.is_catalog_admin()');
  });
});
