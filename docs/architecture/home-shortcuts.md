# Architettura shortcut della home

La home del personaggio compone le shortcut, ma non ne possiede più configurazione e flussi operativi.

## Shortcut laterali

Ogni dominio vive in `src/features/homeShortcuts/<dominio>`:

- `attacks`: registry, controller dei tiri, configuratore, range e utility di dominio per armi e colpi senz'armi.
- `spells`: registry, controller di preparazione/lancio, gestione slot, utility danni, modello di mapping, scuole, sorgenti e picker del catalogo condiviso.
- `equipment`: registry, picker degli oggetti e mannequin 3D. I vecchi moduli sotto `character/home` sono soltanto facade temporanee senza logica.
- `savingThrows`: registry, modello delle opzioni di tiro, controller dei TS ordinari e gestione dei TS contro morte.
- `resources`: registry e controller completo per uso, recupero, figli, costo variabile, dettagli e tiri delle risorse.
- `inventory`: registry, controller, viste, modali, cataloghi, utility e repository. L'intero dominio vive nella shortcut.
- `familiars`: registry, controller, API e repository del foglio compagno.
- `journal`: registry, controller, API e repository del diario.
- `skills`: descrizione del pannello esistente, da migrare in una slice successiva.
- `shared`: infrastruttura UI comune, loader e tab accessibili.
- `registry.js`: ordine e catalogo completo delle shortcut.

## Shortcut del footer

Ogni dominio vive in `src/features/homeFooterShortcuts/<dominio>`:

- `dice`: configurazione e apertura dei tiri.
- `rest`: riposo breve/lungo, maestrie, dadi vita e preparazione incantesimi.
- `wallet`: pagamenti e accrediti.
- `loot`: inserimento rapido da catalogo o manuale.
- `registry.js`: ordine delle azioni visualizzate nel footer.

## Regola di estensione

Una nuova shortcut deve avere un proprio folder, esportare una definizione stabile da `index.js`, collocare gli handler in `controller.js` o `actions.js` e registrarsi nel registry corretto. Modello, picker e utility specifiche restano nello stesso dominio. `character/home.js` può comporre la vista, iniettare dipendenze e coordinare il refresh, ma non deve incorporare il flusso operativo della shortcut.

I domini migrati non mantengono copie o facade nelle vecchie cartelle di feature: gli import applicativi e i test devono puntare all'entrypoint o ai moduli interni di `homeShortcuts/<dominio>`.
