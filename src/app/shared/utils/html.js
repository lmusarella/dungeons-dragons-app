const HTML_ESCAPE_PATTERN = /[&<>'"]/g;
const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;'
};

export function escapeHtml(value) {
  return String(value ?? '').replace(HTML_ESCAPE_PATTERN, (character) => HTML_ENTITIES[character]);
}

/** Render minimale e sicuro per testo con titoli, liste, citazioni, grassetto, corsivo e codice inline. */
export function renderSimpleMarkup(value) {
  const rendered = escapeHtml(value).split('\n').map((line) => {
    const html = line
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/_([^_]+)_/g, '<em>$1</em>');
    if (html.startsWith('# ')) return `<h4>${html.slice(2)}</h4>`;
    if (html.startsWith('- ')) return `<li>${html.slice(2)}</li>`;
    if (html.startsWith('&gt; ')) return `<blockquote>${html.slice(5)}</blockquote>`;
    return `<p>${html || '<br />'}</p>`;
  });

  let inList = false;
  return rendered.map((chunk) => {
    if (chunk.startsWith('<li>')) {
      if (!inList) { inList = true; return `<ul>${chunk}`; }
      return chunk;
    }
    if (inList) { inList = false; return `</ul>${chunk}`; }
    return chunk;
  }).join('') + (inList ? '</ul>' : '');
}

export function sanitizeImageUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(raw)) {
    return escapeHtml(raw);
  }

  try {
    const parsed = new URL(raw, 'https://app.invalid');
    if (!['http:', 'https:', 'blob:'].includes(parsed.protocol)) return '';
    return escapeHtml(raw);
  } catch {
    return '';
  }
}

export function sanitizeExternalUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    return escapeHtml(raw);
  } catch {
    return '';
  }
}

