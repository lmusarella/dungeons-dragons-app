import { openCharacterEditor } from '../../characterEditor/index.js';
import { createSheetActions } from './sheetActions.controller.js';
import { openQuickRollEditor } from '../shortcuts/shared/quickRollEditor.js';
import { bindHomeShortcuts } from '../shortcuts/shortcuts.controller.js';
import { fetchCharacters, fetchResources } from '../services/character.repository.js';
import { fetchItems } from '../shortcuts/inventory/services/inventory.repository.js';
import { fetchWallet } from '../shortcuts/inventory/wallet/services/wallet.repository.js';
import { navigate } from '../../../core/router/router.js';
import { getState, normalizeCharacterId, setActiveCharacter, setState, updateCache } from '../../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../../shared/ui/components.js';
import { hasCatalogSelection } from '../shortcuts/resources/catalogResourceSync.js';
import { mountTabletLayout, captureSheetPanel, restoreSheetPanel, retainOpenSheetPanel, openSheetPanel } from './layout/sheetLayout.controller.js';
import { handleHitDiceShortcut } from '../footerShortcuts/rest/rest.controller.js';
import {
  bindGlobalFabHandlers,
  getHomeContext,
  openDiceRollerModal,
  runPendingFooterAction,
  setLastHomeContainer
} from '../footerShortcuts/footerShortcuts.controller.js';
import { buildConceptHomeLayout, buildConceptHomeOverview, buildEmptyState } from './conceptHome.view.js';
import { buildHomeShortcutSources } from '../shortcuts/shortcuts.view.js';
import { buildAttackSection } from '../shortcuts/attacks/index.js';
import { buildSpellSection } from '../shortcuts/spells/index.js';
import { buildResourceSections } from '../shortcuts/resources/index.js';
import { buildSavingThrowSection } from '../shortcuts/savingThrows/index.js';
import { buildSkillList, buildSpecialSkillList } from '../shortcuts/skills/index.js';
import { fetchCompanions } from '../shortcuts/familiars/services/familiars.repository.js';
import { fetchCharacterSpells } from '../services/spellbook.repository.js';
import { dedupeCharacterSpells } from '../shortcuts/spells/preparation.js';
import { buildWildShapeAdjustedCharacter, openWildShapePicker } from './wildShape.controller.js';
import { mapCharacterSpellRowToSpell } from '../shortcuts/spells/spells.model.js';
import { openSharedSpellPicker } from '../shortcuts/spells/picker.js';
import { openAvatarModal, openBackgroundModal } from '../modals/character/characterModal.controller.js';
import { saveCharacterData } from './characterPersistence.controller.js';
import { getCharacterProgression } from '../../dndCatalog/services/catalogRelations.repository.js';
import { resolveCharacterFeatureMechanics } from '../../../shared/utils/featureMechanicsResolver.js';
import { buildFeatureRollTables } from '../shortcuts/resources/resources.view.js';
import {
  formatSigned,
  getAbilityModifier,
  normalizeNumber
} from '../../../shared/utils/character.js';
import { applyStartingEquipmentOnce } from '../../startingEquipment/startingEquipment.controller.js';

const homeRenderSequences = new WeakMap();
// A WeakSet (not a data attribute): route containers are cloned from the outlet and would inherit the flag.
const detailBoundContainers = new WeakSet();
const DETAIL_PANELS = Object.freeze([
  ['.concept-attacks', 'Attacchi'],
  ['.concept-resources', 'Abilità & Poteri'],
  ['.concept-spells', 'Lancia incantesimi'],
  ['.concept-equipment', 'Inventario']
]);

// Card details open inside their shortcut dialog (larger view) instead of a standalone modal:
// the dialog is opened first, so the detail handlers present their content inline.
function bindDetailsInShortcuts(container) {
  if (detailBoundContainers.has(container)) return;
  detailBoundContainers.add(container);
  container.addEventListener('click', (event) => {
    const detail = event.target.closest('[data-concept-card-detail], [data-concept-attack-detail], [data-concept-custom-attack]');
    const panel = detail && DETAIL_PANELS.find(([selector]) => detail.closest(selector));
    if (panel) openSheetPanel(container, panel[1]);
  }, true);
}

function captureHomeScrollState(container) {
  if (!container || !container.querySelector('.home-layout')) return null;
  return {
    windowX: window.scrollX || 0,
    windowY: window.scrollY || 0,
    panels: Array.from(container.querySelectorAll('.home-scroll-body'))
      .map((element, index) => ({
        index,
        top: element.scrollTop || 0,
        left: element.scrollLeft || 0
      }))
  };
}

