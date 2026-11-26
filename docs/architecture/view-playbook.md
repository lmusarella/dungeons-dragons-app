# Playbook per view e controller

Le feature medio-grandi separano presentazione, binding, stato e accesso ai dati. La struttura completa è facoltativa per componenti molto piccoli, ma diventa obbligatoria quando un file gestisce più flussi o ricrea numerosi listener.

```text
feature/
  index.js
  <dominio>.controller.js
  model.js
  <dominio>.view.js
  constants.js
  bindings.js
  services/
```

## Responsabilità

- `<dominio>.view.js`: riceve un view model e restituisce markup o nodi DOM. Non legge lo stato globale, non esegue query e non salva dati.
- `model.js`: contiene normalizzazioni, filtri, mapping e calcoli puri.
- `<dominio>.controller.js`: coordina use case, repository e aggiornamenti della view. Evita template HTML estesi.
- `bindings.js`: traduce eventi DOM in comandi del controller, preferendo event delegation.
- `constants.js`: opzioni e configurazioni stabili del dominio. Valori calcolati da input e stato locale rimangono nel modulo che li usa.
- `services`: contiene I/O, Supabase e realtime.
- `index.js`: espone l’API pubblica stabile della feature.

## Primitive condivise

`shared/ui/rendering.js` espone:

- `renderInto`: applica un template a un contenitore;
- `delegate`: registra un singolo listener delegato;
- `createViewBindings`: raggruppa i binding e li rimuove tramite `AbortController`.

Il markup dinamico deve passare dalle utility di escaping già presenti. `innerHTML` è ammesso nelle view, ma non deve essere intrecciato con fetch, persistenza o mutazioni del dominio.

## Migrazione incrementale

Gli entrypoint esistenti restano facciate compatibili mentre i flussi vengono estratti. Il dominio `home/shortcuts/spells` applica il primo slice: `modals.js` è una facciata e drawer, dettaglio rapido e preparazione hanno controller indipendenti.
