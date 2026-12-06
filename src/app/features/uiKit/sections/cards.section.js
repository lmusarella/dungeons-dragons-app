import { itemCard, spellCard } from '../../library/library.view.js';
import { renderWalletSummary } from '../../home/shortcuts/inventory/wallet/wallet.view.js';
import { SAMPLE_WALLET, demo } from '../uiKit.helpers.js';

const SAMPLE_SPELL = { id: 'uikit-spell', name: 'Fulmine', level: 3, school: 'Evocazione', caster_classes: ['Mago', 'Stregone'], concentration: false, ritual: false, rules_version: '2024' };
const SAMPLE_ITEM = { id: 'uikit-item', name: 'Spada lunga +1', category: 'weapon', is_magic: true };
export const cardsSection = {
  id: 'cards',
  icon: '▤',
  title: 'Card e superfici',
  summary: 'Le card con cui l\'app mostra personaggi, statistiche, incantesimi, oggetti e contenuti del catalogo. Ogni pagina ne ha una famiglia propria.',
  groups: [
    {
      id: 'card-surfaces',
      title: 'Superfici generiche',
      variants: [
        {
          id: 'surface-card', name: 'card / ui-card / ui-surface', surface: 'page',
          usedIn: ['Pannelli scheda', 'Login', 'Libreria'], classes: ['card', 'ui-card', 'ui-surface', 'ui-surface--muted', 'ui-surface--accent'], source: 'styles/shared/surfaces.css',
          render: () => demo('<div class="uikit-row uikit-row--stretch"><div class="ui-card ui-surface"><p>ui-card ui-surface</p></div><div class="ui-card ui-surface ui-surface--muted"><p>--muted</p></div><div class="ui-card ui-surface ui-surface--accent"><p>--accent</p></div></div>')
        }
      ]
    },
    {
      id: 'card-stats',
      title: 'Statistiche e tiri',
      variants: [
        {
          id: 'stat-wallet', name: 'Card moneta (wallet-card)', surface: 'page',
          usedIn: ['Inventario › Monete'], classes: ['stat-card', 'wallet-card', 'coin-avatar'], source: 'styles/shared/ui/cards.css',
          render: () => renderWalletSummary(SAMPLE_WALLET)
        }
      ]
    },
    {
      id: 'card-dashboard',
      title: 'Dashboard operative',
      summary: 'Sintesi compatte per risorse e progressi, progettate per uso touch su tablet.',
      variants: [
        {
          id: 'dashboard-resource', name: 'Risorsa rapida', surface: 'page',
          usedIn: ['Home personaggio moderna'], classes: ['ui-resource-summary', 'ui-progress'], source: 'styles/shared/ui/cards.css',
          render: () => demo('<div class="uikit-row uikit-row--stretch"><article class="ui-resource-summary"><span class="ui-resource-summary__icon" aria-hidden="true">◆</span><span class="ui-resource-summary__copy"><strong>Azione Impetuosa</strong><small>Riposo breve</small></span><span class="ui-resource-summary__value"><strong>1</strong><small>/2</small></span><progress class="ui-progress" aria-label="Disponibilità Azione Impetuosa" max="2" value="1">1 su 2</progress></article><article class="ui-resource-summary"><span class="ui-resource-summary__icon" aria-hidden="true">◆</span><span class="ui-resource-summary__copy"><strong>Rune</strong><small>Riposo lungo</small></span><span class="ui-resource-summary__value"><strong>3</strong><small>/3</small></span><progress class="ui-progress" aria-label="Disponibilità Rune" max="3" value="3">3 su 3</progress></article></div>')
        }
      ]
    },
    {
      id: 'card-content',
      title: 'Contenuti: incantesimi, oggetti, catalogo',
      variants: [
        {
          id: 'content-library-spell', name: 'Card incantesimo (libreria)', surface: 'page',
          usedIn: ['Libreria › Incantesimi'], classes: ['library-entry-card', 'library-spell-card', 'play-card--spell'], source: 'styles/shared/ui/cards.css',
          render: () => demo(`<div class="library-view"><div class="library-results-grid library-card-grid">${spellCard(SAMPLE_SPELL)}${spellCard({ ...SAMPLE_SPELL, id: 'uikit-spell-2', name: 'Charme su persone', level: 1, school: 'Ammaliamento', concentration: true })}</div></div>`)
        },
        {
          id: 'content-library-item', name: 'Card oggetto (libreria)', surface: 'page',
          usedIn: ['Libreria › Oggetti'], classes: ['library-entry-card', 'library-item-card'], source: 'styles/shared/ui/cards.css',
          render: () => demo(`<div class="library-view"><div class="library-results-grid library-card-grid">${itemCard(SAMPLE_ITEM)}${itemCard({ ...SAMPLE_ITEM, id: 'uikit-item-2', name: 'Corda di canapa', category: 'gear', is_magic: false })}</div></div>`)
        },
        {
          id: 'content-builder', name: 'Card creazione guidata (cb-card)', surface: 'page',
          usedIn: ['Creazione guidata › classe, specie, background'], classes: ['cb-card', 'cb-grid', 'cb-card__info'], source: 'styles/shared/ui/cards.css',
          render: () => {
            const host = demo('<div class="cb"><div class="cb-grid"><div class="cb-card-wrap"><button type="button" class="cb-card is-selected"><span class="cb-card__media"><b aria-hidden="true">D</b></span><span class="cb-card__body"><strong>Druido</strong><small>Player’s Handbook</small><em>Custode della natura che attinge al potere primordiale.</em></span></button><button type="button" class="cb-card__info" aria-label="Dettaglio">i</button></div><div class="cb-card-wrap"><button type="button" class="cb-card"><span class="cb-card__media"><b aria-hidden="true">M</b></span><span class="cb-card__body"><strong>Mago</strong><small>Player’s Handbook</small><em>Studioso di arti arcane.</em></span></button><button type="button" class="cb-card__info" aria-label="Dettaglio">i</button></div></div></div>');
            host.querySelector('.cb-grid').addEventListener('click', (event) => {
              const clicked = event.target.closest('.cb-card');
              if (!clicked) return;
              host.querySelectorAll('.cb-card').forEach((node) => node.classList.toggle('is-selected', node === clicked));
            });
            return host;
          }
        },
        {
          id: 'content-picker', name: 'Card selettore oggetti', surface: 'modal',
          usedIn: ['Selettore oggetti condivisi', 'Equipaggiamento iniziale'], classes: ['shared-item-picker__card', 'shared-item-picker__select'], source: 'styles/shared/ui/cards.css',
          render: () => {
            const host = demo('<div class="shared-item-picker__grid"><div class="shared-item-picker__category-group"><article class="shared-item-picker__card"><button class="shared-item-picker__detail" type="button"><span class="shared-item-picker__visual"><i aria-hidden="true">◇</i></span><span class="shared-item-picker__copy"><strong>Pozione di cura</strong><small>Consumabile · Magico</small></span><span class="shared-item-picker__open-hint" aria-hidden="true">›</span></button><footer class="shared-item-picker__footer"><button class="shared-item-picker__select" type="button" aria-pressed="false"><span aria-hidden="true">✓</span><strong>Seleziona</strong></button></footer></article></div></div>');
            host.querySelector('.shared-item-picker__select').addEventListener('click', (event) => {
              const button = event.currentTarget;
              const on = button.getAttribute('aria-pressed') !== 'true';
              button.setAttribute('aria-pressed', String(on));
              button.closest('.shared-item-picker__card').classList.toggle('is-selected', on);
            });
            return host;
          }
        }
      ]
    },
    {
      id: 'card-people',
      title: 'Personaggi e stanze',
      variants: [
        {
          id: 'people-character', name: 'Card personaggio (selezione)', surface: 'page',
          usedIn: ['Selezione personaggio'], classes: ['character-card', 'character-card-avatar', 'character-tag'], source: 'characterSelection/characterSelection.view.js',
          render: () => demo('<div class="character-select-view"><div class="character-card-grid"><button class="character-card is-active" type="button"><div class="character-card-avatar"><span>AL</span></div><div class="character-card-info"><span class="character-card-status">In uso</span><h3>Aria Lunargento</h3><div class="character-card-tags"><span class="character-tag">Livello 5</span><span class="character-tag">Druido</span><span class="character-tag">Elfo</span></div></div><span class="character-card-enter" aria-hidden="true">›</span></button><button class="character-card" type="button"><div class="character-card-avatar"><span>BB</span></div><div class="character-card-info"><span class="character-card-status">Apri scheda</span><h3>Borin Barbadura</h3><div class="character-card-tags"><span class="character-tag">Livello 3</span><span class="character-tag">Guerriero</span></div></div><span class="character-card-enter" aria-hidden="true">›</span></button></div></div>')
        },
        {
          id: 'people-room', name: 'Card stanza di gioco', surface: 'page',
          usedIn: ['Stanze di gioco'], classes: ['game-room-card', 'game-room-status', 'game-room-role'], source: 'gameRooms/gameRooms.view.js',
          render: () => demo('<div class="game-rooms-page"><div class="game-room-grid"><article class="game-room-card"><header><span class="game-room-role">Dungeon Master</span><span class="game-room-status game-room-status--active">Attiva</span></header><h3>La miniera perduta</h3><p>Campagna del giovedì sera.</p><dl><div><dt>Partecipanti</dt><dd>3/5</dd></div><div><dt>Master</dt><dd>Tu</dd></div></dl><button class="cb__primary game-room-card__open" type="button">Accedi alla stanza <span aria-hidden="true">→</span></button></article></div></div>')
        }
      ]
    }
  ]
};

