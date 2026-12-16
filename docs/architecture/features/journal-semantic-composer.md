# Diario: costruttore semantico

## Scopo

L’annotazione guidata usa una sola modale shortcut e costruisce uno o più eventi senza imporre un wizard lineare. La UI è divisa in categorie, azioni e dettagli facoltativi; l’anteprima resta sempre visibile.

## Responsabilità

- `domain/journalSemantic.model.js` contiene i registri dichiarativi di categorie, azioni, slot e connettori. Qui vivono anche il renderer italiano deterministico e l’estrazione dei riferimenti alle entità.
- `journalComposer.controller.js` gestisce lo stato temporaneo della modale, suggerimenti dal Context Registry, eventi concatenati, testo corretto manualmente e cronologia locale per l’annullamento.
- `domain/journal.model.js` converte il risultato in un normale evento del diario. Il testo finale resta in `content`; la rappresentazione modificabile resta in `structured_data`.

## Persistenza

Non serve una nuova tabella. `journal_entries.structured_data` conserva in modo additivo:

- `semantic_version`;
- `actions`, con azione, connettore e valori degli slot;
- `generated_text` e l’eventuale `custom_text`;
- `entity_references` locali e remoti.

Gli appunti precedenti e il vecchio formato `guided_answers` restano leggibili. La sincronizzazione continua a usare il repository, Dexie e l’outbox esistenti.

## Estensione

Per aggiungere un’azione si aggiorna `ACTION_REGISTRY`, indicando categoria, slot principali e slot facoltativi. Per un nuovo tipo di informazione si aggiorna `SLOT_REGISTRY` e, se necessario, la relativa resa in `renderSecondarySlots`. Il controller non deve contenere casi specifici per singola azione.

## Vincoli UI

La modale riusa `openFormModal`, i controlli `ui-*` e i pulsanti condivisi. Header e footer rimangono stabili; le tre colonne hanno scroll indipendente e mantengono il rapporto indicativo 20/55/25 nel formato 1200×800.
