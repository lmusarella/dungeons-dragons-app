function buildDiceMarkup() {
  return `
    <section class="diceov-tabletop" aria-label="Tavolo di lancio tridimensionale">
      <header class="diceov-tabletop__header">
        <span aria-hidden="true">🎲</span>
        <span><strong>Tavolo di lancio</strong><small>Trascina sul tavolo per lanciare i dadi</small></span>
      </header>
      <div id="diceRoller"></div>
      <div class="diceov-tabletop-empty" data-tabletop-empty hidden>
        <span aria-hidden="true">🎲</span>
        <strong>Scegli almeno un dado</strong>
        <small>Usa “Aggiungi dadi” prima di fare swipe sul tavolo.</small>
      </div>
      <div class="diceov-tabletop-feedback" aria-live="polite">
        <div class="diceov-result diceov-result--final">
          <p class="diceov-critical-banner" data-dice-critical-banner hidden></p>
          <p class="diceov-result-label">Totale</p>
          <p class="diceov-result-detail" data-dice-detail>Lancia per vedere i dettagli.</p>
          <p class="diceov-result-value" data-dice-result>—</p>
          <div class="diceov-multi-results" data-dice-multi-results hidden></div>
        </div>
      </div>
    </section>
    <main id="diceRollerUI">
      <div class="top_field" hidden>
        <input type="text" id="textInput" spellcheck="false" inputmode="none" virtualkeyboardpolicy="manual"
               value="1d20"/>
      </div>
      <div id="diceLimit" style="display:none">Wow that's a lot of dice! <br>[Limit: 20]</div>    
      <div id="numPad" class="center_field" style="display:none">
        <table class="numPad">
          <tr><td onclick="main.input('del')" colspan="2">del</td><td onclick="main.input('bksp')" colspan="2">bksp</td></tr>
          <tr><td onclick="main.input('7')">7</td><td onclick="main.input('8')">8</td><td onclick="main.input('9')">9</td><td onclick="main.input('+')" rowspan="2">+</td></tr>
          <tr><td onclick="main.input('4')">4</td><td onclick="main.input('5')">5</td><td onclick="main.input('6')">6</td></tr>
          <tr><td onclick="main.input('1')">1</td><td onclick="main.input('2')">2</td><td onclick="main.input('3')">3</td><td onclick="main.input('-')" rowspan="2">-</td></tr>
          <tr><td onclick="main.input('0')" colspan="2">0</td><td onclick="main.input('d')">d</td></tr>
        </table>
        <button onclick="main.clearInput()">CLEAR</button>
        <button onclick="main.setInput()">OK</button>
      </div>
      <div class="bottom_field" hidden><span id="result"></span></div>
    </main>
  `;
}

