# Item Aliases: migration slice 1

**Stato:** completata

## Obiettivo

Separare il caricamento e il salvataggio degli alias dall'attuale view/controller,
mantenendo invariati route, markup e API pubbliche.

## Confini

- Sorgenti: `itemAliases.js`, `itemAliasesApi.js`, `itemAliasesModel.js`.
- Target iniziale: `data/itemAliases.repository.js` e `application/loadItemAliases.js`.
- Fuori scope: restyling, modifica delle viste SQL, migrazione di `spellAliases`.

## Seam compatibile

`itemAliasesApi.js` rimane temporaneamente una facade e re-esporta i nuovi use
case. I chiamanti non cambiano nella prima slice.

## Verifiche richieste

- Characterization test sul payload `vestments`.
- Test repository per errori PostgREST/RPC.
- Test use case per normalizzazione e RLS.
- Test esistenti verdi.
- Build Vite verde.

## Esito

- Repository Supabase estratto in `data/itemAliases.repository.js`.
- Use case estratti in `application/` con dipendenze iniettabili.
- `itemAliasesApi.js` mantenuto come facade retrocompatibile.
- API pubblica della feature aggiunta in `index.js` e usata dalla route.
- Test architetturali comportamentali aggiunti senza ispezione del sorgente.
- Suite completa: 455 test superati.

## Slice successiva

Separare il dominio di normalizzazione dai moduli `startingEquipment`, eliminando
dal model gli import di adapter che accedono indirettamente all'infrastruttura.

## Rollback

Ripristinare gli export della facade verso le implementazioni precedenti; nessun
cambiamento di schema o contratto pubblico nella prima slice.
