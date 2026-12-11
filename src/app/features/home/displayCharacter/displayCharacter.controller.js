import { openCharacterEditor } from '../../characterEditor/index.js';
import { createSheetActions } from './sheetActions.controller.js';
import { openQuickRollEditor } from '../shortcuts/shared/quickRollEditor.js';
import { bindHomeShortcuts } from '../shortcuts/shortcuts.controller.js';
import { fetchCharacters, fetchResources } from '../services/character.repository.js';
import { fetchItems } from '../shortcuts/inventory/services/inventory.repository.js';
import { fetchWallet } from '../shortcuts/inventory/wallet/services/wallet.repository.js';
import { getState, normalizeCharacterId, setActiveCharacter, setState, updateCache } from '../../../core/state/state.js';
import { createToast, openFormModal, setGlobalLoading } from '../../../shared/ui/components.js';
import { hasCatalogSelection } from '../shortcuts/resources/catalogResourceSync.js';
import { mountTabletLayout, captureSheetPanel, restoreSheetPanel, retainOpenSheetPanel } from './layout/sheetLayout.controller.js';
import { handleHitDiceShortcut } from '../footerShortcuts/rest/rest.controller.js';
import {
  bindGlobalFabHandlers,
  getHomeContext,
  openDiceRollerModal,
  setLastHomeContainer
} from '../footerShortcuts/footerShortcuts.controller.js';
import {
  buildCharacterOverview,
  buildEmptyState,
  buildHomeLayout,
  buildProficiencyOverview
} from './displayCharacter.view.js';
import { buildConceptHomeLayout, buildConceptHomeOverview } from './conceptHome.view.js';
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

const homeRenderSequences = new WeakMap();

