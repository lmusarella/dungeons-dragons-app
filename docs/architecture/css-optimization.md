# Piano di ottimizzazione CSS

## Stato misurato

La scansione corrente rileva:

- 17 stylesheet sotto un'unica radice `src/styles`;
- 6.173 regole e 21.242 dichiarazioni;
- 481 blocchi di dichiarazioni identici, ripetuti 2.093 volte;
- 209 utilizzi di `!important`;
- 362 colori letterali fuori dalla palette, con 288 valori distinti;
- 144 valori distinti per `font-size`;
- 36 valori distinti per `border-radius`;
- 46 valori distinti per `gap`;
- 239 valori distinti per `padding`;
- 347 valori distinti per `grid-template-columns`;
- 356 valori distinti per `box-shadow`.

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
    layout.css
    surfaces.css
    diceRoller.css
  features/
    ...solo eccezioni e composizioni del dominio
```

La struttura è stata creata. `typography.css`, `controls.css`, `forms.css`, `modals.css`, `layout.css` e `surfaces.css` sono caricati dall'entrypoint globale prima del CSS legacy. I componenti esistenti più comuni sono aliasati ai nuovi contratti, consentendo una migrazione progressiva delle view verso le classi `ui-*`.

La prima migrazione applicativa copre i generatori condivisi: `fieldFactory` assegna `ui-field`, `ui-field__label`, `ui-control` e `ui-field__help`; la shell globale e le modali native della scheda usano `ui-modal`, le sue regioni e le varianti `ui-button`. In questo modo editor personaggio, inventario, risorse, spell, familiari e shortcut ricevono il contratto comune dai loro punti di composizione centrali.

La seconda migrazione copre le modali custom del D&D Catalog e i dettagli annidati del picker inventario. Posizionamento, backdrop, shell, regioni, controlli e azioni provengono ora dalla libreria; i CSS delle feature conservano soltanto dimensioni, griglie e identità visiva specifiche del dominio.

La terza migrazione porta nel contratto condiviso anche la struttura interna dei form: `ui-form-grid`, `ui-form-row`, varianti compatte e bilanciate, `ui-form-section` e `ui-toggle-field`. Le view di editor personaggio, HP, riposi, inventario, diario, risorse e incantesimi espongono sia le nuove classi sia gli alias legacy; le regole strutturali generiche non risiedono più in `core/base.css`.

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
