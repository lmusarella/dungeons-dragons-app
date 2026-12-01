# Piano di ottimizzazione CSS

## Stato misurato

La scansione corrente rileva:

- 26 stylesheet sotto un'unica radice `src/styles`;
- 6.198 regole e 21.322 dichiarazioni;
- 483 blocchi di dichiarazioni identici, ripetuti 2.099 volte;
- 206 utilizzi di `!important`;
- 147 valori distinti per `font-size`;
- 41 valori distinti per `border-radius`;
- 52 valori distinti per `gap`;
- 248 valori distinti per `padding`;
- 350 valori distinti per `grid-template-columns`;
- 357 valori distinti per `box-shadow`.

I due poli principali sono `core/base.css` (10.938 righe) e la Home, che tra tema, polish e layout contiene 4.783 righe. Il problema non è quindi il numero di file, ma la presenza di più generazioni dello stesso sistema grafico e di varianti locali non governate da token.

## Struttura obiettivo

```text
src/styles/
  index.css
  core/
    palette.css
    tokens.css
    base.css
    theme.css
    shellExperience.css
  shared/
    typography.css
    controls.css
    forms.css
    modals.css
    drawers.css
    feedback.css
    details.css
    tabs.css
    layout.css
    surfaces.css
    tables.css
    diceRoller.css
  features/
    ...solo eccezioni e composizioni del dominio
```

La struttura è stata creata. `typography.css`, `controls.css`, `forms.css`, `modals.css`, `layout.css` e `surfaces.css` sono caricati dall'entrypoint globale prima del CSS legacy. I componenti esistenti più comuni sono aliasati ai nuovi contratti, consentendo una migrazione progressiva delle view verso le classi `ui-*`.

La prima migrazione applicativa copre i generatori condivisi: `fieldFactory` assegna `ui-field`, `ui-field__label`, `ui-control` e `ui-field__help`; la shell globale e le modali native della scheda usano `ui-modal`, le sue regioni e le varianti `ui-button`. In questo modo editor personaggio, inventario, risorse, spell, familiari e shortcut ricevono il contratto comune dai loro punti di composizione centrali.

La seconda migrazione copre le modali custom del D&D Catalog e i dettagli annidati del picker inventario. Posizionamento, backdrop, shell, regioni, controlli e azioni provengono ora dalla libreria; i CSS delle feature conservano soltanto dimensioni, griglie e identità visiva specifiche del dominio.

La terza migrazione porta nel contratto condiviso anche la struttura interna dei form: `ui-form-grid`, `ui-form-row`, varianti compatte e bilanciate, `ui-form-section` e `ui-toggle-field`. Le view di editor personaggio, HP, riposi, inventario, diario, risorse e incantesimi espongono sia le nuove classi sia gli alias legacy; le regole strutturali generiche non risiedono più in `core/base.css`.

La quarta migrazione rimuove il vecchio override `bisque` della Library, elimina tutte le dichiarazioni sicuramente sovrascritte rilevate dall'audit e sposta nella palette i colori condivisi da Library e selettore oggetti. L'audit non rileva più dichiarazioni shadowed; gli `!important` sono scesi da 209 a 206 senza modificare i contratti delle view.

La quinta migrazione avvia la decomposizione di `core/base.css`: la struttura applicativa di shell, header e navigazione vive in `core/shell.css`, mentre il contratto condiviso da Library e D&D Catalog vive in `shared/compendium.css`. I due moduli mantengono una posizione esplicita nella cascata globale e sono protetti da test architetturali; `base.css` scende da 10.632 a 10.370 righe.

La sesta migrazione estrae l'intero dominio visivo Inventario in `features/home/inventory/`: `layout.css` gestisce shortcut, tabelle e picker; `itemEditor.css` il wizard dell'oggetto; `equipment.css` equipaggiamento e manichino; `wallet.css` monete e transazioni. `index.css` rende esplicito l'ordine locale della cascata. Le liste miste con diario, risorse e spell rimangono condivise. `base.css` scende a 8.022 righe, `theme.css` a 1.054 e `shellExperience.css` a 444. La geometria comune ai picker spell/oggetti è invece centralizzata in `shared/modals.css`.

La settima migrazione sposta da `core/base.css` a `features/home/spells.css` la presentazione esclusiva di shortcut incantesimi, slot, preparazione e catalog picker. I selettori misti con item picker e libreria restano nei fogli condivisi; il foglio base scende sotto le 7.000 righe senza cambiare l'ordine dei successivi override Home.

L'ottava migrazione introduce `features/home/resources.css` per schede risorsa, cariche, pool, accordion e modali di gestione delle abilità. Le regole che distinguono attacchi, spell ed equipaggiamento dalle `resource-card` restano nei rispettivi fogli, mentre il foglio base scende ulteriormente sotto le 6.000 righe.

