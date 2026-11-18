# Architettura shortcut della home

La home del personaggio compone le shortcut, ma non ne possiede più configurazione e flussi operativi.

## Shortcut laterali

Ogni dominio vive in `src/features/homeShortcuts/<dominio>`:

- `attacks`: registry, view, controller dei tiri, configuratore, range e utility di dominio per armi e colpi senz'armi.
- `spells`: registry, view, controller di preparazione/lancio, gestione slot, utility danni, modello di mapping, scuole, sorgenti e picker del catalogo condiviso.
- `savingThrows`: registry, view, modello delle opzioni di tiro, controller dei TS ordinari e gestione dei TS contro morte.
- `resources`: registry, view, resolver delle risorse del personaggio e controller completo per uso, recupero, figli, costo variabile, dettagli e tiri delle risorse.
- `inventory`: registry, controller, viste, modali, cataloghi, utility e repository. Contiene i sottodomini `equipment` (picker e mannequin 3D) e `wallet` (saldo, movimenti e persistenza monetaria).
- `familiars`: registry, controller, API e repository del foglio compagno.
- `journal`: registry, controller, API e repository del diario.
- `skills`: registry e view dei tiri abilità ordinari e speciali; i tiri personalizzati non costituiscono un dominio separato.
- `shared`: infrastruttura UI comune, loader, tab, tempi d'azione e asset di presentazione condivisi.
- `view.js`: compone esclusivamente le sorgenti delle shortcut; non contiene logica di dominio.
- `registry.js`: ordine e catalogo completo delle shortcut.

## Shortcut del footer

Ogni dominio vive in `src/features/homeFooterShortcuts/<dominio>`:

- `dice`: configurazione e apertura dei tiri.
- `rest`: riposo breve/lungo, maestrie, dadi vita e preparazione incantesimi.
- `wallet`: pagamenti e accrediti.
- `loot`: inserimento rapido da catalogo o manuale.
- `footerActions.js`: orchestratore condiviso degli eventi del footer e dei relativi refresh della home.
- `registry.js`: ordine delle azioni visualizzate nel footer.

## Regola di estensione

Una nuova shortcut deve avere un proprio folder, esportare una definizione stabile da `index.js`, collocare il markup in `view.js`, gli handler in `controller.js` o `actions.js` e registrarsi nel registry corretto. Modello, picker e utility specifiche restano nello stesso dominio. `character/home.js` può comporre la vista, iniettare dipendenze e coordinare il refresh, ma non deve incorporare il flusso operativo della shortcut. `character/home/sections.js` è riservato alla scheda centrale e alle sezioni generali del personaggio.

I domini migrati non mantengono copie o facade nelle vecchie cartelle di feature: gli import applicativi e i test devono puntare all'entrypoint o ai moduli interni di `homeShortcuts/<dominio>`.
