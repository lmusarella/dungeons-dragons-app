import { createToast } from '../../../shared/ui/components.js';
import { actionButton, demo, demoWith } from '../uiKit.helpers.js';

const TOASTS = [
  ['info', '✦', 'Nota', 'Informazione generica'],
  ['success', '✓', 'Fatto', 'Wallet aggiornato'],
  ['warning', '⚠', 'Avviso', 'Connessione instabile'],
  ['error', '!', 'Attenzione', 'Errore aggiornamento denaro']
];

const staticToast = ([type, icon, title, message]) => `<div class="toast toast-${type} visible" style="position:relative"><span class="toast__icon" aria-hidden="true">${icon}</span><span class="toast__content"><span class="toast__title">${title}</span><span class="toast__message">${message}</span></span></div>`;

export const feedbackSection = {
  id: 'feedback',
  icon: '✦',
  title: 'Feedback e stati',
  summary: 'Notifiche, caricamenti, stati vuoti, avvisi e badge.',
  groups: [
    {
      id: 'feedback-toast',
      title: 'Notifiche (toast)',
      variants: [
        {
          id: 'toast-live', name: 'Toast reali', surface: 'page',
          usedIn: ['Tutta l\'app'], classes: ['toast', 'toast-success', 'toast-error', 'toast-warning', 'toast-info'], source: 'shared/ui/components.js › createToast',
          render: () => demoWith((host) => {
            host.className = 'uikit-demo uikit-row';
            TOASTS.forEach(([type, , title, message]) => host.append(actionButton(`Toast ${title.toLowerCase()}`, () => createToast(message, type), 'ghost-button')));
          })
        },
        {
          id: 'toast-static', name: 'Toast affiancati', surface: 'page',
          usedIn: ['Confronto visivo dei quattro tipi'], classes: ['toast', 'toast__icon', 'toast__title', 'toast__message'], source: 'styles/shared/feedback.css',
          render: () => demo(`<div class="uikit-stack">${TOASTS.map(staticToast).join('')}</div>`)
        }
      ]
    },
    {
      id: 'feedback-loading',
      title: 'Caricamento e connessione',
      variants: [
        {
          id: 'loading-spinner', name: 'Spinner globale / dialog', surface: 'page',
          usedIn: ['Navigazione tra pagine', 'Salvataggi nei modali'], classes: ['app-loading-overlay', 'app-loading-spinner', 'app-loading-text'], source: 'styles/shared/feedback.css',
          render: () => demo('<div class="uikit-loader-frame"><div class="app-loading-overlay is-visible" style="position:relative;inset:auto;min-height:150px"><div class="app-loading-spinner" aria-hidden="true"></div><p class="app-loading-text">Caricamento in corso...</p></div></div>')
        },
        {
          id: 'loading-context', name: 'Loader di contesto libreria', surface: 'page',
          usedIn: ['Libreria (ricerche)'], classes: ['library-context-loader'], source: 'styles/shared/ui/loaders.css',
          render: () => demo('<div class="library-view"><div class="library-context-loader"><span aria-hidden="true"></span><strong>Ricerca incantesimi…</strong></div></div>')
        }
      ]
    },
    {
      id: 'feedback-empty',
      title: 'Stati vuoti e messaggi',
      variants: [
        {
          id: 'empty-select', name: 'Nessun personaggio', surface: 'page',
          usedIn: ['Selezione personaggio'], classes: ['character-select-empty'], source: 'characterSelection/characterSelection.view.js',
          render: () => demo('<div class="character-select-view"><div class="character-select-empty"><span aria-hidden="true">◇</span><div><strong>Nessun personaggio</strong><small>Crea il tuo primo personaggio per iniziare l’avventura.</small></div></div></div>')
        },
        {
          id: 'empty-room', name: 'Nessuna stanza', surface: 'page',
          usedIn: ['Stanze di gioco'], classes: ['game-room-empty'], source: 'gameRooms/gameRooms.view.js',
          render: () => demo('<div class="game-rooms-page"><div class="game-room-empty"><span aria-hidden="true">⌗</span><h3>Nessuna stanza disponibile</h3><p>Crea la tua prima sessione oppure usa il codice ricevuto dal Dungeon Master.</p></div></div>')
        },
        {
          id: 'empty-builder', name: 'Messaggi creazione guidata', surface: 'page',
          usedIn: ['Creazione guidata'], classes: ['cb-empty', 'cb-note', 'cb-warnings'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => demo('<div class="cb"><p class="cb-empty">Nessuna classe disponibile per questa versione.</p><p class="cb-note">Hai ancora 2 punti di aumento da assegnare.</p><ul class="cb-warnings"><li>Superato il budget di punti (27).</li></ul></div>')
        },
        {
          id: 'empty-muted', name: 'Testo attenuato / nessun elemento', surface: 'modal',
          usedIn: ['Elenchi vuoti in scheda'], classes: ['muted', 'dnd-catalog-no-relations'], source: 'styles/core/theme.css',
          render: () => demo('<p class="muted">Nessun dado vita disponibile o configurato.</p><div class="dnd-catalog-layout"><p class="dnd-catalog-no-relations">Nessuna abilità di classe collegata.</p></div>')
        }
      ]
    },
    {
      id: 'feedback-badges',
      title: 'Badge e stati di sola lettura',
      variants: [
        {
          id: 'badge-library', name: 'Badge catalogo', surface: 'page',
          usedIn: ['Libreria', 'Catalogo D&D'], classes: ['library-readonly-badge', 'dnd-catalog-admin', 'library-entry-card__edition'], source: 'library/library.view.js',
          render: () => demo('<div class="library-view"><div class="uikit-row"><span class="library-readonly-badge"><span aria-hidden="true">◈</span> Catalogo in consultazione</span><span class="dnd-catalog-admin">Modalità amministrazione</span><span class="library-entry-card__edition">2024</span><span class="library-entry-card__edition is-magic">Magico</span></div></div>')
        },
        {
          id: 'badge-room', name: 'Stato stanza', surface: 'page',
          usedIn: ['Stanze di gioco'], classes: ['game-room-status', 'game-room-role'], source: 'gameRooms/gameRooms.view.js',
          render: () => demo('<div class="game-rooms-page"><div class="uikit-row"><span class="game-room-role">Dungeon Master</span><span class="game-room-status game-room-status--active">Attiva</span><span class="game-room-status game-room-status--paused">In pausa</span></div></div>')
        }
      ]
    }
  ]
};
