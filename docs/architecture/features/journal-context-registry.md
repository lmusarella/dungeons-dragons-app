# Diario — Context Registry

## Responsabilità

Il Context Registry conserva esclusivamente conoscenze atomiche e riutilizzabili. Sessioni, eventi e appunti restano nel dominio Diario. Le cinque macro-categorie sono personaggi/PNG, party, luoghi, organizzazioni e divinità.

## Modello e compatibilità

- `contexts`: proprietà, informazioni generali e archiviazione.
- `context_members`: soli ruoli `editor` e `viewer`; il proprietario è espresso da `owner_user_id`.
- `context_entities`: scheda minima nome/categoria, dettagli facoltativi, preferiti, versione e soft-delete.
- `context_entity_relations`: relazioni normalizzate; `parent_entity_id` copre le gerarchie geografiche più frequenti.
- `characters.context_id`: una sola associazione corrente, nullable.
- `journal_entries.context_id` e snapshot in `structured_data.entity_references`: gli appunti rimangono leggibili dopo rinomina, archiviazione o perdita di accesso.

La migrazione è additiva. Il Diario non crea contesti impliciti: il registro resta facoltativo e nasce soltanto da un’azione esplicita dell’utente. `context_setup_completed` conserva la compatibilità dello schema con le associazioni esistenti senza attivare creazioni automatiche nel client.

## Sicurezza

Le funzioni `can_read_context` e `can_write_context` centralizzano le policy RLS. Il proprietario amministra contesto e accessi; il collaboratore modifica le entità; il lettore consulta e usa le informazioni. La RPC di associazione verifica sia la proprietà del personaggio sia l'accesso al contesto.

La directory collaboratori è esposta soltanto agli utenti autenticati tramite `search_context_users`, richiede almeno tre caratteri e limita i risultati. `set_context_member` valida sul server che chi assegna il permesso sia il proprietario e accetta esclusivamente i ruoli `viewer` ed `editor`. `list_context_members_detailed` arricchisce l’elenco autorizzato con nome ed email senza modificare la tabella `context_members`.

## Offline-first

Dexie passa alla versione 2 aggiungendo contesti, membri, entità, relazioni e una outbox dedicata. Le modifiche avvengono per singola entità. La colonna `version` impedisce che un aggiornamento concorrente sovrascriva silenziosamente una versione remota diversa.

## Interfaccia e costruttore

Il tab `Contesto` usa i pannelli Home e resta entro il workspace 1200×800. Ricerca e categorie non aprono la tastiera automaticamente. Le azioni rapide del Diario propongono entità semanticamente compatibili, privilegiando preferiti e nome; il campo testuale libero rimane sempre disponibile anche ai lettori.

## Deploy

Applicare `db/journal_context_registry.sql` dopo `db/journal_campaign_phase_1.sql`, quindi `db/add_context_member_directory.sql`. Finché le migrazioni remote non sono disponibili, il registro personale continua a funzionare localmente e mantiene le operazioni nella outbox; la ricerca degli utenti resta disabilitata con un messaggio esplicito.
