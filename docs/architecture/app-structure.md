# Struttura applicativa

`src/app` è il confine di tutto il codice applicativo. `src/main.js` resta un composition root minimale, mentre `src/styles` contiene esclusivamente la cascata CSS globale.

## Aree principali

- `core`: infrastruttura globale con una sola istanza o responsabilità applicativa (`database`, `router`, `session`, `state`, `shell`). Non contiene logica di dominio.
- `features`: domini funzionali autonomi. View, controller, API facade e repository specifici restano vicini alla feature che li possiede.
- `shared`: componenti riutilizzabili e indipendenti dalle route, inclusi `ui`, `modal`, `dice-roller`, `constants` e `utils`.
- `core/shell`: composizione visiva globale dell'app, header e menu. Può dipendere da `core` e `shared`, ma non deve contenere flussi di dominio.

Shell e header separano markup e composizione nei file `*.view.js`, mentre stato, binding e aggiornamenti DOM appartengono ai rispettivi `*.controller.js`. Le voci di navigazione sono raccolte in `header.constants.js`.

## Regole per i service

Un service o repository appartiene a `core` soltanto quando rappresenta infrastruttura globale. La connessione Supabase è quindi in `core/database`; i repository Supabase di inventario, catalogo, personaggio e altre feature restano invece nelle rispettive cartelle `services`.

Le feature possono dipendere da `core` e `shared`. `shared` non dovrebbe dipendere dalle feature; eventuali eccezioni esistenti vanno eliminate progressivamente estraendo contratti o funzioni realmente condivise.
