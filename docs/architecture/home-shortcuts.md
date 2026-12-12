# Architettura shortcut della home

La home del personaggio compone le shortcut, ma non ne possiede più configurazione e flussi operativi.

## Shortcut laterali

Ogni dominio vive in `src/app/features/home/shortcuts/<dominio>`:

- `attacks`: registry, view e un controller unico per tiri, configuratore, range, play card e calcoli di dominio.
- `spells`: registry, view con play card, controller di lancio, gestione slot, modello con mapping, danni, scuole e sorgenti, più i flussi autonomi di picker e preparazione.
- `savingThrows`: registry, view, modello delle opzioni di tiro, controller dei TS ordinari e gestione dei TS contro morte.
- `resources`: registry, view con play card, resolver, sincronizzazione catalogo e modali con i fatti della risorsa; il controller gestisce creazione, uso, recupero, figli, costo variabile, dettagli e tabelle di tiro.
- `inventory`: registry, controller, viste, modali, cataloghi, utility e repository. Contiene i sottodomini `equipment` (picker e mannequin 3D) e `wallet` (saldo, movimenti e persistenza monetaria).
- `familiars`: registry, controller, modello e repository del foglio compagno.
- `journal`: registry, controller e repository del diario.
- `skills`: registry e view dei tiri abilità ordinari e speciali; i tiri personalizzati non costituiscono un dominio separato.
- `shared`: infrastruttura UI comune, loader, tab, filtri dei cataloghi, editor rapido dei tiri, tempi d'azione e asset di presentazione condivisi.
- `shortcuts.view.js`: compone esclusivamente le sorgenti delle shortcut; non contiene logica di dominio.
- `registry.js`: ordine e catalogo completo delle shortcut.

## Footer globale

Il footer è parte della shell (`core/shell/footer.constants.js` e `footer.view.js`) ed è visibile su ogni route autenticata, con lo stesso header compatto (stili in `styles/core/appChrome.css`). Le azioni sono: dadi, riposo, trova oggetto, compendio e cerca dungeon. Fuori dalla home le azioni che dipendono dalla scheda navigano alla home e vengono completate al termine del rendering (`runPendingFooterAction`).

Gli handler vivono in `src/app/features/home/footerShortcuts/<dominio>`:

- `dice`: configurazione e apertura dei tiri.
- `rest`: riposo breve/lungo, maestrie, dadi vita e preparazione incantesimi.
- `loot`: inserimento rapido da catalogo o manuale.
- `footerShortcuts.controller.js`: orchestratore condiviso delle azioni del footer.

Compendio e Cerca Dungeon sono shortcut modali (`shortcuts/compendium`, `shortcuts/dungeon`) montate come le altre dal layout della home, così come le Monete (`mountWalletShortcut` in `shortcuts/inventory`). Il flusso paga/ricevi permette di associare oggetti al movimento (acquisto dal catalogo, vendita dall'inventario) tramite `inventory/wallet/moneyTrade.*`.

## Regola di estensione

Una nuova shortcut deve avere un proprio folder, esportare una definizione stabile da `index.js`, collocare il markup in `<dominio>.view.js`, gli handler in `<dominio>.controller.js` e registrarsi nel registry corretto. Modelli e costanti di dominio usano rispettivamente `<dominio>.model.js` e `<dominio>.constants.js`; picker, repository e utility specifiche restano nello stesso dominio con nomi che ne dichiarano la responsabilità. `home/displayCharacter/displayCharacter.controller.js` può comporre la vista, iniettare dipendenze e coordinare il refresh, ma non deve incorporare il flusso operativo della shortcut. `home/displayCharacter/displayCharacter.view.js` compone la scheda centrale e le sezioni generali del personaggio. Le costanti della Home, dei suoi flussi e dei repository sono in `home/home.constants.js`.

I domini migrati non mantengono copie o facade `*Api.js`: `index.js` riesporta direttamente i contratti pubblici del controller o del repository, mentre gli import interni puntano al modulo proprietario. Gli import applicativi e i test devono usare l'entrypoint quando consumano il dominio e il modulo interno soltanto quando verificano una responsabilità specifica.

Le utility condivise tra più shortcut vivono in `home/shortcuts/shared`; una utility usata da un solo dominio confluisce nel relativo controller, modello o view. Non si crea un file per una singola costante, una mera riesportazione, una play card isolata o pochi helper privati. I controller complessi possono essere suddivisi per flusso operativo (per esempio picker, preparazione, equipaggiamento, sincronizzazione o modali) soltanto quando il modulo risultante mantiene una responsabilità autonoma.

Le utility realmente trasversali ai domini vivono in `src/app/shared/<ambito>`:

- `shared/modal`: composizione dei campi dei form, validazione dei wizard, azioni di gestione e presenter dei dettagli inline (`sheetDetail`).
- `shared/utils`: calcoli del personaggio, formule delle risorse e risoluzione delle meccaniche del catalogo.
- `shared/constants`: costanti del personaggio condivise da home, builder e shortcut.

La selezione del personaggio è un dominio autonomo in `src/app/features/characterSelection`. La sincronizzazione delle risorse del catalogo appartiene invece a `home/shortcuts/resources`, perché coordina catalogo, risorse e persistenza del personaggio e non il processo di creazione guidata.
La Home compone la scheda in `displayCharacter/`. Il drawer condiviso per creazione manuale e modifica è in `features/characterEditor/`. Il layout della scheda resta in `displayCharacter/layout/` perché conosce i pannelli e il footer della Home. La gesture di aggiornamento è riutilizzabile tramite `shared/ui/pullToRefresh.js`.

Le operazioni trasversali della scheda hanno controller espliciti in `displayCharacter/`: persistenza del personaggio, forma selvatica e modificatori dei tiri. Le modali generali della scheda vivono in `home/modals/<dominio>/`, con controller per lifecycle e binding e view per la costruzione dei contenuti. La Home non usa cartelle generiche `flows` o file generici `data.js`.
