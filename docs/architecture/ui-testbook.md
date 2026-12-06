# Test book UI

Il test book documenta i componenti realmente presenti nell'app e, per i gruppi già decisi, mostra soltanto le varianti approvate. La rimozione di una variante richiede comunque la verifica dei consumer indicati nei metadati, delle classi costruite via JavaScript e dei domini non rappresentati nell'anteprima.

## Standard approvato

- ricerca e filtri testuali: barra di ricerca Library (`ui-search-field`, `ui-control--search`);
- input, select e textarea: contratti `ui-field`, `ui-control`, `ui-select` e `ui-textarea`;
- stepper numerico: `number-stepper` condiviso;
- scelte binarie e selezioni: `ui-choice-card`, `ui-choice-chip`, card PF massimi, motivi movimento, `hp-action-editor__choice`, `cb-rule` e `cb-tile`;
- tab: `catalog-tabs`;
- azioni principali e secondarie: `cb__primary` e `cb__ghost`;
- azioni solo icona: `icon-button` con modificatori di stato o dominio;
- card approvate: `wallet-card`, card Library spell/item, `cb-card` e card del selettore oggetti;
- caricamento: spinner globale/dialog e `library-context-loader`.

I contratti visuali risiedono in `styles/shared/ui/`. Le feature mantengono soltanto layout, dimensioni responsive e modificatori legati al proprio dominio.

## Modalità dei gruppi

- `single`: le varianti sono alternative intercambiabili; si sceglie uno standard.
- `multiple`: più varianti hanno un ruolo semantico valido; si selezionano quelle da mantenere.
- `reference`: il gruppo mostra contesti o componenti non confrontabili e non richiede una scelta.

La modalità è assegnata centralmente in `features/uiKit/sections/index.js`, insieme agli stylesheet necessari a ciascuna sezione. Le feature non pertinenti non vengono né scaricate né montate, così gli esempi sono meno esposti a override estranei e il test book non produce un unico bundle CSS inline. L'ordine dei fogli resta quello canonico dichiarato da `uiKit.styles.js`.

## Scelte salvate

Le scelte sono memorizzate in `localStorage` con uno schema versionato. Il formato precedente `{ variant }` rimane leggibile; i gruppi multipli usano `{ variants: [] }`. Il riepilogo esporta tutte le varianti mantenute e le eventuali note.

## Regole per le anteprime

1. Preferire le view e le factory reali al markup copiato nel test book.
2. Dichiarare sempre `usedIn`, `classes` e `source` quando applicabili.
3. Usare `reference` per contesti, stati e componenti semanticamente differenti.
4. Non raggruppare come alternative componenti con responsabilità diverse.
5. Aggiungere un test quando viene introdotta una nuova modalità, una nuova sezione o una migrazione dello storage.

## Limiti attuali

Il caricamento per sezione riduce le interferenze, ma le varianti della stessa sezione condividono ancora la cascata. Il dice roller resta intenzionalmente autonomo nel namespace `diceov-*`; non deve essere normalizzato tramite i contratti dei form applicativi. Le dashboard operative possono conservare modificatori di dimensione e layout, ma non ridefinire il componente base.

## Stato della migrazione

Aggiornamento del 30 novembre 2026:

- il test book conserva soltanto le varianti approvate nei gruppi decisi;
- input, select, textarea e ricerche vengono normalizzati anche nei contenuti di route e modali;
- le ricerche di Library, catalogo, builder, alias, diario, picker, equipaggiamento e game room usano il contratto condiviso;
- le view non usano più `primary`, `ghost-button`, `resource-cta-button`, `resource-action-button`, `resource-icon-button` o `transaction-action-button`;
- le azioni di danno e della game room compongono `icon-button` e conservano soltanto modificatori contestuali;
- le card Library obsolete sono state rimosse da `core/theme.css` e `shared/compendium.css`;
- i test di cascata proteggono l'ordine degli stylesheet condivisi; l'audit CSS non segnala selettori morti o dichiarazioni shadowed.

Restano attività trasversali non legate alla scelta delle varianti: sostituzione progressiva dei colori letterali con token, riduzione degli override contestuali ancora validi e verifica visiva manuale ai breakpoint principali.
## Componenti condivisi derivati dal Test Book

Il layout a navigazione verticale del Test Book è un componente condiviso: `ui-browser-layout`, `ui-browser-nav`, `ui-browser-nav__item` e `ui-browser-main` sono definiti in `styles/shared/ui/browserLayout.css`. Le feature possono aggiungere classi di dominio per contenuto e dimensioni, ma non devono duplicare la geometria della navigazione. Il Catalogo D&D è la prima schermata reale migrata su questo contratto.

Gli editor guidati condividono `ui-wizard-nav`, `ui-wizard-step`, `ui-wizard-actions` e `ui-wizard-action` da `styles/shared/ui/wizardStepper.css`: numerazione e pulsanti Indietro/Continua sono uniformi in ogni dominio. Le modali usano sempre `accent` per bordo, focus e azione primaria. I dettagli non legati a un form sono aperti tramite `openContentModal`, che riutilizza lo stesso header, body e footer di `openFormModal`.

Le opzioni booleane non usano più slider: `ui-choice-card` è la card binaria condivisa per editor, modali, login e overlay dadi. Lo stato selezionato usa esclusivamente il colore `accent` e mantiene una checkbox nativa accessibile. I pulsanti esterni dei footer modali condividono altezza, raggio, padding e larghezza minima; Annulla e Salva/Conferma hanno quindi lo stesso ingombro.

Le selezioni multiple compatte usano `ui-choice-chip`: la checkbox nativa resta disponibile a tastiera e screen reader, ma non è mai visibile. Gli editor non aggiungono icone decorative alle intestazioni delle sezioni e allineano titolo e descrizione sullo stesso asse.

Le dashboard tablet possono usare `ui-resource-summary` e `ui-progress` per mostrare disponibilità, massimo e recupero senza duplicare le card di gestione complete. La Home personaggio moderna è il primo consumer; le azioni restano nel pannello di dettaglio della risorsa.
