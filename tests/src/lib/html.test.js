import { describe, expect, it } from 'vitest';
import { escapeHtml, renderSimpleMarkup, sanitizeExternalUrl, sanitizeImageUrl } from '../../../src/app/shared/utils/html.js';

describe('safe HTML helpers', () => {
  it('escapes text and attribute delimiters', () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">`))
      .toBe('&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;');
  });

  it('allows supported image URLs and rejects executable protocols', () => {
    expect(sanitizeImageUrl('https://cdn.example/avatar.png')).toBe('https://cdn.example/avatar.png');
    expect(sanitizeImageUrl('/icons/avatar.png')).toBe('/icons/avatar.png');
    expect(sanitizeImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeImageUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe('');
  });

  it('allows only absolute HTTP links for external sources', () => {
    expect(sanitizeExternalUrl('https://5e-spellbook.app/spells/fireball')).toBe('https://5e-spellbook.app/spells/fireball');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('/relative/source')).toBe('');
  });

  it('renders the shared safe markup subset', () => {
    expect(renderSimpleMarkup('# Titolo\n- **Voce**\n- `<script>`'))
      .toBe('<h4>Titolo</h4><ul><li><strong>Voce</strong></li><li><code>&lt;script&gt;</code></li></ul>');
  });
});
