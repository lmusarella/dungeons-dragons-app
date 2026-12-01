import { demo } from '../uiKit.helpers.js';

const frame = (markup) => demo(`<div class="uikit-frame">${markup}</div>`);

export const layoutsSection = {
  id: 'layouts',
  icon: '▦',
  title: 'Intestazioni e layout di pagina',
  summary: 'Le “teste” delle pagine e le tabelle: ogni area dell\'app (home, catalogo, libreria, selezione, stanze, creazione guidata) usa una grafica diversa.',
  groups: [
    {
      id: 'layout-heroes',
      title: 'Intestazione di pagina',
      layout: 'wide',
      variants: [
        {
          id: 'hero-library', name: 'Libreria / Catalogo (library-hero)', surface: 'page',
          usedIn: ['Libreria', 'Catalogo D&D'], classes: ['library-shell', 'library-hero', 'library-hero--refined'], source: 'library/library.view.js',
          render: () => frame('<section class="auth-screen character-select-view library-view"><div class="card character-select-card library-shell library-shell--refined"><header class="character-select-header library-hero library-hero--refined"><div class="library-hero__copy"><span class="library-hero__icon" aria-hidden="true">☷</span><div><span class="library-hero__eyebrow">Compendio condiviso</span><h1 class="title-car-select">Archivio centralizzato</h1><p class="muted">Un solo posto per incantesimi e oggetti riutilizzabili in tutte le schede.</p></div></div><div class="library-hero__actions"><span class="library-readonly-badge"><span aria-hidden="true">◈</span> Catalogo in consultazione</span></div></header></div></section>')
        },
        {
          id: 'hero-select', name: 'Selezione personaggio (character-select-hero)', surface: 'page',
          usedIn: ['Selezione personaggio'], classes: ['character-select-hero', 'character-select-add'], source: 'characterSelection/characterSelection.view.js',
          render: () => frame('<section class="auth-screen character-select-view"><div class="character-select-experience"><header class="character-select-hero"><div class="character-select-hero__copy"><span class="character-select-header__eyebrow">Sala degli eroi</span><h1>Scegli il tuo personaggio</h1><p>Riprendi l’avventura da dove l’avevi lasciata.</p></div><div class="character-select-hero__actions"><span class="character-select-header__count"><strong>3</strong> personaggi</span><button class="character-select-add" type="button"><span aria-hidden="true">＋</span> Nuovo personaggio</button></div></header></div></section>')
        },
        {
          id: 'hero-rooms', name: 'Stanze di gioco (game-rooms-hero)', surface: 'page',
          usedIn: ['Stanze di gioco'], classes: ['game-rooms-hero', 'game-rooms-primary-actions'], source: 'gameRooms/gameRooms.view.js',
          render: () => frame('<section class="game-rooms-page"><header class="game-rooms-hero"><div><span class="eyebrow">Multiplayer</span><h1>Stanze di gioco</h1><p>Crea una sessione come Dungeon Master oppure raggiungi il tuo gruppo con un codice d’invito.</p></div><div class="game-rooms-primary-actions"><button class="cb__ghost" type="button">Entra in una stanza</button><button class="cb__primary" type="button">+ Crea stanza</button></div></header></section>')
        },
        {
          id: 'hero-builder', name: 'Creazione guidata (cb__header)', surface: 'page',
          usedIn: ['Creazione guidata'], classes: ['cb__header', 'cb__ghost'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => frame('<section class="cb"><header class="cb__header"><div><small>Creazione guidata</small><h1>Nuovo personaggio</h1></div><button type="button" class="cb__ghost">Annulla</button></header></section>')
        },
        {
          id: 'hero-sheet-section', name: 'Sezione scheda (character-sheet-section)', surface: 'page',
          usedIn: ['Scheda personaggio (home)'], classes: ['character-sheet-section', 'character-sheet-section__header'], source: 'home/displayCharacter/displayCharacter.view.js',
          render: () => frame('<section class="character-sheet-section"><header class="character-sheet-section__header"><div><strong>Caratteristiche</strong><small>Valori e modificatori principali</small></div></header></section>')
        },
        {
          id: 'hero-home-panel', name: 'Pannello shortcut (home-feature-panel)', surface: 'page',
          usedIn: ['Scheda › Incantesimi, Risorse'], classes: ['home-card', 'home-feature-panel', 'card-header', 'icon-button'], source: 'home/shortcuts/shortcuts.view.js',
          render: () => frame('<section class="card home-card home-section home-feature-panel home-feature-panel--resources"><header class="card-header"><div class="actions"><button class="icon-button" type="button" aria-label="Sincronizza">⟳</button><button class="icon-button icon-button--add" type="button" aria-label="Aggiungi">+</button></div></header><div class="home-scroll-body"><p class="muted">Contenuto del pannello</p></div></section>')
        }
      ]
    },
    {
      id: 'layout-filters',
      title: 'Pannello filtri',
      layout: 'wide',
      variants: [
        {
          id: 'filters-library', name: 'Filtri libreria (library-filter-panel)', surface: 'page',
          usedIn: ['Libreria incantesimi / oggetti'], classes: ['library-filter-panel', 'library-search-line', 'library-filter-strip'], source: 'library/library.view.js',
          render: () => frame('<section class="library-view"><div class="library-filter-panel library-filter-panel--refined library-filter-panel--shortcut"><div class="library-search-line"><label class="ui-field ui-search-field"><span class="ui-field__label">Nome</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca un incantesimo…"></label><label class="library-compact-select"><span>Scuola</span><select class="ui-control ui-control--search"><option>Tutte</option></select></label><button type="button" class="library-reset-button">↺ Azzera</button></div><div class="library-filter-strip"><span class="library-filter-strip__label">Livello</span><div class="library-level-pills"><button type="button" aria-pressed="false">Trucchetti</button><button type="button" aria-pressed="false">1°</button><button type="button" aria-pressed="false">2°</button></div></div></div></section>')
        },
        {
          id: 'filters-catalog', name: 'Filtri catalogo (dnd-catalog-filters)', surface: 'page',
          usedIn: ['Catalogo D&D'], classes: ['dnd-catalog-filters', 'dnd-catalog-section-header'], source: 'dndCatalog/dndCatalog.view.js',
          render: () => frame('<div class="dnd-catalog-layout"><main class="dnd-catalog-main"><header class="dnd-catalog-section-header"><div><small>Personaggio</small><h2>Classi</h2><p>Le classi giocabili 2014 e 2024.</p></div><button type="button" class="cb__primary">＋ Nuovo</button></header><div class="dnd-catalog-filters"><label class="ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca per nome…"></label><label class="ui-field"><span class="ui-field__label">Versione</span><select class="ui-control ui-select"><option>2014 e 2024</option></select></label></div></main></div>')
        },
        {
          id: 'filters-builder', name: 'Filtri creazione guidata (cb-filters)', surface: 'page',
          usedIn: ['Creazione guidata'], classes: ['cb-filters', 'cb-filter'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => frame('<div class="cb"><div class="cb-intro"><h2>Scegli la specie</h2></div><div class="cb-filters"><label class="cb-filter ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" placeholder="Filtra per nome…"></label><label class="cb-filter"><span>Taglia</span><select><option>Tutte</option></select></label></div></div>')
        }
      ]
    },
    {
      id: 'layout-tables',
      title: 'Tabelle',
      layout: 'wide',
      variants: [
        {
          id: 'table-ui', name: 'Tabella condivisa (ui-table)', surface: 'page',
          usedIn: ['Tabelle di scheda', 'Armi'], classes: ['ui-table-wrap', 'ui-table', 'ui-table__number'], source: 'styles/shared/tables.css',
          render: () => demo('<div class="ui-table-wrap"><table class="ui-table"><thead><tr><th>Arma</th><th>Danno</th><th>Peso</th></tr></thead><tbody><tr><th>Spada lunga</th><td>1d8</td><td class="ui-table__number">1,5 kg</td></tr><tr><th>Arco corto</th><td>1d6</td><td class="ui-table__number">1 kg</td></tr></tbody></table></div>')
        },
        {
          id: 'table-catalog', name: 'Tabella progressione classe', surface: 'page',
          usedIn: ['Catalogo D&D › Classi'], classes: ['ui-table--sticky', 'ui-table--centered', 'ui-table--striped', 'dnd-class-progression-table'], source: 'dndCatalog/dndCatalog.view.js › renderClassTables',
          render: () => demo('<div class="dnd-catalog-layout"><section class="dnd-class-progression-table"><header><h4>Slot incantesimo</h4><small>3 livelli</small></header><div><table class="ui-table ui-table--sticky ui-table--centered ui-table--striped"><thead><tr><th>Livello</th><th>1°</th><th>2°</th></tr></thead><tbody><tr><th>1</th><td>2</td><td>—</td></tr><tr><th>2</th><td>3</td><td>—</td></tr><tr><th>3</th><td>4</td><td>2</td></tr></tbody></table></div></section></div>')
        },
        {
          id: 'table-builder', name: 'Tabella punteggi (cb-table)', surface: 'page',
          usedIn: ['Creazione guidata › Punteggi'], classes: ['cb-table', 'ui-table', 'cb-table-wrap'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => demo('<div class="cb"><div class="cb-table-wrap"><table class="cb-table ui-table ui-table--centered"><thead><tr><th>Caratteristica</th><th>Base</th><th>Totale</th></tr></thead><tbody><tr><th>Forza</th><td>10</td><td><strong class="cb-total">10</strong> <small>+0</small></td></tr><tr><th>Destrezza</th><td>14</td><td><strong class="cb-total">14</strong> <small>+2</small></td></tr></tbody></table></div></div>')
        }
      ]
    }
  ]
};
