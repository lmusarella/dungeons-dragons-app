# Test book UI

Il test book confronta le varianti realmente presenti nell'app prima di una migrazione del design system. Non autorizza da solo la rimozione di CSS: una variante può essere eliminata soltanto dopo aver verificato i consumer indicati nei metadati e i domini non ancora coperti.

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

Il caricamento per sezione riduce le interferenze, ma le varianti della stessa sezione condividono ancora la cascata. I domini complessi non ancora rappresentati — tra cui dice roller, preparazione incantesimi, picker condivisi, equipaggiamento e dashboard operative — devono essere aggiunti prima di rimuovere il relativo CSS.
