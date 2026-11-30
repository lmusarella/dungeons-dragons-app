import { buildSelect, buildTextarea, createInputField, createSelectField } from '../../../shared/ui/components.js';
import { demo, demoWith } from '../uiKit.helpers.js';

const VERSIONS = [{ value: '2014', label: 'D&D 2014' }, { value: '2024', label: 'D&D 2024' }];
const TEXT_FIELD_COMPONENT = ['ui-field', 'ui-field__label', 'ui-control'];
const TEXT_FIELD_STYLE = 'styles/shared/ui/textField.css';
const textFieldMeta = (contextClasses = []) => ({
  componentClasses: TEXT_FIELD_COMPONENT,
  contextClasses,
  componentSource: TEXT_FIELD_STYLE
});

const standardSelect = (label = 'Regole del personaggio') => {
  const field = document.createElement('label');
  field.className = 'field';
  field.innerHTML = `<span>${label}</span>`;
  field.append(buildSelect(VERSIONS, '2024'));
  return field;
};

const editorContext = (...nodes) => demoWith((host) => {
  host.innerHTML = '<div class="modal-card--character-editor uikit-ctx-editor"><div class="character-edit-form character-edit-form--guided"><div class="character-edit-grid"></div></div></div>';
  host.querySelector('.character-edit-grid').append(...nodes);
});

export const fieldsSection = {
  id: 'fields',
  icon: '▭',
  title: 'Campi di input',
  summary: 'Gli input testuali usano un unico componente UI; select, textarea e ricerca restano separati per le prossime decisioni.',
  groups: [
    {
      id: 'field-text',
      title: 'Campo di testo',
      description: 'Standard globale scelto dal form amministrativo del catalogo D&D.',
      variants: [
        {
          id: 'field-ui', name: 'Campo testuale standard', surface: 'modal',
          usedIn: ['Tutti gli input testuali'], ...textFieldMeta(),
          source: 'dndCatalog/dndCatalog.view.js › renderField',
          render: () => demo('<div class="dnd-catalog-form"><label class="ui-field"><span class="ui-field__label">Nome</span><input class="ui-control" name="name" value="Fulmine" placeholder="Nome"></label><label class="ui-field"><span class="ui-field__label">Fonte</span><input class="ui-control" name="source" value="PHB" placeholder="Manuale"></label></div>', 'uikit-demo--narrow')
        }
      ]
    },
    {
      id: 'field-select',
      title: 'Select',
      variants: [
        {
          id: 'select-standard', name: 'Select standard', surface: 'modal',
          usedIn: ['Modifica personaggio (regole)', 'Modifica oggetto', 'Cambio monete'], classes: ['field', 'ui-control'],
          source: 'shared/ui/fields/fieldFactory.js › createSelectField',
          render: () => demoWith((host) => host.append(createSelectField({ label: 'Regole del personaggio', options: VERSIONS, value: '2024' }), standardSelect('Select legacy (.field + buildSelect)')), 'uikit-demo--narrow')
        }
      ]
    },
    {
      id: 'field-search',
      title: 'Ricerca e filtri testuali',
      variants: [
        {
          id: 'search-catalog', name: 'Filtri catalogo D&D', surface: 'page',
          usedIn: ['Catalogo D&D'], classes: ['dnd-catalog-filters'], source: 'dndCatalog/dndCatalog.view.js',
          render: () => demo('<div class="dnd-catalog-filters"><label><span>Cerca</span><input type="search" placeholder="Cerca per nome…"></label><label><span>Versione</span><select><option>2014 e 2024</option></select></label></div>')
        },
        {
          id: 'search-library', name: 'Barra di ricerca libreria', surface: 'page',
          usedIn: ['Libreria incantesimi', 'Libreria oggetti'], classes: ['library-search-field', 'ui-control--search', 'library-reset-button'], source: 'library/library.view.js',
          render: () => demo('<div class="library-view"><div class="library-filter-panel library-filter-panel--refined"><div class="library-search-line"><label class="library-search-field"><span>Nome</span><input class="ui-control ui-control--search" type="search" placeholder="Cerca un incantesimo…"></label><button type="button" class="library-reset-button">↺ Azzera</button></div></div></div>')
        },
        {
          id: 'search-builder', name: 'Filtro creazione guidata', surface: 'page',
          usedIn: ['Creazione guidata › specie, classi'], classes: ['cb-filter'], source: 'characterBuilder/characterBuilder.view.js',
          render: () => demo('<div class="cb"><div class="cb-filters"><label class="cb-filter"><span>Cerca</span><input type="search" placeholder="Filtra per nome…"></label></div></div>')
        }
      ]
    },
    {
      id: 'field-textarea',
      title: 'Area di testo',
      variants: [
        {
          id: 'textarea-editor', name: 'Textarea editor guidato', surface: 'modal',
          usedIn: ['Tutte le aree di testo'], classes: ['ui-field', 'ui-field__label', 'ui-control', 'ui-textarea'], source: 'styles/shared/ui/formControls.css',
          render: () => editorContext(buildTextarea({ label: 'Descrizione background', name: 'desc', placeholder: 'Dettagli sul background…', value: '' }))
        }
      ]
    },
    {
      id: 'field-states',
      title: 'Stati e aiuti del campo',
      variants: [
        {
          id: 'state-help', name: 'Testo di aiuto', surface: 'modal',
          usedIn: ['Moduli con helpText'], classes: ['ui-field__help'], source: 'shared/ui/fields/fieldFactory.js',
          render: () => demoWith((host) => host.append(createInputField({ label: 'Valore base', name: 'v', value: '10', helpText: 'Il valore viene sommato al modificatore.' })), 'uikit-demo--narrow')
        },
        {
          id: 'state-disabled', name: 'Disabilitato / sola lettura', surface: 'modal',
          usedIn: ['Controvalore cambio monete', 'Campi bloccati'], classes: ['ui-control'], source: 'styles/shared/ui/textField.css',
          render: () => demoWith((host) => host.append(createInputField({ label: 'Disabilitato', name: 'a', value: 'Non modificabile', disabled: true }), createInputField({ label: 'Sola lettura', name: 'b', value: 'Solo visibile', readOnly: true })), 'uikit-demo--narrow')
        },
        {
          id: 'state-tooltip', name: 'Tooltip di aiuto (field-help)', surface: 'modal',
          usedIn: ['Campi con spiegazione'], classes: ['field-help'], source: 'styles/shared/forms.css',
          render: () => demo('<label class="field"><span>Bonus competenza <button type="button" class="field-help" data-tooltip="Si somma ai tiri in cui sei competente." aria-label="Aiuto">?</button></span><input type="number" value="3"></label>', 'uikit-demo--narrow')
        }
      ]
    }
  ]
};
