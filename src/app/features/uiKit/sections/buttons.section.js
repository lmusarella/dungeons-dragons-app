import { closeDrawer, openDrawer } from '../../../shared/ui/components.js';
import { buildAppMenu } from '../../../core/shell/header.controller.js';
import { actionButton, demo, demoWith } from '../uiKit.helpers.js';

const row = (markup) => demo(`<div class="uikit-row">${markup}</div>`);

export const buttonsSection = {
  id: 'buttons',
  icon: '▣',
  title: 'Pulsanti',
  summary: 'Pulsanti primari, secondari, icona, testo, azioni di pagina e voci di menu.',
  groups: [
    {
      id: 'button-actions',
      title: 'Azioni principali e secondarie',
      variants: [
        {
          id: 'btn-builder', name: 'Pulsanti creazione guidata (cb__)', surface: 'page',
          usedIn: ['Creazione guidata', 'Footer degli editor a passi'], classes: ['cb__primary', 'cb__ghost', 'ui-wizard-action'], source: 'styles/shared/ui/wizardStepper.css',
          render: () => demo('<div class="ui-wizard-actions"><button type="button" class="cb__ghost ui-wizard-action ui-wizard-action--back">Indietro</button><span class="ui-wizard-actions__progress">Passaggio 2 di 5</span><button type="button" class="cb__primary ui-wizard-action ui-wizard-action--next">Continua</button></div>')
        }
      ]
    },
    {
      id: 'button-icons',
      title: 'Pulsanti icona e azioni compatte',
      variants: [
        {
          id: 'icon-round', name: 'icon-button (tondo)', surface: 'page',
          usedIn: ['Intestazioni pannelli scheda', 'Header modali'], classes: ['icon-button', 'icon-button--add', 'icon-button--section-add', 'icon-button--swap'], source: 'styles/shared/controls.css',
          render: () => row('<button class="icon-button" type="button" aria-label="Sincronizza">⟳</button><button class="icon-button icon-button--add" type="button" aria-label="Aggiungi">+</button><button class="icon-button icon-button--add icon-button--section-add" type="button" aria-label="Aggiungi sezione">+</button><button class="icon-button icon-button--swap" type="button" aria-label="Scambia">⇄</button><button class="icon-button icon-button--danger" type="button" aria-label="Elimina">🗑</button>')
        }
      ]
    },
    {
      id: 'button-menu',
      title: 'Voci di menu e drawer',
      variants: [
        {
          id: 'menu-drawer', name: 'Menu principale (drawer)', surface: 'page',
          usedIn: ['Header › menu hamburger'], classes: ['menu-navigation', 'menu-item', 'menu-navigation__item'], source: 'core/shell/header.view.js › buildAppMenuView',
          notes: 'Apre il drawer reale con le voci di menu dell\'app.',
          render: () => demoWith((host) => host.append(actionButton('Apri il menu reale', () => openDrawer(buildAppMenu())), actionButton('Chiudi', closeDrawer, 'cb__ghost')))
        },
        {
          id: 'menu-items', name: 'Voci di menu inline', surface: 'page',
          usedIn: ['Menu principale'], classes: ['menu-item', 'menu-item--danger'], source: 'core/shell/header.view.js',
          render: () => demo('<div class="menu-list menu-navigation uikit-inline-menu"><nav class="menu-navigation__section"><span class="menu-navigation__section-title">Gestione</span><a class="menu-item menu-navigation__item is-active" href="#/ui-kit" aria-current="page"><span class="menu-navigation__item-icon" aria-hidden="true">♙</span><span class="menu-navigation__item-copy"><strong>Personaggi</strong><small>Seleziona o crea un personaggio</small></span><span class="menu-navigation__chevron" aria-hidden="true">›</span></a><a class="menu-item menu-navigation__item" href="#/ui-kit"><span class="menu-navigation__item-icon" aria-hidden="true">♜</span><span class="menu-navigation__item-copy"><strong>Catalogo D&amp;D</strong><small>Classi, specie, capacità</small></span><span class="menu-navigation__chevron" aria-hidden="true">›</span></a></nav><footer class="menu-navigation__footer"><button class="menu-item menu-item--danger menu-navigation__logout" type="button"><span class="menu-navigation__item-icon" aria-hidden="true">↪</span><span class="menu-navigation__item-copy"><strong>Esci</strong><small>Termina la sessione corrente</small></span></button></footer></div>')
        }
      ]
    }
  ]
};
