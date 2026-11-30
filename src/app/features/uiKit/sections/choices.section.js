import { demo, wirePickGroups } from '../uiKit.helpers.js';

const interactive = (markup, className = '') => {
  const host = demo(markup, className);
  wirePickGroups(host);
  return host;
};

export const choicesSection = {
  id: 'choices',
  icon: '◉',
  title: 'Scelte, toggle e tab',
  summary: 'Interruttori, checkbox, pillole, schede selezionabili, tab e navigazioni a passi. Click per provare lo stato attivo.',
  groups: [
    {
      id: 'choice-toggle',
      title: 'Interruttori e checkbox',
      variants: [
        {
          id: 'toggle-cb', name: 'Interruttore con testo (cb-toggle)', surface: 'page',
          usedIn: ['Creazione guidata › Filtra manuali'], classes: ['cb-toggle', 'cb-toggle__switch'], source: 'styles/shared/ui/choices.css',
          render: () => interactive('<div class="cb"><div data-uikit-pick="multi" data-uikit-class="is-on"><button type="button" class="cb-toggle is-on" role="switch" aria-checked="true"><span class="cb-toggle__switch" aria-hidden="true"></span><span class="cb-toggle__text"><strong>Filtra manuali concessi</strong><small>3 su 8 manuali attivi</small></span></button></div></div>')
        },
        {
          id: 'check-card', name: 'Checkbox a card (modifica PF massimi)', surface: 'modal',
          usedIn: ['Applica danno › opzioni aggiuntive'], classes: ['hp-action-editor__max-choice'], source: 'styles/shared/ui/choices.css',
          render: () => demo('<div class="hp-action-editor"><section class="hp-action-editor__selection-section"><div class="hp-action-editor__damage-options"><label class="hp-action-editor__max-choice"><input type="checkbox" name="change_hp_max"><span aria-hidden="true">◇</span><span><strong>Modifica PF massimi</strong><small>Imposta anche un nuovo valore massimo.</small></span><i aria-hidden="true">✓</i></label></div></section></div>')
        }
      ]
    },
    {
      id: 'choice-pills',
      title: 'Pillole e chip selezionabili',
      variants: [
        {
          id: 'pill-money', name: 'Motivi movimento (radio)', surface: 'modal',
          usedIn: ['Paga / Ricevi monete'], classes: ['money-reason-option', 'money-reason-picker__options'], source: 'styles/shared/ui/choices.css',
          render: () => demo('<fieldset class="money-reason-picker"><legend>Motivo</legend><div class="money-reason-picker__options" role="radiogroup"><label class="money-reason-option"><input type="radio" name="uikit-reason" checked><span>Ricompensa</span></label><label class="money-reason-option"><input type="radio" name="uikit-reason"><span>Bottino</span></label><label class="money-reason-option"><input type="radio" name="uikit-reason"><span>Vendita</span></label></div></fieldset>')
        }
      ]
    },
    {
      id: 'choice-cards',
      title: 'Schede di scelta (radio / checkbox grandi)',
      variants: [
        {
          id: 'choice-hp', name: 'Destinazione cura (hp-action-editor__choice)', surface: 'modal',
          usedIn: ['Recupera punti ferita'], classes: ['hp-action-editor__choice', 'hp-action-editor__choices'], source: 'styles/shared/ui/choices.css',
          render: () => demo('<div class="hp-action-editor"><section class="hp-action-editor__selection-section"><div class="hp-action-editor__choices"><label class="hp-action-editor__choice"><input type="radio" name="uikit-heal" value="hp" checked><span aria-hidden="true">♥</span><strong>Punti ferita</strong><small>Recupera PF fino al massimo.</small><i aria-hidden="true">✓</i></label><label class="hp-action-editor__choice"><input type="radio" name="uikit-heal" value="temp"><span aria-hidden="true">◇</span><strong>PF temporanei</strong><small>Aggiunge protezione temporanea.</small><i aria-hidden="true">✓</i></label></div></section></div>')
        },
        {
          id: 'choice-cb-rule', name: 'Versione regole (cb-rule)', surface: 'page',
          usedIn: ['Creazione guidata › Regole'], classes: ['cb-rule', 'cb-choices'], source: 'styles/shared/ui/choices.css',
          render: () => interactive('<div class="cb"><div class="cb-choices" data-uikit-pick="single" data-uikit-class="is-selected"><button type="button" class="cb-rule is-selected" aria-pressed="true"><span class="cb-rule__check" aria-hidden="true">✓</span><span class="cb-rule__edition">D&amp;D</span><strong>2014</strong><small>Selezionata</small></button><button type="button" class="cb-rule" aria-pressed="false"><span class="cb-rule__check" aria-hidden="true">✓</span><span class="cb-rule__edition">D&amp;D</span><strong>2024</strong><small>Seleziona</small></button></div></div>')
        },
        {
          id: 'choice-cb-tile', name: 'Tile manuale (cb-tile)', surface: 'page',
          usedIn: ['Creazione guidata › Manuali concessi'], classes: ['cb-tile', 'cb-manuals__grid'], source: 'styles/shared/ui/choices.css',
          render: () => demo('<div class="cb"><div class="cb-manuals__grid"><label class="cb-tile is-on"><input type="checkbox" checked><span class="cb-tile__check" aria-hidden="true">✓</span><span class="cb-tile__text"><strong>Player’s Handbook</strong><small>PHB · 42 contenuti</small></span></label><label class="cb-tile"><input type="checkbox"><span class="cb-tile__check" aria-hidden="true">✓</span><span class="cb-tile__text"><strong>Xanathar’s Guide</strong><small>XGE · 18 contenuti</small></span></label></div></div>')
        }
      ]
    },
    {
      id: 'choice-tabs',
      title: 'Tab e segmentati',
      variants: [
        {
          id: 'tabs-catalog', name: 'Tab dentro i dettagli (catalog-tabs)', surface: 'modal',
          usedIn: ['Dettaglio incantesimo / oggetto', 'Shortcut inventario'], classes: ['catalog-tabs', 'shortcut-view-tabs'], source: 'styles/shared/ui/choices.css',
          render: () => interactive('<div class="sheet-detail uikit-ctx-sheet"><div class="catalog-tabs shortcut-view-tabs" role="tablist" data-uikit-pick="single" data-uikit-class="is-active"><button type="button" role="tab" aria-selected="true" class="is-active">Oggetti</button><button type="button" role="tab" aria-selected="false">Monete</button><button type="button" role="tab" aria-selected="false">Storico</button></div></div>')
        }
      ]
    },
    {
      id: 'choice-steps',
      title: 'Navigazione a passi e laterale',
      variants: [
        {
          id: 'steps-builder', name: 'Passi creazione guidata (cb__steps)', surface: 'page',
          usedIn: ['Creazione guidata'], classes: ['cb__steps'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => demo('<div class="cb"><nav class="cb__steps"><button type="button" class="is-done"><b>1</b><span>Regole</span></button><button type="button" class="is-active"><b>2</b><span>Classe</span></button><button type="button" disabled><b>3</b><span>Specie</span></button><button type="button" disabled><b>4</b><span>Punteggi</span></button></nav></div>')
        },
        {
          id: 'steps-editor', name: 'Passi Modifica personaggio', surface: 'modal',
          usedIn: ['Modifica personaggio', 'Modifica famiglio'], classes: ['character-edit-stepper-nav', 'character-edit-stepper-button'], source: 'characterEditor/characterEditor.wizard.view.js',
          render: () => demo('<div class="modal-card--character-editor uikit-ctx-editor"><div class="character-edit-form character-edit-form--guided"><div class="character-edit-stepper"><ol class="character-edit-stepper-nav"><li><button type="button" class="character-edit-stepper-button is-complete"><span class="step-index">1</span><span class="character-edit-stepper-label"><span class="character-edit-stepper-title">Identità</span></span></button></li><li><button type="button" class="character-edit-stepper-button is-active"><span class="step-index">2</span><span class="character-edit-stepper-label"><span class="character-edit-stepper-title">Statistiche</span></span></button></li><li><button type="button" class="character-edit-stepper-button"><span class="step-index">3</span><span class="character-edit-stepper-label"><span class="character-edit-stepper-title">Competenze</span></span></button></li></ol></div></div></div>')
        },
        {
          id: 'nav-catalog', name: 'Menu laterale catalogo', surface: 'page',
          usedIn: ['Catalogo D&D'], classes: ['dnd-catalog-nav'], source: 'dndCatalog/dndCatalog.view.js',
          render: () => interactive('<div class="dnd-catalog-layout"><aside class="dnd-catalog-nav"><section><h2>Personaggio</h2><div data-uikit-pick="single"><button type="button" class="is-active"><span>♜</span><strong>Classi</strong></button><button type="button"><span>♞</span><strong>Specie</strong></button><button type="button"><span>✦</span><strong>Talenti</strong></button></div></section></aside></div>')
        },
        {
          id: 'pagination', name: 'Paginazione', surface: 'page',
          usedIn: ['Libreria', 'Catalogo D&D'], classes: ['library-pagination', 'dnd-catalog-pagination'], source: 'library/library.view.js › renderPagination',
          render: () => demo('<div class="library-view"><div class="library-pagination"><button type="button" disabled>← Precedente</button><span>Pagina 1 di 5</span><button type="button">Successiva →</button></div></div><div class="dnd-catalog-layout"><nav class="dnd-catalog-pagination"><button type="button" disabled>←</button><span>Pagina 1 di 5</span><button type="button">→</button></nav></div>')
        }
      ]
    }
  ]
};