export function buildOverlayMarkup() {
  return `
  <div class="diceov-backdrop" data-close></div>
  <div class="diceov-stage" role="dialog" aria-modal="true" aria-label="Lancio dadi">
    <section class="diceov-panel">
      <header class="diceov-header">
        <div class="diceov-header__identity">
          <span class="diceov-header__icon" aria-hidden="true">◆</span>
          <div>
            <p class="diceov-eyebrow" data-dice-title>Lancia dadi</p>
            <small>Configura il tiro, poi trascina sul tavolo.</small>
          </div>
        </div>
        <button class="diceov-history-icon-button" type="button" data-history-toggle aria-expanded="false" aria-label="Apri storico tiri" title="Storico tiri">
          <span aria-hidden="true">🕘</span>
        </button>
      </header>
      <div class="diceov-controls">   
        <div class="diceov-control diceov-control--row" data-modifier-home>
         <div class="diceov-control diceov-roll-mode-control" data-dice-control="d20">
          <span class="diceov-label" id="dice-roll-mode-label">Modalità</span>
          <select id="dice-roll-mode" class="diceov-native-roll-mode" name="dice-roll-mode" aria-labelledby="dice-roll-mode-label" tabindex="-1">
            <option value="normal" selected>Normale</option>
            <option value="advantage">Vantaggio</option>
            <option value="disadvantage">Svantaggio</option>
          </select>
          <div class="diceov-mode-cards" role="group" aria-labelledby="dice-roll-mode-label">
            <button class="diceov-mode-card" type="button" data-roll-mode-option="advantage" aria-pressed="false">
              <strong>Vantaggio</strong><small>Tieni il migliore</small>
            </button>
            <button class="diceov-mode-card" type="button" data-roll-mode-option="disadvantage" aria-pressed="false">
              <strong>Svantaggio</strong><small>Tieni il peggiore</small>
            </button>
          </div>
        </div>
          <div class="diceov-control diceov-selection-control" data-dice-select hidden>
            <label class="diceov-label" for="dice-roll-select" data-dice-select-label>Seleziona</label>
            <select id="dice-roll-select" name="dice-roll-select"></select>
          </div>
          <div class="diceov-control diceov-inspiration-row" data-dice-control="d20">
            <div class="diceov-inspiration" data-dice-inspiration>
              <span class="diceov-label">Ispirazione</span>
              <label class="ui-choice-card ui-choice-card--compact">
                <input class="ui-choice-card__input" id="dice-inspiration" type="checkbox" name="dice-inspiration" />
                <span class="ui-choice-card__check" aria-hidden="true">✓</span>
                <span class="ui-choice-card__text"><strong>Usa</strong></span>
              </label>
            </div>
            <p class="diceov-warning" data-inspiration-warning hidden>
              Attenzione: userai il punto ispirazione su questo tiro.
            </p>
          </div>
         <p class="diceov-warning diceov-warning--custom" data-custom-warning hidden></p>
         <p class="diceov-warning" data-weakness-warning hidden></p>
         <p class="diceov-warning" data-rollmode-warning hidden></p>
         <p class="diceov-warning" data-autofail-warning hidden></p>
        </div>
       
        <div class="diceov-control" data-dice-control="generic">       
          <div class="diceov-generic-row">
            <div class="diceov-control" data-critical-damage-field hidden>
              <span class="diceov-label">Critico</span>
              <label class="ui-choice-card ui-choice-card--compact">
                <input class="ui-choice-card__input" type="checkbox" name="dice-critical-damage" />
                <span class="ui-choice-card__check" aria-hidden="true">✓</span>
                <span class="ui-choice-card__text"><strong>Attiva</strong></span>
              </label>
            </div>
            <div class="diceov-control" data-sneak-attack-field hidden>
              <span class="diceov-label">Attacco furtivo</span>
              <label class="ui-choice-card ui-choice-card--compact">
                <input class="ui-choice-card__input" type="checkbox" name="dice-sneak-attack" />
                <span class="ui-choice-card__check" aria-hidden="true">✓</span>
                <span class="ui-choice-card__text"><strong>Attiva</strong></span>
              </label>
            </div>
          </div>
          <p class="diceov-warning" data-dice-limit-warning hidden>Puoi lanciare al massimo 20 dadi alla volta.</p>
        </div>
        <div class="diceov-quick-config diceov-roll-config">
          <label class="diceov-quick-notation" for="dice-notation">
            <span>Notazione</span>
            <input id="dice-notation" class="diceov-generic-notation" type="text" name="dice-notation" value="" placeholder="Nessun dado selezionato" spellcheck="false" />
          </label>
          <div class="diceov-field diceov-field--modifier diceov-primary-modifier" data-quick-modifier="d20">
            <label class="diceov-label" for="dice-modifier">Modificatore</label>
            <input id="dice-modifier" type="number" name="dice-modifier" value="0" step="1" />
          </div>
          <div class="diceov-field diceov-field--modifier" data-quick-modifier="generic">
            <label class="diceov-label" for="dice-modifier-generic">Modificatore</label>
            <input id="dice-modifier-generic" type="number" name="dice-modifier-generic" value="0" step="1" />
          </div>
          <div class="diceov-field diceov-field--attack-count" data-multi-attack-field hidden>
            <label class="diceov-label" for="dice-attack-count">Numero attacchi</label>
            <input id="dice-attack-count" type="number" name="dice-attack-count" value="1" min="1" max="10" step="1" />
          </div>
        </div>
      </div>
      <div class="diceov-results">
        <div class="diceov-accordion-row" data-dice-accordion-row>
          <div class="diceov-quick-dice" data-quick-dice>
            <div class="diceov-section-heading">
              <button class="diceov-section-title diceov-section-title--button" type="button" data-quick-dice-toggle aria-expanded="false">
                <span aria-hidden="true">🎲</span>
                <span>Aggiungi dadi</span>
              </button>
              <button class="diceov-quick-reset" type="button" data-dice-reset aria-label="Ripristina i valori iniziali" title="Ripristina i valori iniziali">↺</button>
            </div>
            <div class="diceov-quick-dice-content" data-quick-dice-content hidden>
              <div class="diceov-quick-dice-controls" data-quick-dice-controls aria-label="Modifica rapida notazione dadi">
                ${[4, 6, 8, 10, 12, 20, 100].map((die) => `
                  <div class="diceov-quick-die">
                    <button class="diceov-quick-die-btn" type="button" data-quick-die="${die}" data-quick-die-action="decrement" aria-label="Rimuovi un d${die} dalla notazione">−</button>
                    <span class="diceov-quick-die-label">D${die}</span>
                    <button class="diceov-quick-die-btn" type="button" data-quick-die="${die}" data-quick-die-action="increment" aria-label="Aggiungi un d${die} alla notazione">+</button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
          <div class="diceov-reroll-card" data-reroll-card>
            <button class="diceov-section-title diceov-section-title--button" type="button" data-reroll-toggle aria-expanded="false">
              <span aria-hidden="true">🔁</span>
              <span>Ritira dadi</span>
            </button>
            <div class="diceov-reroll-content" data-reroll-content hidden>
              <p class="diceov-reroll-status" data-reroll-status hidden></p>
              <div class="diceov-reroll-tray" data-reroll-tray aria-label="Dadi da ritirare"></div>
            </div>
          </div>
        </div>
      </div>
      <section class="diceov-history-accordion" data-history-accordion hidden>
        <div class="diceov-history-panel" data-dice-history-panel hidden>
          <div class="diceov-history-popover-header">
            <strong>Storico tiri</strong>
            <button class="diceov-history-popover-close" type="button" data-history-close aria-label="Chiudi storico">×</button>
          </div>
          <div class="diceov-history-list" data-dice-history></div>
        </div>
      </section>
      <footer class="diceov-exit-bar">
        <button class="diceov-exit-button" type="button" data-dice-exit data-close>
          <span aria-hidden="true" data-dice-exit-icon>×</span>
          <span data-dice-exit-label>Chiudi</span>
        </button>
        <button class="diceov-damage-action" type="button" data-dice-damage-action hidden disabled>
          <span aria-hidden="true">◆</span>
          <span>Tira per i danni</span>
        </button>
      </footer>
    </section>
    ${buildDiceMarkup()}
  </div>`;
}

