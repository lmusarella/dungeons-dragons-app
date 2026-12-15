# Diario campagna — piano tecnico e Fase 1

## Baseline analizzata

- La feature è già verticale sotto `home/shortcuts/journal`, con controller, view, riconoscimento vocale e repository Supabase.
- I dati storici vivono in `journal_entries`, `journal_tags`, `journal_entry_tags` e `journal_session_files`; non vengono rinominati o cancellati.
- Prima di questa fase l’offline era soltanto una cache in memoria dentro lo stato globale: un reload perdeva le note non sincronizzate.
- Dexie non era installato e non esisteva una outbox. La Fase 1 aggiunge entrambi senza spostare logica di dominio nel core.
- Il Test Book prescrive `concept-panel`, `catalog-tabs`, controlli `ui-*`, `ui-choice-chip`, pulsanti `cb__primary`/`cb__ghost` e loader condivisi.

## Componenti riutilizzati

- shell/stage del diario e caching per personaggio;
- modali condivise, conferme, toast e loader;
- Web Speech API già incapsulata in `speechRecognition.js`;
- repository dei documenti e Supabase Storage;
- pannelli Home e tab del catalogo;
- escaping e rendering del markup esistenti.

## Slice implementata

1. `domain/journal.model.js`: categorie, template predefiniti, normalizzazione compatibile delle vecchie voci, filtri e generazione degli eventi.
2. `services/journal.local.repository.js`: database Dexie versionato con eventi, sessioni, template e outbox.
3. `application/journal.service.js`: salvataggio locale immediato, id client stabili, sincronizzazione opportunistica e fallback verso lo schema legacy.
4. `journal_campaign_phase_1.sql`: sessioni e template remoti più campi strutturati additivi su `journal_entries`, indici e RLS per utente.
5. Workspace tablet: timeline compatta 65%, pannello rapido 35%, scroll indipendenti, sessione corrente, storico e viste per categoria.

## Compatibilità e migrazione

- Ogni riga storica viene normalizzata come categoria `note`; titolo, contenuto, data, pin e numero sessione rimangono invariati.
- Se la migrazione SQL non è ancora installata, il service riprova il salvataggio con il payload legacy. La struttura completa resta comunque in Dexie e l’outbox non blocca l’uso locale.
- Gli id locali sono distinti dagli id Supabase per evitare duplicazioni durante retry e riconnessioni.
- Le policy delle nuove tabelle sono isolate per `auth.uid()`; gli eventi continuano a usare le policy già presenti su `journal_entries`.

## Rischi e mitigazioni

- **Schema remoto non ancora migrato:** fallback legacy e outbox persistente.
- **Conflitti multi-dispositivo:** in Fase 1 prevale la versione remota durante l’idratazione; una policy esplicita per `updated_at` è prevista nella fase di hardening sync.
- **Quota IndexedDB:** gli allegati non vengono duplicati localmente; Dexie conserva soltanto metadati e testo.
- **Controller storico esteso:** i nuovi casi d’uso sono separati in dominio/application/services; l’estrazione completa delle modali resta incrementale.
- **RLS:** lo script va applicato prima di abilitare la sincronizzazione completa di sessioni e template in produzione.

## Fasi successive

- Fase 2: anagrafiche PNG/DMPC, relazioni e storico.
- Fase 3: missioni, luoghi, indizi, collegamenti e ricerca trasversale.
- Fase 4: MediaRecorder, allegati offline e shortcut globale.
- Fase 5: eventi automatici configurabili e riepiloghi di sessione.
