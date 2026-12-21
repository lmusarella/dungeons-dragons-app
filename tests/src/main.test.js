import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('main bootstrap flow', () => {
  it('wires core app bootstrap behavior', () => {
    const source = readFileSync('src/main.js', 'utf8');
    expect(source).toContain("registerRoute('login'");
    expect(source).toContain("registerRoute('home'");
    expect(source).not.toContain("registerRoute('home-concept'");
    expect(source).not.toContain("registerRoute('game-rooms'");
    expect(source).not.toContain("registerRoute('inventory'");
    expect(source).not.toContain("registerRoute('familiars'");
    expect(source).not.toContain("registerRoute('journal'");
    expect(source).toContain('initRouter(renderRoute)');
    expect(source).toContain('const hadServiceWorkerController = Boolean(navigator.serviceWorker?.controller)');
    expect(source).toContain("navigator.serviceWorker.addEventListener('controllerchange'");
    expect(source).toContain('window.location.reload()');
    expect(source).toContain('onNeedRefresh()');
    expect(source).toContain("window.addEventListener('app:route-ready', completeForceRefresh");
    expect(source).toContain("document.documentElement.classList.remove('app-is-force-refreshing')");
    expect(source).toContain('bootstrapApp()');
    expect(source).toContain("import { bootCatalogEngine }");
    expect(source).toContain('await bootCatalogEngine()');
  });

  it('boots versioned static catalogs from IndexedDB before querying Supabase', () => {
    const engine = readFileSync('src/app/core/catalogCache/catalogBootEngine.js', 'utf8');
    expect(engine).toContain("const DB_NAME = 'dnd-static-catalogs'");
    expect(engine).toContain("from('catalog_revisions')");
    expect(engine).toContain('String(local.revision) !== String(revisions.get(table))');
    expect(engine).toContain('queryCatalogRows');
    expect(engine).toContain("'shared_spells', 'shared_items', 'shared_creatures'");
  });
});
