# Architettura shortcut della home

La home del personaggio compone le shortcut, ma non ne possiede più configurazione e flussi operativi.

## Shortcut laterali

Ogni dominio vive in `src/app/features/home/shortcuts/<dominio>`:

- `attacks`: registry, view, controller dei tiri, configuratore, range e utility di dominio per armi e colpi senz'armi.
- `spells`: registry, view, controller di preparazione/lancio, gestione slot, utility danni, modello di mapping, scuole, sorgenti e picker del catalogo condiviso.
- `savingThrows`: registry, view, modello delle opzioni di tiro, controller dei TS ordinari e gestione dei TS contro morte.
- `resources`: registry, view, resolver, sincronizzazione catalogo, fatti e modali delle risorse; il controller gestisce creazione, uso, recupero, figli, costo variabile, dettagli e tiri.
- `inventory`: registry, controller, viste, modali, cataloghi, utility e repository. Contiene i sottodomini `equipment` (picker e mannequin 3D) e `wallet` (saldo, movimenti e persistenza monetaria).
- `familiars`: registry, controller, API e repository del foglio compagno.
- `journal`: registry, controller, API e repository del diario.
- `skills`: registry e view dei tiri abilità ordinari e speciali; i tiri personalizzati non costituiscono un dominio separato.
- `shared`: infrastruttura UI comune, loader, tab, filtri dei cataloghi, editor rapido dei tiri, tempi d'azione e asset di presentazione condivisi.
- `shortcuts.view.js`: compone esclusivamente le sorgenti delle shortcut; non contiene logica di dominio.
- `registry.js`: ordine e catalogo completo delle shortcut.

## Shortcut del footer

Ogni dominio vive in `src/app/features/home/footerShortcuts/<dominio>`:

- `dice`: configurazione e apertura dei tiri.
- `rest`: riposo breve/lungo, maestrie, dadi vita e preparazione incantesimi.
- `wallet`: pagamenti e accrediti.
- `loot`: inserimento rapido da catalogo o manuale.
- `footerShortcuts.controller.js`: orchestratore condiviso degli eventi del footer e dei relativi refresh della home.
- `registry.js`: ordine delle azioni visualizzate nel footer.

## Regola di estensione

Una nuova shortcut deve avere un proprio folder, esportare una definizione stabile da `index.js`, collocare il markup in `<dominio>.view.js`, gli handler in `<dominio>.controller.js` e registrarsi nel registry corretto. Modello, picker e utility specifiche restano nello stesso dominio. `home/displayCharacter/displayCharacter.controller.js` può comporre la vista, iniettare dipendenze e coordinare il refresh, ma non deve incorporare il flusso operativo della shortcut. `home/displayCharacter/displayCharacter.view.js` compone la scheda centrale e le sezioni generali del personaggio. Le costanti della Home, dei suoi flussi e dei repository sono in `home/home.constants.js`.

I domini migrati non mantengono copie o facade nelle vecchie cartelle di feature: gli import applicativi e i test devono puntare all'entrypoint o ai moduli interni di `home/shortcuts/<dominio>`.

Le utility realmente trasversali ai domini vivono in `src/app/shared/<ambito>`:

- `shared/modal`: composizione dei campi dei form, validazione dei wizard, azioni di gestione e presenter dei dettagli inline (`sheetDetail`).
- `shared/utils`: calcoli del personaggio, formule delle risorse e risoluzione delle meccaniche del catalogo.
- `shared/constants`: costanti del personaggio condivise da home, builder e shortcut.

La selezione del personaggio è un dominio autonomo in `src/app/features/characterSelection`. La sincronizzazione delle risorse del catalogo appartiene invece a `home/shortcuts/resources`, perché coordina catalogo, risorse e persistenza del personaggio e non il processo di creazione guidata.
La Home compone la scheda in `displayCharacter/`. Il drawer condiviso per creazione manuale e modifica è in `features/characterEditor/`. Il layout della scheda resta in `displayCharacter/layout/` perché conosce i pannelli e il footer della Home. La gesture di aggiornamento è riutilizzabile tramite `shared/ui/pullToRefresh.js`.

Le operazioni trasversali della scheda hanno controller espliciti in `displayCharacter/`: persistenza del personaggio, forma selvatica e modificatori dei tiri. Le modali generali della scheda vivono in `home/modals/<dominio>/`, con controller per lifecycle e binding e view per la costruzione dei contenuti. La Home non usa cartelle generiche `flows` o file generici `data.js`.
