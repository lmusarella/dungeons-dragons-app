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

describe('src/app/core/shell', () => {
  const source = [
    'shell.controller.js',
    'shell.view.js',
    'footer.controller.js',
    'footer.view.js',
    'header.controller.js',
    'header.view.js',
    'header.constants.js'
  ].map(file => readFileSync(`src/app/core/shell/${file}`, 'utf8')).join('\n');

  it('uses the shared UI contracts for shell modals', () => {
    expect(source).toContain('modal ui-modal-host');
    expect(source).toContain('modal-card ui-modal');
    expect(source).toContain('modal-header ui-modal__header');
    expect(source).toContain('modal-body ui-modal__body');
    expect(source).toContain('modal-footer ui-modal__footer');
    expect(source).toContain('cb__primary ui-button');
  });

  it('defines module-level API surface', () => {
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('keeps the branded header and menu without redundant navigation launchers', () => {
    const styles = readFileSync('src/styles/core/shellExperience.css', 'utf8');
    const shellStyles = readFileSync('src/styles/core/shell.css', 'utf8');
    const chromeStyles = readFileSync('src/styles/core/appChrome.css', 'utf8');
    const headerView = readFileSync('src/app/core/shell/header.view.js', 'utf8');

    expect(source).toContain('class="app-brand"');
    expect(source).toContain('data-force-app-refresh');
    expect(source).toContain('window.location.reload()');
    expect(source).not.toContain("footer.dataset.mode = 'loading'");
    expect(source).not.toContain('footer.dataset.loading = String(isLoading)');
    expect(source).toContain("footer.dataset.loading = String(!hasIndependentFooter && !(user && activeCharacter))");
    expect(source).toContain('if (!isLoading) updateFooter()');
    expect(source).toContain('data-mode="game" data-loading="true"');
    expect(source).toContain('class="app-footer__backdrop"');
    expect(source).toContain('data-footer-journal-tools');
    expect(source).toContain('setFooterJournalTools');
    expect(chromeStyles).toContain(".app-footer[data-mode='journal']");
    expect(chromeStyles).toContain(".app-footer[data-loading='true'] [data-footer-group] { visibility: hidden;");
    expect(chromeStyles).toContain('.app-footer__backdrop { position: absolute;');
    expect(chromeStyles).toMatch(/\.app-footer\s*\{[\s\S]*?z-index:\s*40;/);
    expect(chromeStyles).toContain('position: relative;');
    expect(source).toContain('app-brand__eyebrow');
    expect(source).toContain('Gestionale schede personaggi');
    expect(source).toContain('href="#/home" data-character-row');
    expect(headerView.indexOf('data-journal-row')).toBeGreaterThan(headerView.indexOf('data-character-row'));
    expect(headerView.indexOf('data-journal-row')).toBeLessThan(headerView.indexOf('data-dungeon-row'));
    expect(source).not.toContain('<nav class="bottom-nav"');
    expect(source).not.toContain('data-actions-toggle');
    expect(source).not.toContain('data-actions-fab');

    expect(styles).toContain('.app-shell .app-header');
    expect(styles).toContain("url('/img/sfondo_header_1.webp')");
    expect(source).toContain("wrapper.className = 'menu-list menu-navigation'");
    expect(source).toContain('menu-navigation__profile');
    expect(source).toContain('aria-current="page"');
    expect(source).not.toContain("route: 'settings'");
    expect(source).toContain("route: 'ui-kit'");
    expect(source).not.toContain("route: 'home'");
    expect(source).toContain("menuButton.setAttribute('aria-expanded', 'true')");
    expect(shellStyles).toContain('.menu-navigation .menu-item.is-active');
    expect(shellStyles).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(\s*\d/i);
  });

  it('uses the shared centered header structure for rest confirmations', () => {
    const styles = readFileSync('src/styles/core/shellExperience.css', 'utf8');
    expect(source).toContain('modal-header__top modal-header__top--confirm');
    expect(styles).toContain('.modal[data-confirm-modal] .modal-header__top--confirm');
  });

  it('keeps installed tablet mode standalone and fullscreen explicitly opt-in', () => {
    const viteConfig = readFileSync('vite.config.js', 'utf8');
    const publicManifest = readFileSync('public/manifest.webmanifest', 'utf8');
    const immersive = readFileSync('src/app/core/shell/immersive.js', 'utf8');

    expect(viteConfig).toContain("display: 'standalone'");
    expect(viteConfig).not.toContain('display_override');
    expect(viteConfig).not.toContain("display: 'fullscreen'");
    expect(publicManifest).toContain('"display": "standalone"');
    expect(publicManifest).not.toContain('"display_override"');
    expect(immersive).not.toContain("localStorage.getItem('dnd.immersive')");
    expect(immersive).not.toContain("document.addEventListener('pointerup'");
    expect(immersive).toContain("event.target.closest('[data-immersive-toggle]')");
  });

  it('exits fullscreen and hands a global refresh to the atomic boot curtain', () => {
    const controller = readFileSync('src/app/core/shell/shell.controller.js', 'utf8');
    const refreshState = readFileSync('src/app/core/shell/forceRefresh.js', 'utf8');
    const feedback = readFileSync('src/styles/shared/feedback.css', 'utf8');
    const html = readFileSync('index.html', 'utf8');

    expect(controller).toContain('markForceRefreshPending()');
    expect(controller).toContain('await document.exitFullscreen()');
    expect(controller).toContain('await afterNextPaint()');
    expect(refreshState).toContain("FORCE_REFRESH_SESSION_KEY = 'dnd.forceRefreshPending'");
    expect(feedback).toContain('html.app-is-force-refreshing .app-loading-overlay[data-app-loader]');
    expect(html).toContain("sessionStorage.getItem('dnd.forceRefreshPending')");
  });

});
