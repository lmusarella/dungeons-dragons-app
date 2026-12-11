import { getState, normalizeCharacterId } from '../../../core/state/state.js';
import { navigate } from '../../../core/router/router.js';
import { openDiceOverlay } from '../../../shared/dice-roller/overlay/dice.js';
import { saveCharacterData } from '../displayCharacter/characterPersistence.controller.js';
import { buildWildShapeAdjustedCharacter } from '../displayCharacter/wildShape.controller.js';
import { handleDiceShortcut } from './dice/dice.controller.js';
import { handleLootShortcut } from './loot/loot.controller.js';
import { handleRestChoiceShortcut, handleRestShortcut } from './rest/rest.controller.js';
import { handleWalletChoiceShortcut, handleWalletShortcut } from './wallet/wallet.controller.js';
import {
  handleConditionsAction,
  handleHpAction,
  handleResistancesAction,
  handleRollAdjustmentsAction,
  renderHome
} from '../home.controller.js';

let fabHandlersBound = false;
let lastHomeContainer = null;

export function setLastHomeContainer(container) {
  lastHomeContainer = container;
}

export function bindGlobalFabHandlers() {
  bindFabHandlers();
}

function bindFabHandlers() {
  if (fabHandlersBound) return;
  document.addEventListener('click', async (event) => {
    const gameAction = event.target.closest('[data-game-action]');
    if (!gameAction) return;
    const hpButton = event.target.closest('[data-hp-action]');
    const moneyButton = event.target.closest('[data-money-action]');
    const restButton = event.target.closest('[data-rest]');
    const diceButton = event.target.closest('[data-open-dice]');
    const lootButton = event.target.closest('[data-add-loot]');
    const conditionsButton = event.target.closest('[data-edit-conditions]');
    const resistancesButton = event.target.closest('[data-edit-resistances]');
    const rollAdjustmentsButton = event.target.closest('[data-edit-roll-adjustments]');
    const navigationButton = event.target.closest('[data-navigate]');
    if (!hpButton && !moneyButton && !restButton && !diceButton && !lootButton && !conditionsButton && !resistancesButton && !rollAdjustmentsButton && !navigationButton) return;
    event.preventDefault();
    if (navigationButton) {
      navigate(navigationButton.dataset.navigate);
      return;
    }
    const container = lastHomeContainer ?? null;
    if (hpButton) {
      await handleHpAction(hpButton.dataset.hpAction, container);
      return;
    }
    if (moneyButton) {
      const route = window.location.hash.replace('#/', '') || 'home';
      if (route === 'inventory') {
        return;
      }
      const { activeCharacter, canEditCharacter } = getHomeContext();
      const walletContext = {
        activeCharacter,
        canEditCharacter,
        onRefresh: container ? () => renderHome(container) : null
      };
      if (moneyButton.dataset.moneyAction === 'choose') await handleWalletChoiceShortcut(walletContext);
      else await handleWalletShortcut(moneyButton.dataset.moneyAction, walletContext);
      return;
    }
    if (restButton) {
      const { activeCharacter } = getHomeContext();
      const restContext = {
        activeCharacter,
        container,
        onRefresh: container ? () => renderHome(container) : null
      };
      if (restButton.dataset.rest === 'choose') await handleRestChoiceShortcut(restContext);
      else await handleRestShortcut(restButton.dataset.rest, restContext);
      return;
    }
    if (diceButton) {
      const context = getHomeContext();
      handleDiceShortcut(diceButton.dataset.openDice, {
        ...context,
        items: getState().cache.items || [],
        openRoller: openDiceRollerModal
      });
      return;
    }
    if (lootButton) {
      const { activeCharacter } = getHomeContext();
      await handleLootShortcut({
        activeCharacter,
        container,
        onRefresh: container ? () => renderHome(container) : null
      });
      return;
    }
    if (conditionsButton) {
      await handleConditionsAction(container);
      return;
    }
    if (resistancesButton) {
      await handleResistancesAction(container);
      return;
    }
    if (rollAdjustmentsButton) {
      await handleRollAdjustmentsAction(container);
    }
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
  warning = null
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
    onRollComplete
  });
}