function bindProficiencyTabs(root) {
  root?.querySelectorAll('[data-proficiency-tabs]').forEach((tabGroup) => {
    const buttons = Array.from(tabGroup.querySelectorAll('[data-proficiency-tab]'));
    const panels = Array.from(tabGroup.querySelectorAll('[data-proficiency-panel]'));
    if (!buttons.length || !panels.length) return;
    const setActiveTab = (tabKey) => {
      buttons.forEach((button) => {
        const isActive = button.dataset.proficiencyTab === tabKey;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-selected', String(isActive));
      });
      panels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.dataset.proficiencyPanel === tabKey);
      });
    };
    buttons.forEach((button) => button.addEventListener('click', () => setActiveTab(button.dataset.proficiencyTab)));
    setActiveTab(buttons.find((button) => button.classList.contains('is-active'))?.dataset.proficiencyTab ?? buttons[0].dataset.proficiencyTab);
  });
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
export async function renderHome(container, options = {}) {
  const route = window.location.hash.replace(/^#\/?/, '').split(/[/?]/, 1)[0];
  const presentation = options.presentation === 'concept' || route === 'home-concept'
    ? 'concept'
    : 'current';
  if (presentation === 'concept') container.dataset.homePresentation = 'concept';
  else delete container.dataset.homePresentation;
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
    if (!hasActive && characters.length) {
      setActiveCharacter(characters[0].id);
    }

    const resolvedActiveId = normalizeCharacterId(getState().activeCharacterId);
    const activeCharacter = characters.find((char) => normalizeCharacterId(char.id) === resolvedActiveId);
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
    ? (presentation === 'concept'
      ? buildConceptHomeOverview(sheetCharacter, canEditCharacter, items, resources, wallet)
      : buildCharacterOverview(sheetCharacter, canEditCharacter, items, companions, resources, wallet))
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
  container.innerHTML = presentation === 'concept'
    ? buildConceptHomeLayout(overview, shortcutSources)
    : buildHomeLayout(overview, shortcutSources);

  let attackShortcut = null;
  mountTabletLayout(container, {
    presentation,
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
  document.querySelector('[data-concept-profile-popover]')?.remove();
  if (presentation === 'concept') {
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
    container.querySelectorAll('[data-concept-panel]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const panelName = button.dataset.conceptPanel;
        const dialog = Array.from(container.querySelectorAll('dialog[data-sheet-panel]'))
          .find((entry) => entry.dataset.sheetPanel === panelName);
        if (!dialog || dialog.open) return;
        dialog.showModal();
        if (panelName === 'Inventario') void dialog.loadInventory?.();
      });
    });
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
  container.querySelectorAll('[data-open-quick-resources]').forEach((quickResourcesButton) => {
    quickResourcesButton.addEventListener('click', () => {
      const dialog = container.querySelector('dialog[data-sheet-panel="Abilità & Poteri"]');
      if (!dialog) return;
      dialog.showModal();
      const resourceId = quickResourcesButton.dataset.quickResourceId;
      if (resourceId) window.setTimeout(() => dialog.querySelector(`[data-resource-card="${CSS.escape(resourceId)}"]`)?.click(), 0);
    });
  });
  const quickInventoryButton = container.querySelector('[data-open-quick-inventory]');
  if (quickInventoryButton) {
    quickInventoryButton.addEventListener('click', () => {
      const dialog = container.querySelector('dialog[data-sheet-panel="Inventario"]');
      if (!dialog) return;
      dialog.showModal();
      void dialog.loadInventory?.();
    });
  }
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
  if (presentation === 'concept') {
    container.querySelectorAll('[data-concept-custom-attack]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.conceptCustomAttack);
        if (Number.isInteger(index)) attackShortcut?.openCustomAttack(index);
      });
    });
  }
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

  const backgroundButton = container.querySelector('[data-show-background]');
  if (backgroundButton) {
    backgroundButton.addEventListener('click', () => {
      openBackgroundModal(activeCharacter);
    });
  }

  const proficienciesButton = container.querySelector('[data-show-proficiencies]');
  if (proficienciesButton && activeCharacter) {
    proficienciesButton.addEventListener('click', () => {
      const content = document.createElement('div');
      content.className = 'proficiency-modal';
      content.innerHTML = buildProficiencyOverview(activeCharacter, items, canEditCharacter);
      void openFormModal({
        title: `Competenze di ${activeCharacter.name}`,
        content,
        submitLabel: 'Chiudi',
        cancelLabel: null,
        cardClass: ['modal-card--wide', 'modal-card--proficiencies'],
        onOpen: ({ modal, fieldsEl }) => {
          bindProficiencyTabs(fieldsEl);
          const submitButton = modal?.querySelector('[data-form-submit]');
          const leftActions = modal?.querySelector('.modal-footer .modal-actions__left');
          const rightActions = modal?.querySelector('.modal-footer .modal-actions__right');
          if (!submitButton || !leftActions || !rightActions) return undefined;
          submitButton.classList.remove('cb__primary');
          submitButton.classList.add('cb__ghost', 'proficiency-modal__close');
          leftActions.appendChild(submitButton);
          return () => {
            submitButton.classList.remove('cb__ghost', 'proficiency-modal__close');
            submitButton.classList.add('cb__primary');
            rightActions.appendChild(submitButton);
          };
        }
      });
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

  bindProficiencyTabs(container);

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



  container.querySelectorAll('[data-weakness-level]')
    .forEach((button) => button.addEventListener('click', async () => {
      if (!activeCharacter || !canEditCharacter) return;
      const level = Number(button.dataset.weaknessLevel);
      if (!level) return;
      const data = activeCharacter.data || {};
      const hp = data.hp || {};
      const current = Math.max(0, Math.min(6, Number(hp.weak_points) || 0));
      const nextValue = level === current ? 0 : level;
      await saveCharacterData(activeCharacter, {
        ...data,
        hp: {
          ...hp,
          weak_points: nextValue
        }
      }, 'Punti indebolimento aggiornati', () => renderHome(container));
    }));

  const avatarUpload = container.querySelector('[data-upload-avatar]');
  if (avatarUpload) {
    avatarUpload.addEventListener('click', (event) => {
      event.preventDefault();
      openAvatarModal(activeCharacter, () => renderHome(container));
    });
  }

  const avatar = avatarUpload ? null : container.querySelector('.character-avatar');
  if (avatar) {
    avatar.setAttribute('draggable', 'false');
    avatar.addEventListener('click', (event) => {
      event.preventDefault();
      openAvatarModal(activeCharacter);
    });
    avatar.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });
    avatar.addEventListener('dragstart', (event) => {
      event.preventDefault();
    });
  }

  restoreHomeScrollState(container, scrollState);
  restoreSheetPanel(container, panelContext);
  } finally {
    setGlobalLoading(false);
  }
}

export const {
  handleConditionsAction,
  handleWeaknessAction,
  handleRollAdjustmentsAction,
  handleResistancesAction,
  handleHpAction
} = createSheetActions({ renderHome, getHomeContext, openDiceRollerModal });
