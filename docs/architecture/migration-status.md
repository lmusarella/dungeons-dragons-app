# Migration status

| Feature | Rischio | Slice completata | Prossima slice |
|---|---|---|---|
| itemAliases | basso | repository, use case, facade, public API | dominio puro e controller/view |
| spellAliases | basso | repository Supabase e public API | use case import/search/commands |
| wallet | basso | repository, facade e public API | use case ledger e mapping payload |
| journal | medio | repository, facade e public API | separazione controller/view e workflow allegati |
| library | medio | repository oggetti/permessi e public API | dominio shared item e controller catalogo |
| dndCatalog | medio | repository catalogo, facade e public API | separare relazioni e use case amministrativi |
| startingEquipment | medio | repository viste, facade bundle e public API | estrarre applicazione e policy di riconciliazione |
| inventory | basso | repository iniettabile, facade e public API | controller inventario e dominio contenitori |
| characterBuilder | medio | repository dati, facade e public API | use case builder e stato del controller |
| familiars | basso | repository di feature, facade legacy e public API | controller/view del foglio compagno |
| dice-roller | alto | motore esiti, asset audio e public API; loader/lifecycle runtime preservati | estrarre legacy, playback e lifecycle con test browser |
| gameRooms | alto | repository, realtime separato, facade e public API | dominio mappa/token e controller canvas |
| character | molto alto | repository personaggi/incantesimi, facade e public API | migrare risorse, settings e controller home per slice |

## Verifica baseline

- Suite: 475 test superati dopo la migrazione e l'audit JavaScript (inclusi i test dei nuovi confini).
- Build Vite/PWA: completata.
- Route migrate: item aliases, spell aliases, journal, library, inventory, familiars, dnd catalog, character builder, game rooms e character.
- Compatibilita': mantenute le facade API storiche.

## Regola di avanzamento

Una feature passa alla slice successiva solo se la suite completa e la build
restano verdi. Gli import profondi esistenti vengono rimossi dopo che l'API
pubblica della feature copre tutti i casi d'uso necessari.
