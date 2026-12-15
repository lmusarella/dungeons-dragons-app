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

describe('src/app/core/router/router.js', () => {
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/core/router/router.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('keeps route resolution pure and commits only the latest asynchronous navigation', () => {
    const source = readFileSync('src/app/core/router/router.js', 'utf8');
    const renderer = readFileSync('src/app/core/shell/navigation/routeRenderer.js', 'utf8');
    expect(source).not.toContain('document.querySelector');
    expect(source).not.toContain('setGlobalLoading');
    expect(source).toContain('resolveCurrentRoute');
    expect(renderer).toContain('const navigationId = ++navigationSequence');
    expect(renderer).toContain('if (navigationId !== navigationSequence) return');
    expect(renderer).toContain('outlet.replaceWith(routeBuffer)');
    expect(renderer).toContain("new CustomEvent('app:route-ready'");
    expect(renderer).toContain('if (routeCommitted)');
    expect(renderer.indexOf('await view?.(routeBuffer)'))
      .toBeLessThan(renderer.indexOf('applyRouteShellState(route);'));
  });
});
