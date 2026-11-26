# Item Aliases: migration slice 1

**Stato:** completata

## Obiettivo

Separare il caricamento e il salvataggio degli alias dall'attuale view/controller,
mantenendo invariati route, markup e API pubbliche.

## Confini

- Sorgenti: `itemAliases.controller.js`, `itemAliases.view.js`, `itemAliases.model.js` e `itemAliasActions.controller.js`.
- Accesso dati: `services/itemAliases.repository.js`.
- Fuori scope: restyling, modifica delle viste SQL, migrazione di `spellAliases`.

## Seam compatibile

I piccoli use case sono consolidati in `itemAliasActions.controller.js`; non
restano facade `Api` o cartelle generiche `application`.

## Verifiche richieste

- Characterization test sul payload `vestments`.
- Test repository per errori PostgREST/RPC.
- Test use case per normalizzazione e RLS.
- Test esistenti verdi.
- Build Vite verde.

## Esito

- Repository Supabase in `services/itemAliases.repository.js`.
- Use case consolidati in un controller di azioni con dipendenze iniettabili.
- `index.js` è l'entrypoint pubblico della feature.
- API pubblica della feature aggiunta in `index.js` e usata dalla route.
- Test architetturali comportamentali aggiunti senza ispezione del sorgente.
- Suite completa: 455 test superati.

## Slice successiva

Separare il dominio di normalizzazione dai moduli `startingEquipment`, eliminando
dal model gli import di adapter che accedono indirettamente all'infrastruttura.

## Rollback

Ripristinare gli export della facade verso le implementazioni precedenti; nessun
cambiamento di schema o contratto pubblico nella prima slice.
