# Architettura CSS

Tutti gli stili vivono sotto `src/styles`, divisi per responsabilità. Il nucleo globale resta separato dai fogli condivisi e dagli entrypoint lazy delle feature: centralizzare la posizione non significa creare un bundle globale monolitico.

## Nucleo globale

`src/styles/index.css` è l’unico entrypoint globale e definisce l’ordine della cascata:

1. `palette.css`: colori primitivi;
2. `tokens.css`: token semantici e dimensioni globali;
3. `base.css`: reset e componenti condivisi;
4. `theme.css`: tema globale;
5. componenti globali autonomi, come il dice roller;
6. `shellExperience.css`: shell, header e superfici applicative.

## Struttura

- `src/styles/core`: fondamenta globali, token, tema e shell;
- `src/styles/shared`: contratti condivisi per tipografia, controlli, form, modali, layout, superfici e componenti autonomi;
- `src/styles/features`: entrypoint e override posseduti da una singola feature.

## Feature

Una feature importa un solo foglio principale da `src/styles/features`. Se necessita di più responsabilità interne, il suo entrypoint CSS le compone con `@import` in ordine esplicito. La Home usa `styles/features/home/index.css`, che compone layout, tema e rifiniture senza far dipendere JavaScript dall’ordine di tre import distinti.

Le regole condivise da più feature vanno promosse nel nucleo o in `src/styles/shared` solo quando hanno un contratto grafico comune. Gli stili specifici di una view, shortcut o modale restano in `src/styles/features` sotto il dominio proprietario.

## Regole di manutenzione

- Non aggiungere `!important` per correggere l’ordine della cascata: correggere entrypoint, specificità o proprietà del selettore.
- Usare prima i contratti `ui-*` definiti in `src/styles/shared`; le vecchie classi restano alias temporanei durante la migrazione.
- `!important` è ammesso per stati tecnici che devono prevalere, come `[hidden]`, overlay e breakpoint che sostituiscono layout legacy; ogni nuovo utilizzo richiede una motivazione nel codice.
- Non definire colori grezzi fuori da `palette.css`; usare token semantici.
- Non creare un file CSS per poche regole: integrarle nella view o responsabilità proprietaria.
- Eseguire `npm run audit:css` dopo ogni migrazione. Le regole morte possono essere rimosse solo dopo aver verificato classi costruite dinamicamente.
- Eseguire `npm run normalize:home-css` per eliminare gli `!important` dalle sole proprietà visive di `fantasyTheme.css` e `characterSheetPolish.css`. Il comando è idempotente e non modifica layout, visibilità o posizionamento.
- Evitare selettori globali generici dentro una feature; usare il namespace della feature o della route.

## Migrazione controllata

La priorità è la Home, dove `fantasyTheme.css`, `characterSheetPolish.css` e `tabletLayout.css` contengono la maggior parte degli override. La migrazione procede per responsabilità: layout, shell della scheda, shortcut, modali e responsive. Ogni blocco viene consolidato in una sola sorgente prima di eliminare gli `!important` associati. Gli override strutturali residui non vengono normalizzati automaticamente: vanno rimossi insieme alla regola legacy che stanno sostituendo e verificati ai breakpoint supportati. Metriche, obiettivi e sequenza operativa sono raccolti in `css-optimization.md`.
