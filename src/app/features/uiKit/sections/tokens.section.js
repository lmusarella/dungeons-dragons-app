import paletteSource from '../../../../styles/core/palette.css?raw';
import { demo } from '../uiKit.helpers.js';

const swatch = (name) => `<span class="uikit-swatch"><i style="--swatch: var(${name})"></i><code>${name}</code></span>`;

const paletteFamilies = () => {
  const families = new Map();
  [...paletteSource.matchAll(/^\s*(--([a-z]+)-(\d+)):\s*#[0-9a-f]{6};/gm)].forEach(([, name, family]) => {
    if (!families.has(family)) families.set(family, []);
    families.get(family).push(name);
  });
  return families;
};

const ROLES = ['--accent', '--accent-strong', '--color-ink', '--color-ink-muted', '--color-bg', '--color-surface', '--color-surface-alt', '--color-selected', '--accent-bronze', '--color-surface-accent', '--color-border', '--color-danger', '--shell-wine', '--shell-cream', '--section-teal', '--section-green', '--section-red', '--section-blue', '--section-gold'];
const OPERATIONAL = [['--op-danger', 'Danno, elimina, paga'], ['--op-success', 'Cura, conferma, ricevi'], ['--op-magic', 'Magia, incantesimi, dadi'], ['--op-info', 'Riposo, informazioni, utilità'], ['--op-loot', 'Monete, tesori, loot'], ['--op-neutral', 'Diario, inventario, azioni neutre']];
const TYPE_SCALE = [['--text-name', 'Nome personaggio · Cinzel 24/600'], ['--text-hp', 'Punti ferita · Inter 28/700'], ['--text-value', 'Valori caratteristiche · Inter 20/600'], ['--text-title', 'Titoli di sezione · Inter 15/600'], ['--text-entry', 'Nomi di abilità, attacchi, incantesimi · 14/500'], ['--text-body', 'Testo ordinario · 13/400'], ['--text-meta', 'Informazioni secondarie · 12/400']];
const SIZES = [['--font-size-md', '0.92rem'], ['--font-size-base', '1rem'], ['--font-size-lg', '1.15rem'], ['--font-size-xl', '1.3rem'], ['--font-size-2xl', '1.75rem']];
const SPACES = ['--space-2', '--space-3', '--space-4', '--space-5', '--space-6'];
const RADII = ['--radius-sm', '--radius-lg', '--radius-xl', '--radius-2xl', '--radius-pill'];

export const tokensSection = {
  id: 'tokens',
  icon: '◐',
  title: 'Colori, tipografia, forme',
  summary: 'Riferimento dei token globali (solo consultazione, nessuna scelta richiesta).',
  groups: [
    {
      id: 'token-colors',
      title: 'Ruoli colore',
      reference: true,
      variants: [
        {
          id: 'roles', name: 'Ruoli (tokens.css)', surface: 'page',
          classes: ['--accent', '--color-surface', '--color-border'], source: 'styles/core/tokens.css',
          render: () => demo(`<div class="uikit-swatches">${ROLES.map(swatch).join('')}</div>`)
        },
        {
          id: 'operational', name: 'Colori operativi (solo funzione, mai intere sezioni)', surface: 'page',
          classes: ['--op-*'], source: 'styles/core/tokens.css',
          render: () => demo(`<div class="uikit-swatches">${OPERATIONAL.map(([token, label]) => `<span class="uikit-swatch"><i style="--swatch: var(${token})"></i><code>${token}</code><small>${label}</small></span>`).join('')}</div>`)
        },
        {
          id: 'palette', name: 'Palette primitiva (palette.css)', surface: 'page',
          source: 'styles/core/palette.css',
          render: () => demo([...paletteFamilies()].map(([family, names]) => `<h4 class="uikit-token-title">${family}</h4><div class="uikit-swatches uikit-swatches--dense">${names.map(swatch).join('')}</div>`).join(''))
        }
      ]
    },
    {
      id: 'token-type',
      title: 'Tipografia',
      reference: true,
      variants: [
        {
          id: 'fonts', name: 'Famiglie e scala', surface: 'page',
          classes: ['--font-family-display', '--font-family-ui', '--font-family-serif'], source: 'styles/core/tokens.css',
          render: () => demo(`<p style="font-family:var(--font-family-display);font-size:var(--font-size-2xl)">Cinzel — Titolo display</p><p style="font-family:var(--font-family-ui)">Inter — Testo interfaccia, etichette e pulsanti</p><p style="font-family:var(--font-family-serif)">Georgia — Testo serif di lettura</p>${SIZES.map(([token, value]) => `<p style="font-size:var(${token})"><code>${token}</code> ${value} — Il drago dorme sul suo tesoro</p>`).join('')}`)
        }
      ]
    },
    {
      id: 'token-scale',
      title: 'Gerarchia tipografica',
      reference: true,
      variants: [
        {
          id: 'type-scale', name: 'Scala di riferimento (px)', surface: 'page',
          classes: ['--text-*'], source: 'styles/core/tokens.css',
          render: () => demo(TYPE_SCALE.map(([token, label]) => `<p style="margin:4px 0;font-size:var(${token});font-variant-numeric:tabular-nums"><code>${token}</code> ${label}</p>`).join(''))
        }
      ]
    },
    {
      id: 'token-shape',
      title: 'Spaziature e raggi',
      reference: true,
      variants: [
        {
          id: 'space-radius', name: 'Scala spazi e raggi', surface: 'page',
          classes: ['--space-*', '--radius-*'], source: 'styles/core/tokens.css',
          render: () => demo(`<div class="uikit-row uikit-row--end">${SPACES.map((token) => `<span class="uikit-space"><i style="width:var(${token});height:var(${token})"></i><code>${token}</code></span>`).join('')}</div><div class="uikit-row uikit-row--end">${RADII.map((token) => `<span class="uikit-radius"><i style="border-radius:var(${token})"></i><code>${token}</code></span>`).join('')}</div>`)
        }
      ]
    }
  ]
};