La nona migrazione separa le shortcut di tiro in `attacks.css`, `skills.css` e `savingThrows.css`. Le decorazioni comuni di competenza e maestria sono raccolte in `rollCards.css`; attacchi dei famigli, death saves e campi dell'editor personaggio restano nei rispettivi domini. `core/base.css` scende così poco sopra le 5.300 righe.

La decima migrazione sposta roster, scheda, editor e combattimento dei famigli in `familiars.css`, mentre overview, voci, file, editor e dettatura del diario passano a `journal.css`. La sola lista condivisa del diario e una regola mista delle sezioni modali restano nel core; `base.css` scende sotto le 4.000 righe.

L'undicesima migrazione introduce `features/home/displayCharacter/`: `profile.css` contiene identità, ritratto e background; `stats.css` le carte statistiche; `combat.css` salute, punti ferita, dadi vita e tiri contro morte. Le selection card `condition-modal` restano nel core perché condivise con editor e risorse. Il foglio base scende a circa 3.100 righe.

La dodicesima migrazione crea i fogli lazy `features/characterEditor.css` e `features/characterSelection.css`, caricati dai rispettivi entrypoint. Il guscio riutilizzato da selezione, Library e D&D Catalog viene centralizzato in `shared/compendium.css`; shell, form state e selection card delle modali confluiscono invece in `shared/modals.css`. `base.css` scende a circa 2.000 righe.

La tredicesima migrazione separa le primitive condivise in `drawers.css`, `feedback.css` e `details.css`. Il menu account contestuale viene assegnato a `core/shell.css`, mentre cronologia e accordion delle transazioni passano al dominio `features/home/inventory/wallet.css`. Le vecchie regole `.accordion` e `.accordion-stack`, prive di consumer applicativi, vengono eliminate. `base.css` scende sotto le 1.200 righe effettive e non contiene più shell di drawer, toast o detail card generiche.

La quattordicesima migrazione completa la decomposizione del foglio legacy. Layout e gerarchia della Home confluiscono in `features/home/layout.css`; tab, controlli, superfici, loading state e utility vengono assegnati ai rispettivi moduli condivisi; regole di inventario, risorse, editor e Library tornano ai loro domini. La presentazione del login viene anteposta agli override già presenti in `shellExperience.css`, preservando la cascata. Dopo l'accorpamento della regola `body` nel tema, `base.css` rimane un foundation sheet di sole 14 righe, dedicato a `[hidden]`, blocco dello scroll di route e root applicativa.

La quindicesima migrazione normalizza l'intera cascata della Home. I 157 `!important` presenti nei fogli Home vengono rimossi facendo affidamento sull'ordine dichiarato in `features/home/index.css`; 22 regole `[hidden]` specifiche e ridondanti vengono eliminate perché il contratto globale le copre già. `fantasyTheme.css` e `characterSheetPolish.css` non contengono più override forzati, mentre il totale applicativo degli `!important` scende da 206 a 49.

La sedicesima migrazione trasforma `fantasyTheme.css` in un entrypoint di sola composizione e distribuisce il tema finale della Home in dodici fogli ordinati per responsabilità: foundation, editor, familiari, inventario, incantesimi, risorse, attacchi, tiri, diario, personaggio, shell e modali. Il livello del tema nella cascata rimane invariato, immediatamente prima di `characterSheetPolish.css`; il precedente monolite di 3.728 righe lascia una foundation di 157 righe e moduli di dominio caricati soltanto con la Home.

La diciassettesima migrazione applica lo stesso contratto al polish finale. `characterSheetPolish.css` diventa un entrypoint di composizione e le sue regole vengono distribuite in dieci blocchi contigui: scheda, rail delle shortcut, pannelli di tiro, azioni footer, chrome dei dialog, roster e dashboard familiari, responsive, azioni di dettaglio e azioni personaggio. Nessuna regola viene riordinata: gli import ricostruiscono esattamente la sequenza precedente, mantenendo il polish come ultimo livello della cascata Home.

La diciottesima migrazione consolida tutti gli undici gruppi di selettori che l'audit dimostra unificabili senza interferenze di specificità. La shell non contiene più colori esadecimali o RGB letterali: le quattro tonalità residue del menu contestuale diventano primitive `teal` e `clay` della palette. L'audit resta conservativo sui duplicati che partecipano intenzionalmente a livelli o breakpoint differenti.

