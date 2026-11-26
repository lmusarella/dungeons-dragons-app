# UI Fields

Libreria locale per controlli di form riutilizzabili. Le nuove feature importano
da `src/app/shared/ui/fields/index.js`; gli import storici da `ui/components.js` restano
compatibili durante la migrazione.

## API

- `createInputField(options)` restituisce `<label class="field">...</label>`.
- `createTextareaField(options)` restituisce un field completo.
- `createSelectField({ options, ...attributes })` restituisce un field completo.
- `createSelectControl(options, value, attributes)` restituisce il solo `<select>`.

Opzioni comuni: `label`, `name`, `value`, `placeholder`, `required`, `disabled`,
`readOnly`, `autocomplete`, `inputMode`, `min`, `max`, `step`, `helpText`,
`fieldClass`, `className`, `ariaLabel`, `describedBy`.

## Regole

1. La libreria crea elementi e attributi; non apre modali e non salva dati.
2. Validazione di dominio e mapping dei payload restano nella feature.
3. Un nuovo tipo di field entra qui solo se viene usato da almeno due workflow.
4. Le varianti visive usano classi e token CSS, non stili inline.