function restoreHomeScrollState(container, scrollState) {
  if (!container || !scrollState) return;
  const restore = () => {
    const panels = Array.from(container.querySelectorAll('.home-scroll-body'));
    scrollState.panels.forEach((entry) => {
      const panel = panels[entry.index];
      if (!panel) return;
      panel.scrollTop = entry.top;
      panel.scrollLeft = entry.left;
    });
    window.scrollTo(scrollState.windowX, scrollState.windowY);
  };
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(restore);
  } else {
    setTimeout(restore, 0);
  }
}
function bindProfileTooltips(container) {
  document.querySelector('[data-concept-profile-popover]')?.remove();
  const profilePopover = document.createElement('div');
  profilePopover.className = 'concept-profile-popover';
  profilePopover.dataset.conceptProfilePopover = '';
  profilePopover.setAttribute('role', 'tooltip');
  profilePopover.hidden = true;
  document.body.append(profilePopover);
  const positionProfileTooltip = (card) => {
    const tooltipSource = card.querySelector('.concept-profile-card__tooltip');
    if (!tooltipSource) return;
    profilePopover.textContent = tooltipSource.textContent;
    profilePopover.hidden = false;
    const cardRect = card.getBoundingClientRect();
    const tooltipWidth = 210;
    const tooltipHeight = 52;
    const viewportGap = 8;
    const cardGap = 10;
    let placement = 'right';
    let left = cardRect.right + cardGap;
    let top = cardRect.top + ((cardRect.height - tooltipHeight) / 2);
    if (left + tooltipWidth > window.innerWidth - viewportGap) {
      placement = 'left';
      left = cardRect.left - tooltipWidth - cardGap;
    }
    if (left < viewportGap) {
      placement = 'bottom';
      left = cardRect.left + ((cardRect.width - tooltipWidth) / 2);
      top = cardRect.bottom + cardGap;
    }
    left = Math.max(viewportGap, Math.min(left, window.innerWidth - tooltipWidth - viewportGap));
    top = Math.max(viewportGap, Math.min(top, window.innerHeight - tooltipHeight - viewportGap));
    profilePopover.dataset.placement = placement;
    profilePopover.style.setProperty('--profile-tooltip-left', `${Math.round(left)}px`);
    profilePopover.style.setProperty('--profile-tooltip-top', `${Math.round(top)}px`);
  };
  container.querySelectorAll('.concept-profile-card').forEach((card) => {
    card.addEventListener('mouseenter', () => positionProfileTooltip(card));
    card.addEventListener('focusin', () => positionProfileTooltip(card));
    card.addEventListener('click', () => positionProfileTooltip(card));
    card.addEventListener('mouseleave', () => {
      if (document.activeElement !== card) profilePopover.hidden = true;
    });
    card.addEventListener('focusout', () => { profilePopover.hidden = true; });
  });
}

function bindConceptFilters(container) {
  const applyConceptFilters = (sectionName) => {
    const section = container.querySelector(`.concept-${CSS.escape(sectionName)}`);
    if (!section) return;
    const activeFilters = Array.from(section.querySelectorAll('[data-concept-filter-key][aria-pressed="true"]'))
      .map((control) => ({ key: control.dataset.conceptFilterKey, value: control.dataset.conceptFilterValue }));
    section.querySelectorAll('[data-concept-filter-card]').forEach((card) => {
      card.hidden = activeFilters.some((filter) => card.dataset[`conceptFilter${filter.key[0].toUpperCase()}${filter.key.slice(1)}`] !== filter.value);
    });
  };
  container.querySelectorAll('[data-concept-filter-section]').forEach((button) => {
    button.addEventListener('click', () => {
      const sectionName = button.dataset.conceptFilterSection;
      const key = button.dataset.conceptFilterKey;
      const nextPressed = button.getAttribute('aria-pressed') !== 'true';
      container.querySelectorAll(`[data-concept-filter-section="${CSS.escape(sectionName)}"][data-concept-filter-key="${CSS.escape(key)}"]`)
        .forEach((control) => control.setAttribute('aria-pressed', 'false'));
      button.setAttribute('aria-pressed', String(nextPressed));
      applyConceptFilters(sectionName);
    });
  });
}