La diciannovesima migrazione introduce il contratto condiviso delle tabelle in `shared/tables.css` e lo aggancia all'entrypoint globale prima del foglio legacy. Il contratto `ui-table` esprime l'anatomia comune (larghezza piena, bordi collassati, header accent, row-header attenuati, separatori `paper`), con varianti per header attenuato, sticky, celle centrate, zebra e padding. Le tabelle di `characterBuilder` (`cb-table`), degli alias oggetti/incantesimi (`.ia`), delle shortcut inventario/portafoglio (`shortcut-table`) e del D&D Catalog (`dnd-class-progression-table`, `catalog-feature-table`, `catalog-spell-table`) compongono ora queste classi e conservano nei rispettivi fogli solo dimensioni, font e regole di dominio. La classe `.table-number` è sostituita da `ui-table__number`.

La ventesima migrazione estende il contratto `ui-control` di `shared/forms.css` con le varianti esplicite di dimensione (`--compact`, `--small`, `--search`) e migra i controlli compatti che ridefinivano localmente bordo, raggio e background. I filtri e i picker degli alias oggetti/incantesimi (`.ia`) e i campi di ricerca della Library usano ora `ui-control` con la variante appropriata; i rispettivi fogli conservano solo font-size, weight e layout di dominio. I controlli a tema scuro del D&D Catalog e i campi del builder restano override di feature finché non si consolida il rispettivo dominio.

La ventunesima migrazione completa la scala dimensionale delle modali: il token `--modal-width-xl` e la variante `ui-modal--xl` sostituiscono la larghezza `min(1180px, ...)` duplicata in più fogli. Il pannello di dettaglio del D&D Catalog passa da `ui-modal--lg` a `ui-modal--xl` e il relativo foglio conserva solo raggio, sfondo e ombra di dominio; i dettagli a tutta larghezza della scheda Home mantengono le proprie altezze vincolate a `dvh`, che non fanno parte del contratto condiviso.

La ventiduesima migrazione consolida i pulsanti d'azione compatti in `shared/controls.css`. Le famiglie `resource-cta-button`, `resource-action-button`, `resource-icon-button` e `transaction-action-button`, distribuite tra risorse, spell, inventario e attacchi, diventano varianti esplicite del contratto `ui-button` (`--icon`, `--icon--label`, `--icon--sm`, `--icon--xs`, `--text`, `--danger`) con alias legacy preservati. I fogli `resources.css` e `wallet.css` eliminano le definizioni base duplicate e conservano solo gli override di dimensione e posizionamento di dominio.

La ventitreesima migrazione estende il contratto di griglia in `shared/layout.css` con le varianti esplicite di colonna minima (`ui-grid--auto--xs/sm/lg`) e riconduce le griglie automatiche del wallet/inventario al pattern condiviso. Le classi `money-grid`, `wallet-edit-grid`, `compact-field-grid`, `compact-grid` e `compact-grid-fields`, ormai senza consumer, vengono eliminate; il markup usa `ui-grid ui-grid--auto` con la variante appropriata e `ui-stack` per gli stack verticali.

La ventiquattresima migrazione completa il contratto `ui-form-section` in `shared/forms.css` con i sotto-elementi `__title` e `__description`, e allinea le intestazioni di sezione di spell editor, inventario, risorse e diario. Le sezioni condividono ora lo stesso blocco titolo + descrizione; i fogli di dominio conservano solo colori, font e layout specifici del proprio contesto.

La venticinquesima migrazione consolida i font familiari: il token `--font-family-serif` (`Georgia`, `'Times New Roman'`, serif) affianca `--font-family-display` (`Fraunces`) e `--font-family-ui` (`Inter`). I 122 letterali `Georgia, serif`, `'Times New Roman'` e `'Fraunces', Georgia, serif` sparsi nei fogli diventano riferimenti ai token semantici, così il cambio di font avviene in un solo punto. Restano soltanto i casi volutamente specifici (`monospace`, `'Segoe UI'` del dice roller).

La ventiseiesima migrazione trasforma le decisioni del test book in contratti condivisi sotto `styles/shared/ui/`: campi, select, textarea, stepper, scelte, pulsanti, card e loader hanno una sola sorgente visuale. Le regole di feature mantengono soltanto layout, responsive e modificatori semantici. L'entrypoint globale carica questi contratti dopo il tema storico per rendere esplicita la precedenza durante la rimozione controllata degli override.

La ventisettesima migrazione centralizza tutte le ricerche nel contratto Library `ui-search-field` + `ui-control--search`. Route, modali e contenuti dinamici vengono normalizzati dalla factory condivisa; Library, catalogo D&D, character builder, alias, diario, picker incantesimi/oggetti, equipaggiamento e game room non definiscono più un input di ricerca autonomo.

