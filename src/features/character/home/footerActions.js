import { getState, normalizeCharacterId } from '../../../app/state.js';
import { openDiceOverlay } from '../../dice-roller/overlay/dice.js';
import { saveCharacterData } from './data.js';
import { buildWildShapeAdjustedCharacter } from './flows/wildShapeFlow.js';
import { handleDiceShortcut } from '../../homeFooterShortcuts/dice/actions.js';
import { handleLootShortcut } from '../../homeFooterShortcuts/loot/actions.js';
import { handleRestShortcut } from '../../homeFooterShortcuts/rest/actions.js';
import { handleWalletShortcut } from '../../homeFooterShortcuts/wallet/actions.js';
import { buildAttackRollOptions } from '../../homeShortcuts/attacks/controller.js';
import {
  buildSkillRollOptions,
  buildSpecialSkillRollOptions,
  buildSpellAttackRollOptions,
  handleConditionsAction,
  handleHpAction,
  handleResistancesAction,
  handleRollAdjustmentsAction,
  renderHome
} from '../home.js';
import { buildSavingThrowRollOptions } from '../../homeShortcuts/savingThrows/model.js';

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
    if (!hpButton && !moneyButton && !restButton && !diceButton && !lootButton && !conditionsButton && !resistancesButton && !rollAdjustmentsButton) return;
    event.preventDefault();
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
      await handleWalletShortcut(moneyButton.dataset.moneyAction, {
        activeCharacter,
        canEditCharacter,
        onRefresh: container ? () => renderHome(container) : null
      });
      return;
    }
    if (restButton) {
      const { activeCharacter } = getHomeContext();
      await handleRestShortcut(restButton.dataset.rest, {
        activeCharacter,
        container,
        onRefresh: container ? () => renderHome(container) : null
      });
      return;
    }
    if (diceButton) {
      openHomeDiceShortcut(diceButton.dataset.openDice);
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

export function openHomeDiceShortcut(type) {
  const context = getHomeContext();
  handleDiceShortcut(type, {
    ...context,
    items: getState().cache.items || [],
    buildSavingThrows: buildSavingThrowRollOptions,
    buildSkills: buildSkillRollOptions,
    buildSpecialSkills: buildSpecialSkillRollOptions,
    buildAttacks: buildAttackRollOptions,
    buildSpellAttacks: buildSpellAttackRollOptions,
    onConsumeInspiration: getConsumeInspirationHandler(context.activeCharacter, context.canEditCharacter),
    openRoller: openDiceRollerModal
  });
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