export async function renderHome(container) {
  const renderSequence = (homeRenderSequences.get(container) || 0) + 1;
  homeRenderSequences.set(container, renderSequence);
  const scrollState = captureHomeScrollState(container);
  const panelContext = captureSheetPanel(container);

  setLastHomeContainer(container);
  const state = getState();
  const { user, offline } = state;
  const loadingErrors = [];

  setGlobalLoading(true);
  try {
    let characters = state.characters;
    if (!offline && user) {
      try {
        characters = await fetchCharacters(user.id);
        setState({ characters });
      } catch (error) {
        console.warn('Aggiornamento personaggi non riuscito, uso i dati locali', error);
        if (!characters.length) loadingErrors.push('Errore caricamento personaggi');
      }
    }

    const activeId = normalizeCharacterId(state.activeCharacterId);
    const hasActive = characters.some((char) => normalizeCharacterId(char.id) === activeId);
    if (!hasActive) {
      if (activeId) setActiveCharacter(null);
      navigate('characters');
      return;
    }

    const resolvedActiveId = normalizeCharacterId(getState().activeCharacterId);
    let activeCharacter = characters.find((char) => normalizeCharacterId(char.id) === resolvedActiveId);
    const startingEquipment = activeCharacter?.data?.starting_equipment;
    if (!offline && startingEquipment?.status === 'partial') {
      try {
        const reconciled = await applyStartingEquipmentOnce(activeCharacter, startingEquipment);
        activeCharacter = { ...activeCharacter, data: { ...activeCharacter.data, starting_equipment: reconciled } };
        characters = characters.map((character) => normalizeCharacterId(character.id) === resolvedActiveId ? activeCharacter : character);
        setState({ characters });
      } catch (error) {
        console.warn('Riconciliazione equipaggiamento iniziale non riuscita', error);
        if (error?.record) {
          activeCharacter = { ...activeCharacter, data: { ...activeCharacter.data, starting_equipment: error.record } };
          characters = characters.map((character) => normalizeCharacterId(character.id) === resolvedActiveId ? activeCharacter : character);
          setState({ characters });
        }
      }
    }
    const canCreateCharacter = Boolean(user) && !offline;
    const canManageResources = Boolean(user) && !offline;
    const canEditCharacter = Boolean(user) && !offline;

    let resources = Array.isArray(state.cache.resources) ? state.cache.resources : [];
    let items = Array.isArray(state.cache.items) ? state.cache.items : [];
    let wallet = state.cache.wallet || null;
    let companions = Array.isArray(state.cache.companions) ? state.cache.companions : [];
    let featureMechanics = [];
    if (!offline && activeCharacter) {
      const characterLevel = Number(activeCharacter.data?.level) || 1;
      const catalogProgressionRequest = activeCharacter.data?.shared_class_id || activeCharacter.data?.shared_subclass_id
        ? getCharacterProgression({
          classId: activeCharacter.data?.shared_class_id,
          subclassId: activeCharacter.data?.shared_subclass_id,
          level: characterLevel,
          classLevel: characterLevel,
          rulesVersion: String(activeCharacter.data?.rules_version || activeCharacter.system || '2014').replace(/\D/g, '') || '2014'
        })
        : Promise.resolve({ automaticGrants: [], choiceGroups: [] });
      const [resourcesResult, itemsResult, walletResult, characterSpellsResult, companionsResult, progressionResult] = await Promise.allSettled([
        fetchResources(activeCharacter.id),
        fetchItems(activeCharacter.id),
        fetchWallet(activeCharacter.id),
        fetchCharacterSpells(activeCharacter.id),
        fetchCompanions(activeCharacter.id),
        catalogProgressionRequest
      ]);
    if (resourcesResult.status === 'fulfilled') {
      resources = resourcesResult.value;
      updateCache('resources', resources);
    } else {
      console.warn('Aggiornamento risorse non riuscito, uso i dati locali', resourcesResult.reason);
      if (!resources.length) loadingErrors.push('Errore caricamento risorse');
    }
    if (itemsResult.status === 'fulfilled') {
      items = itemsResult.value;
      updateCache('items', items);
    } else {
      console.warn('Aggiornamento equipaggiamento non riuscito, uso i dati locali', itemsResult.reason);
      if (!items.length) loadingErrors.push('Errore caricamento equip');
    }
    if (walletResult.status === 'fulfilled') {
      wallet = walletResult.value;
      updateCache('wallet', wallet);
    } else {
      console.warn('Aggiornamento monete non riuscito, uso i dati locali', walletResult.reason);
    }
    if (companionsResult.status === 'fulfilled') {
      companions = companionsResult.value || [];
      updateCache('companions', companions);
    } else {
      console.warn('Aggiornamento forme animali non riuscito, uso i dati locali', companionsResult.reason);
      if (!companions.length) loadingErrors.push('Errore caricamento forme animali');
    }
    if (characterSpellsResult.status === 'fulfilled') {
      const linkedSpells = (characterSpellsResult.value || [])
        .map((row) => mapCharacterSpellRowToSpell(row))
        .filter(Boolean);
      if (linkedSpells.length) {
        const currentSpells = Array.isArray(activeCharacter.data?.spells) ? activeCharacter.data.spells : [];
        const linkedToMerge = activeCharacter.data?.spell_preparation_synced
          ? linkedSpells.filter((linkedSpell) => currentSpells.some((spell) => (
            (spell.shared_spell_id && String(spell.shared_spell_id) === String(linkedSpell.shared_spell_id))
            || (!spell.shared_spell_id && spell.source_key && linkedSpell.source_key
              && String(spell.source_key) === String(linkedSpell.source_key)
              && String(spell.rules_version || '') === String(linkedSpell.rules_version || ''))
          )))
          : linkedSpells;
        const merged = dedupeCharacterSpells([...currentSpells, ...linkedToMerge]);
        activeCharacter.data = { ...(activeCharacter.data || {}), spells: merged };
      }
    }
    if (progressionResult.status === 'fulfilled') {
      featureMechanics = resolveCharacterFeatureMechanics(progressionResult.value, activeCharacter);
    } else {
      console.warn('Meccaniche delle capacità non disponibili', progressionResult.reason);
    }
  }

  // A newer refresh owns the screen. The stale one must never rebuild shortcuts or footer.
  if (homeRenderSequences.get(container) !== renderSequence) return;
  loadingErrors.forEach((message) => createToast(message, 'error'));

  const sheetCharacter = buildWildShapeAdjustedCharacter(activeCharacter, companions);

  retainOpenSheetPanel(container);
  const noCharacterMessage = '<p>Nessun personaggio selezionato.</p>';
  const resourceContent = `
    ${buildFeatureRollTables(featureMechanics)}
    ${activeCharacter
    ? buildResourceSections(resources.map((resource) => ({
      ...resource,
      child_resource_count: resources.filter((entry) => String(entry.parent_resource_id) === String(resource.id)).length
    })), canManageResources)
    : noCharacterMessage}
    ${activeCharacter && !canManageResources ? '<p class="muted">Connettiti per aggiungere nuove risorse.</p>' : ''}
  `;
  const overview = sheetCharacter
    ? buildConceptHomeOverview(sheetCharacter, canEditCharacter, items, resources, wallet)
    : buildEmptyState(canCreateCharacter, offline);
  const shortcutSources = buildHomeShortcutSources({
    savingThrows: sheetCharacter ? buildSavingThrowSection(sheetCharacter, canEditCharacter) : noCharacterMessage,
    skills: sheetCharacter ? buildSkillList(sheetCharacter, canEditCharacter) : noCharacterMessage,
    specialSkills: sheetCharacter ? buildSpecialSkillList(sheetCharacter) : noCharacterMessage,
    attacks: activeCharacter
      ? buildAttackSection(sheetCharacter, items || [], companions, canEditCharacter)
      : noCharacterMessage,
    spells: activeCharacter?.data?.is_spellcaster ? buildSpellSection(activeCharacter, canEditCharacter) : '',
    resources: resourceContent,
    canPrepareSpells: Boolean(activeCharacter?.data?.spellcasting?.can_prepare),
    canAddSpells: Boolean(activeCharacter && canEditCharacter),
    canSyncResources: Boolean(activeCharacter && canManageResources && hasCatalogSelection(activeCharacter)),
    canAddResources: Boolean(activeCharacter && canManageResources)
  });
  container.innerHTML = buildConceptHomeLayout(overview, shortcutSources);
  bindDetailsInShortcuts(container);

  let attackShortcut = null;
  mountTabletLayout(container, {
    characterName: activeCharacter?.name || '',
    proficiencyBonus: formatSigned(normalizeNumber(activeCharacter?.data?.proficiency_bonus)),
    abilityModifiers: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map((key) => [
      key,
      formatSigned(getAbilityModifier(activeCharacter?.data?.abilities?.[key]))
    ])),
    onRefresh: () => renderHome(container),
    onAddRoll: container.querySelector('[data-edit-character]') ? kind => openQuickRollEditor(activeCharacter, kind, () => renderHome(container)) : null,
    onConfigureAttack: container.querySelector('[data-edit-character]') ? () => attackShortcut?.configure() : null,
    onOpenAttack: (index) => attackShortcut?.openCustomAttack(index)
  });
  bindProfileTooltips(container);
  container.querySelectorAll('[data-concept-panel]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      openSheetPanel(container, button.dataset.conceptPanel);
    });
  });
  bindConceptFilters(container);
  attackShortcut = bindHomeShortcuts({
    container,
    character: activeCharacter,
    sheetCharacter,
    items,
    companions,
    resources,
    featureMechanics,
    canEditCharacter,
    canManageResources,
    openRoller: openDiceRollerModal,
    openSpellPicker: openSharedSpellPicker,
    onRefresh: () => renderHome(container)
  });
  container.querySelectorAll('[data-concept-custom-attack]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.conceptCustomAttack);
      if (Number.isInteger(index)) attackShortcut?.openCustomAttack(index);
    });
  });
  bindGlobalFabHandlers();

  const createButton = container.querySelector('[data-create-character]');
  if (createButton) {
    createButton.addEventListener('click', () => {
      openCharacterEditor(user, () => renderHome(container));
    });
  }

  const editButton = container.querySelector('[data-edit-character]');
  if (editButton) {
    editButton.addEventListener('click', () => {
      openCharacterEditor(user, () => renderHome(container), activeCharacter);
    });
  }

  container.querySelector('[data-edit-extra-conditions]')?.addEventListener('click', () => {
    void handleExtraConditionsAction(container);
  });

  const backgroundButton = container.querySelector('[data-show-background]');
  if (backgroundButton) {
    backgroundButton.addEventListener('click', () => {
      openBackgroundModal(activeCharacter);
    });
  }

  const conditionsButton = container.querySelector('[data-edit-conditions]');
  if (conditionsButton) {
    conditionsButton.addEventListener('click', async () => {
      await handleConditionsAction(container);
    });
  }
  const weaknessButton = container.querySelector('[data-edit-weakness]');
  if (weaknessButton) {
    weaknessButton.addEventListener('click', async () => {
      await handleWeaknessAction(container);
    });
  }


  const inspirationButton = container.querySelector('[data-toggle-inspiration]');
  if (inspirationButton && activeCharacter && canEditCharacter) {
    inspirationButton.addEventListener('click', async () => {
      const currentData = activeCharacter.data || {};
      const nextData = {
        ...currentData,
        inspiration: !currentData.inspiration
      };
      await saveCharacterData(activeCharacter, nextData, 'Ispirazione aggiornata', () => renderHome(container));
    });
  }

  const concentrationButton = container.querySelector('[data-toggle-concentration]');
  if (concentrationButton && activeCharacter && canEditCharacter) {
    concentrationButton.addEventListener('click', async () => {
      const currentData = activeCharacter.data || {};
      const nextData = {
        ...currentData,
        concentration_active: !currentData.concentration_active
      };
      await saveCharacterData(activeCharacter, nextData, 'Concentrazione aggiornata', () => renderHome(container));
    });
  }

  container.querySelectorAll('[data-open-wild-shape]')
    .forEach((button) => button.addEventListener('click', () => {
      if (!activeCharacter || !canEditCharacter) return;
      void openWildShapePicker({
        character: activeCharacter,
        companions,
        onRefresh: () => renderHome(container)
      });
    }));

  container.querySelectorAll('[data-hp-action]')
    .forEach((button) => button.addEventListener('click', async () => {
      await handleHpAction(button.dataset.hpAction, container);
    }));

  container.querySelectorAll('[data-roll-hit-dice]')
    .forEach((button) => button.addEventListener('click', async () => {
      await handleHitDiceShortcut(activeCharacter, {
        canEditCharacter,
        onRefresh: () => renderHome(container)
      });
    }));



  const avatarUpload = container.querySelector('[data-upload-avatar]');
  if (avatarUpload) {
    avatarUpload.addEventListener('click', (event) => {
      event.preventDefault();
      openAvatarModal(activeCharacter, () => renderHome(container));
    });
  }

  restoreHomeScrollState(container, scrollState);
  restoreSheetPanel(container, panelContext);
  void runPendingFooterAction();
  } finally {
    setGlobalLoading(false);
  }
}

export const {
  handleConditionsAction,
  handleWeaknessAction,
  handleRollAdjustmentsAction,
  handleResistancesAction,
  handleExtraConditionsAction,
  handleHpAction
} = createSheetActions({ renderHome, getHomeContext, openDiceRollerModal });