La ventottesima migrazione completa i pulsanti approvati. Le view usano `cb__primary`, `cb__ghost` e `icon-button`; gli alias `primary`, `ghost-button` e le quattro famiglie `resource-*`/`transaction-*` vengono rimossi dal markup e dal CSS. Gli handler rimangono legati agli attributi `data-*`, mentre i fogli di dominio conservano solo colori, dimensioni contestuali e stati. Le vecchie card spell duplicate in `core/theme.css` e `shared/compendium.css` vengono eliminate in favore di `shared/ui/cards.css`.

La migrazione del Catalogo D&D estrae dal Test Book il layout verticale riutilizzabile `ui-browser-*` in `shared/ui/browserLayout.css`. Catalogo e Test Book condividono ora navigazione, comportamento responsive e gestione separata dello scroll. Le entry del catalogo adottano direttamente `library-entry-card library-item-card`; il dettaglio usa il chrome `sheet-detail`, i pulsanti condivisi e `catalog-tabs`. I precedenti selettori `dnd-catalog-card*`, `dnd-catalog-modal*` e `dnd-class-detail-tabs` sono stati rimossi.

La normalizzazione successiva elimina il tema verde/teal storico dalle modali condivise: bordo, titolo, focus, toggle e pulsante primario derivano da `accent`. Gli editor di personaggio, famiglio, oggetto, abilità e incantesimo compongono lo stepper numerato `ui-wizard-*`; i passaggi completati mantengono il numero e non sostituiscono più il contenuto con icone. Il Catalogo D&D usa `openContentModal` e non definisce più header, footer o host modali propri.

La card `ui-choice-card` sostituisce gli slider `diceov-toggle` e `cb-toggle` in tutte le schermate reali e nel Test Book. Il contratto vive in `styles/shared/ui/choices.css`; le feature mantengono solo regole di layout. Anche i pulsanti dei footer modali sono ora dimensionati dal contratto condiviso in `styles/shared/modals.css`, con azioni esterne simmetriche.

Non conviene fondere tutto in un unico foglio. Conviene invece avere un solo contratto per ogni componente e mantenere entrypoint lazy per non caricare gli stili delle feature non aperte.

## Contratti da uniformare

### Tipografia

Ridurre i 144 `font-size` a una scala di 8-10 token. Inter resta il font UI; Fraunces è riservato a titoli e accenti fantasy. Dimensioni arbitrarie in pixel o rem vanno sostituite progressivamente con token semantici.

### Spaziatura e raggi

Adottare una scala condivisa per spazio e gap (`2, 4, 6, 8, 12, 16, 24, 32`) e una scala ridotta per i raggi (`sm, md, lg, xl, pill, round`). Le feature devono comporre questi valori, non crearne di nuovi.

### Form e controlli

Definire un solo contratto per input, select e textarea: altezza, padding, bordo, focus, stato invalido, disabilitato e readonly. I campi compatti diventano una variante esplicita, non una nuova regola locale.

### Modali e drawer

Separare la shell della modale dal contenuto: backdrop, container, header, body, footer e dimensioni (`sm`, `md`, `lg`, `fullscreen`). Le feature forniscono soltanto il body e le eventuali varianti documentate.

### Griglie

Le 347 definizioni vanno ricondotte a pochi pattern: stack, due colonne, auto-fit di card, master-detail e sidebar/content. I breakpoint devono essere definiti una volta e consumati tramite classi di layout o componenti view condivisi.

### Superfici e ombre

Centralizzare card, pannelli, bordi e ombre. Le 356 ombre distinte indicano che oggi lo stesso livello visivo viene ridisegnato in ogni dominio.

## Sequenza di migrazione

1. Congelare una baseline visiva della Home, catalogo, builder, library e game room ai breakpoint supportati.
2. Estrarre token tipografici, spaziature, raggi, altezze dei controlli e ombre in `core/tokens.css`.
3. Creare i componenti condivisi per form, pulsanti, modali, superfici e layout.
4. Migrare prima `core/base.css`, mantenendo alias temporanei per le classi legacy.
5. Migrare la Home per blocchi: shell, shortcut, modali, card e responsive.
6. Ridurre i CSS delle feature alle sole eccezioni di dominio.
7. Eliminare alias e override solo dopo i test visivi e l'audit dei selettori.

## Criteri di completamento

- nessun colore letterale fuori dalla palette;
- nessun nuovo `!important` non motivato;
- una sola definizione per input, pulsante, card e shell delle modali;
- massimo 10 dimensioni tipografiche, 8 spaziature, 6 raggi e 8 ombre;
- feature CSS composti prevalentemente da varianti, non da copie di componenti;
- test di cascata, audit CSS, build e snapshot visivi ai breakpoint principali verdi.
