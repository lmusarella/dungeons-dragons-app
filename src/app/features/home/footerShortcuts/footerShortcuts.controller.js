import { getState, normalizeCharacterId } from '../../../core/state/state.js';
import { navigate } from '../../../core/router/router.js';
import { setFooterLoading } from '../../../core/shell/footer.controller.js';
import { setGlobalLoading } from '../../../shared/ui/components.js';
import { openDiceOverlay } from '../../../shared/dice-roller/overlay/dice.js';
import { saveCharacterData } from '../displayCharacter/characterPersistence.controller.js';
import { buildWildShapeAdjustedCharacter } from '../displayCharacter/wildShape.controller.js';
import { openSheetPanel } from '../displayCharacter/layout/sheetLayout.controller.js';
import { handleDiceShortcut } from './dice/dice.controller.js';
import { handleLootShortcut } from './loot/loot.controller.js';
import { handleRestChoiceShortcut, handleRestShortcut } from './rest/rest.controller.js';
import { renderHome } from '../home.controller.js';

let fabHandlersBound = false;
let lastHomeContainer = null;
let pendingFooterAction = null;

export function setLastHomeContainer(container) {
  lastHomeContainer = container;
}

export function bindGlobalFabHandlers() {
  bindFabHandlers();
}

const isHomeRoute = () => (window.location.hash.replace(/^#\/?/, '') || 'home').split(/[/?]/, 1)[0] === 'home';

async function runFooterAction(action) {
  const container = lastHomeContainer;
  const onRefresh = container ? () => renderHome(container) : null;
  const { activeCharacter } = getHomeContext();
  if ('openDice' in action) {
    handleDiceShortcut(action.openDice, {
      ...getHomeContext(),
      items: getState().cache.items || [],
      openRoller: openDiceRollerModal
    });
  } else if ('rest' in action) {
    const restContext = { activeCharacter, container, onRefresh };
    if (action.rest === 'choose') await handleRestChoiceShortcut(restContext);
    else await handleRestShortcut(action.rest, restContext);
  } else if ('addLoot' in action) {
    await handleLootShortcut({ activeCharacter, container, onRefresh });
  } else if (action.openMoney) {
    openSheetPanel(container, 'Monete');
    const dialog = document.querySelector('dialog[data-sheet-panel="Monete"]');
    dialog?.classList.add('is-silent-open');
    const selector = `dialog[data-sheet-panel="Monete"] [data-money-action="${action.openMoney}"]`;
    try {
      for (let attempt = 0; attempt < 150; attempt += 1) {
        const button = document.querySelector(selector);
        if (button && !button.disabled && button.dataset.bound) { button.click(); await new Promise((resolve) => window.setTimeout(resolve, 80)); break; }
        await new Promise((resolve) => window.setTimeout(resolve, 100));
      }
    } finally {
      dialog?.classList.remove('is-silent-open');
    }
  } else if (action.openShortcut) {
    openSheetPanel(container, action.openShortcut);
  } else if (action.compendiumView || action.journalView || action.dungeonView === 'show') {
    setFooterLoading(true);
    try { await runStageAction(action); } finally { setFooterLoading(false); }
  } else if (action.dungeonView) {
    const stage = await import('../shortcuts/dungeon/dungeonStage.controller.js');
    stage.showSheetView();
  }
}

async function runStageAction(action) {
  if (action.compendiumView) {
    const { showCompendiumView } = await import('../../compendium/compendiumStage.controller.js');
    await showCompendiumView();
  } else if (action.journalView) {
    const { showJournalView } = await import('../shortcuts/journal/journalStage.controller.js');
    await showJournalView();
  } else {
    const stage = await import('../shortcuts/dungeon/dungeonStage.controller.js');
    await stage.showDungeonView();
  }
}

// Le azioni che dipendono dalla scheda si completano dopo il ritorno alla home.
export async function runPendingFooterAction() {
  const action = pendingFooterAction;
  pendingFooterAction = null;
  if (!action) return;
  // La home viene montata nel documento solo a fine navigazione.
  for (let attempt = 0; attempt < 60 && !lastHomeContainer?.isConnected; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 50));
  }
  try {
    if (lastHomeContainer?.isConnected) await runFooterAction(action);
  } finally {
    setGlobalLoading(false);
  }
}

function bindFabHandlers() {
  if (fabHandlersBound) return;
  document.addEventListener('click', (event) => {
    const control = event.target.closest('[data-game-action]');
    if (!control) return;
    event.preventDefault();
    const action = { ...control.dataset };
    if (!('openDice' in action) && action.dungeonView !== 'hide' && !isHomeRoute()) {
      pendingFooterAction = action;
      setGlobalLoading(true);
      navigate('home');
      return;
    }
    void runFooterAction(action);
  });
  fabHandlersBound = true;
}

export function getHomeContext() {
  const state = getState();
  const { user, offline, characters, activeCharacterId } = state;
  const normalizedActiveId = normalizeCharacterId(activeCharacterId);
  const activeCharacter = characters.find((char) => normalizeCharacterId(char.id) === normalizedActiveId);
  const companions = state.cache.companions || [];
  const sheetCharacter = buildWildShapeAdjustedCharacter(activeCharacter, companions);
  return {
    activeCharacter,
    sheetCharacter,
    companions,
    canEditCharacter: Boolean(user) && !offline
  };
}

export function getConsumeInspirationHandler(character, canEditCharacter) {
  const characterId = normalizeCharacterId(character?.id);
  const allowInspiration = Boolean(character?.data?.inspiration) && canEditCharacter;
  if (!allowInspiration || !characterId) return null;
  return async () => {
    const latestCharacter = getState().characters.find((entry) => normalizeCharacterId(entry.id) === characterId) || character;
    const currentData = latestCharacter.data || {};
    if (!currentData.inspiration) return;
    await saveCharacterData(
      latestCharacter,
      { ...currentData, inspiration: false },
      'Ispirazione consumata',
      lastHomeContainer ? () => renderHome(lastHomeContainer) : null
    );
  };
}

export function openDiceRollerModal({
  title,
  mode,
  selection = null,
  allowInspiration = false,
  onConsumeInspiration = null,
  rollType = null,
  weakPoints = 0,
  characterId = null,
  historyLabel = null,
  onRollComplete = null,
  onRequestDamage = null,
  warning = null,
  allowMultipleAttacks = false
}) {
  const { activeCharacter, canEditCharacter } = getHomeContext();
  const resolvedConsumeInspiration = onConsumeInspiration
    || (allowInspiration ? getConsumeInspirationHandler(activeCharacter, canEditCharacter) : null);
  openDiceOverlay({
    keepOpen: true,
    title,
    mode,
    selection,
    allowInspiration,
    onConsumeInspiration: resolvedConsumeInspiration,
    rollType,
    weakPoints,
    characterId,
    historyLabel,
    warning,
    allowMultipleAttacks,
    onRequestDamage,
    onRollComplete
  });
}

