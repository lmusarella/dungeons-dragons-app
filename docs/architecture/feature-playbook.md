# Feature Architecture Playbook v0.1

## Obiettivo

Evolvere l'applicazione per feature verticali con responsabilita' esplicite,
senza una riscrittura completa e senza richiedere un framework.

## Struttura standard

```text
features/<feature>/
  index.js
  <feature>.route.js
  <feature>.controller.js
  <feature>.state.js
  <feature>.view.js
  constants.js
  application/
  domain/
  services/
```

Le feature piccole possono mantenere i file alla radice. Le cartelle si creano
solo quando contengono responsabilita' reali. Il Character Builder usa un
controller per il wizard e un solo modello per le regole pure. Il modello
riunisce incrementi di specie, punteggi e competenze anche oltre le 400 righe
per evitare di caricare il controller UI nel catalogo. Le costanti locali del
builder sono raccolte in `characterBuilder.constants.js`. Il catalogo D&D usa
la stessa convenzione, con una view per la schermata, una per il dettaglio
dei record e due repository per interrogazioni del catalogo e relazioni.

`itemAliases`, `spellReferences`, `library` e `startingEquipment` seguono la
stessa nomenclatura: `*.controller.js`, `*.view.js`, `*.model.js` e
`*.constants.js`. Le query vivono in `services/*.repository.js`; i service che
normalizzano i risultati usano `*.service.js`. I suffissi generici `Api.js` e
`Model.js` non sono usati nei domini migrati.

## Responsabilita'

- `route`: mount, context e cleanup della schermata.
- `controller`: traduce eventi UI in use case e aggiorna il view-model.
- `state`: stato locale serializzabile, senza DOM o chiamate remote.
- `view`: DOM, accessibilita' ed eventi; non conosce Supabase.
- `application`: casi d'uso e orchestrazione.
- `domain`: regole, normalizzazione e modelli puri.
- `services`: repository, mapper e dettagli Supabase.
- `constants.js` o `<argomento>.constants.js`: configurazioni, tabelle di valori ed etichette stabili del dominio. Le costanti con più domini consumatori vivono sotto `app/shared/constants`.
- `index.js`: unica API importabile da altre feature.

## Direzione delle dipendenze

```text
route -> controller -> application -> domain
             |             |
             v             v
            view          services
```

- Vietati nuovi import profondi tra feature.
- Supabase e nomi di tabelle/RPC vivono nel layer `services`.
- Il dominio non importa DOM, router, Supabase o componenti UI.
- Ogni risorsa globale registra una funzione di cleanup.

## Contratto lifecycle

```js
const mounted = await mountFeature(root, context);
mounted.destroy();
```

`destroy` chiude subscription, observer, timer, listener globali e richieste
annullabili. Il router dovra' invocarlo prima di sostituire la route.

## Input: feature charter

```yaml
name:
route:
owner:
actors: []
user_goals: []
entities: []
queries: []
commands: []
permissions: []
external_dependencies: []
local_state: []
global_state: []
failure_modes: []
lifecycle_resources: []
acceptance_criteria: []
```

## Input: use case

```yaml
id:
trigger:
input:
preconditions: []
output:
business_steps: []
side_effects: []
errors: []
cache_invalidation: []
events_emitted: []
tests: []
```

## Input: repository contract

```yaml
method:
data_source:
table_or_rpc:
request_dto:
response_dto:
domain_mapping:
rls_expectations:
pagination:
cache_policy:
error_mapping:
```

## Input: view contract

```yaml
input_view_model:
events_emitted: []
states: [loading, ready, empty, error]
permissions: []
accessibility: []
global_listeners: []
cleanup_required: []
```

## Guardrail iniziali

1. Nessun nuovo accesso Supabase fuori da repository o adapter infrastrutturali.
2. Nessun nuovo test che verifichi l'implementazione leggendo il sorgente.
3. Nessun listener globale senza cleanup.
4. Nessun nuovo file JavaScript oltre 400 righe senza una decisione documentata.
5. CSS di feature sotto una root class dedicata.
6. Le API pubbliche delle feature passano da `index.js`.

## Strategia di adozione

1. Aggiungere characterization test sul comportamento corrente.
2. Introdurre un seam mantenendo gli export esistenti.
3. Estrarre prima dominio e servizi, poi controller e view.
4. Migrare un use case alla volta.
5. Rimuovere il codice storico solo dopo test e build verdi.
6. Conservare una strategia di rollback per ogni slice.

La prima feature pilota e' `itemAliases`; `spellAliases` sara' il secondo caso
per verificare la riusabilita' dello standard.
