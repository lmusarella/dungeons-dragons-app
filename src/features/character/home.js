import { openEquipmentItemDetail } from './home/itemDetail.js';
import { openQuickRollEditor } from './home/quickRollEditor.js';
import { bindAttackShortcut } from '../homeShortcuts/attacks/controller.js';
import { fetchCharacters, fetchResources } from './characterApi.js';
import { fetchItems, updateItem } from '../homeShortcuts/inventory/inventoryApi.js';
import { getState, normalizeCharacterId, setActiveCharacter, setState, updateCache } from '../../app/state.js';
import { buildSelect, createToast, openConfirmModal, openFormModal, setGlobalLoading } from '../../ui/components.js';
import { cacheSnapshot } from '../../lib/offline/cache.js';
import { hasCatalogSelection, syncCatalogResources } from './catalogResourceSync.js';
import { openCharacterDrawer } from './home/characterDrawer.js';
import { presentSheetDetail } from './home/sheetDetail.js';
import { openGeneralModifierEditor } from './home/generalModifiers.js';
import { mountTabletLayout, captureSheetPanel, restoreSheetPanel, retainOpenSheetPanel } from './home/tabletLayout.js';
import { handleHitDiceShortcut } from '../homeFooterShortcuts/rest/actions.js';
import {
  bindGlobalFabHandlers,
  getHomeContext,
  openDiceRollerModal,
  openHomeDiceShortcut,
  setLastHomeContainer
} from './home/footerActions.js';
export { bindGlobalFabHandlers } from './home/footerActions.js';
import {
  buildAttackSection,
  buildCharacterOverview,
  buildEmptyState,
  buildProficiencyOverview,
  buildResourceSections,
  buildSavingThrowSection,
  buildSkillList,
  buildSpecialSkillList,
  buildSpellSection
} from './home/sections.js';
import { openItemModal } from '../homeShortcuts/inventory/modals.js';
import { getWeightUnit } from '../homeShortcuts/inventory/utils.js';
import { fetchCompanions } from '../homeShortcuts/familiars/api.js';
import { fetchCharacterSpells } from './spellbookApi.js';
import { dedupeCharacterSpells } from '../homeShortcuts/spells/preparation.js';
import { getActiveWildShape } from './statBlocks.js';
import { buildWildShapeAdjustedCharacter, openWildShapePicker } from './home/flows/wildShapeFlow.js';
import { mapCharacterSpellRowToSpell } from '../homeShortcuts/spells/model.js';
import { bindSpellShortcut } from '../homeShortcuts/spells/controller.js';
import { openSharedSpellPicker } from '../homeShortcuts/spells/picker.js';
import { bindResourcesShortcut } from '../homeShortcuts/resources/controller.js';
import { bindSavingThrowsShortcut } from '../homeShortcuts/savingThrows/controller.js';
import { buildSavingThrowRollOptions } from '../homeShortcuts/savingThrows/model.js';
export { openSharedSpellPicker } from '../homeShortcuts/spells/picker.js';
export { buildSavingThrowRollOptions } from '../homeShortcuts/savingThrows/model.js';
import {
  getAttackRollAdjustmentEntries,
  getAutomaticAttackRollEffects,
  getAutomaticRollEffects,
  getAutomaticSkillRollEffects,
  getAutomaticSpecialSkillRollEffects,
  getManualRollAdjustment,
  resolveRollModeEffects,
  rollAdjustmentSourceOptions
} from './home/flows/rollRules.js';
import {
  openAvatarModal,
  openBackgroundModal,
  openConditionsModal,
  openWeaknessModal,
  openResourceDrawer
} from './home/modals.js';
import { saveCharacterData } from './home/data.js';
import { buildHpActionFields } from './home/hpModal.js';
import { abilityShortLabel, damageTypeList, savingThrowList, skillList } from './home/constants.js';
import { getCharacterProgression } from '../dndCatalog/catalogRelations.js';
import { resolveCharacterFeatureMechanics } from './featureMechanicsResolver.js';
import { buildFeatureRollTables } from './home/featureRollTables.js';
import {
  calculateSkillModifier,
  formatSigned,
  getAbilityModifier,
  getHitDiceSides,
  normalizeNumber,
  rollDie
} from './home/utils.js';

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
    panels: Array.from(container.querySelectorAll('.home-scroll-body, .home-scroll-panel'))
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
    const panels = Array.from(container.querySelectorAll('.home-scroll-body, .home-scroll-panel'));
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
      await cacheSnapshot({ characters });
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
    const [resourcesResult, itemsResult, characterSpellsResult, companionsResult, progressionResult] = await Promise.allSettled([
      fetchResources(activeCharacter.id),
      fetchItems(activeCharacter.id),
      fetchCharacterSpells(activeCharacter.id),
      fetchCompanions(activeCharacter.id),
      catalogProgressionRequest
    ]);
    const snapshot = {};
    if (resourcesResult.status === 'fulfilled') {
      resources = resourcesResult.value;
      updateCache('resources', resources);
      snapshot.resources = resources;
    } else {
      console.warn('Aggiornamento risorse non riuscito, uso i dati locali', resourcesResult.reason);
      if (!resources.length) loadingErrors.push('Errore caricamento risorse');
    }
    if (itemsResult.status === 'fulfilled') {
      items = itemsResult.value;
      updateCache('items', items);
      snapshot.items = items;
    } else {
      console.warn('Aggiornamento equipaggiamento non riuscito, uso i dati locali', itemsResult.reason);
      if (!items.length) loadingErrors.push('Errore caricamento equip');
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
    if (Object.keys(snapshot).length) {
      await cacheSnapshot(snapshot);
    }
  }

  // A newer refresh owns the screen. The stale one must never rebuild shortcuts or footer.
  if (homeRenderSequences.get(container) !== renderSequence) return;
  loadingErrors.forEach((message) => createToast(message, 'error'));

  const sheetCharacter = buildWildShapeAdjustedCharacter(activeCharacter, companions);

  retainOpenSheetPanel(container);
  container.innerHTML = `
    <div class="home-layout">
      <div class="home-column home-column--left">
        <section class="card home-card home-section home-feature-panel home-feature-panel--saves">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Tiri salvezza</p>
              <h3></h3>
            </div>
            <div class="actions">
              <button class="icon-button" data-open-dice="saving-throws" aria-label="Lancia dadi tiri salvezza">
                <span aria-hidden="true">🎲</span>
              </button>
            </div>
          </header>
          ${sheetCharacter ? buildSavingThrowSection(sheetCharacter, canEditCharacter) : '<p>Nessun personaggio selezionato.</p>'}
        </section>
        <section class="card home-card home-section home-scroll-panel home-feature-panel home-feature-panel--skills">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Abilità</p>            
            </div>
            <div class="actions">
              <button class="icon-button" data-open-dice="skills" aria-label="Lancia dadi abilità">
                <span aria-hidden="true">🎲</span>
              </button>
            </div>
          </header>
          <div class="home-scroll-body">
            ${sheetCharacter ? buildSkillList(sheetCharacter, canEditCharacter) : '<p>Nessun personaggio selezionato.</p>'}
          </div>
        </section>
        <section class="card home-card home-section home-scroll-panel home-feature-panel home-feature-panel--special-skills">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Tiri abilità speciali</p>
            </div>
            <div class="actions">
              <button class="icon-button" data-open-dice="special-skills" aria-label="Lancia dadi abilità speciali">
                <span aria-hidden="true">🎲</span>
              </button>
            </div>
          </header>
          <div class="home-scroll-body">
            ${sheetCharacter ? buildSpecialSkillList(sheetCharacter) : '<p>Nessun personaggio selezionato.</p>'}
          </div>
        </section>
      </div>
      <div class="home-column home-column--center">
        <section class="card home-card home-section character-sheet-card">
          ${sheetCharacter ? buildCharacterOverview(sheetCharacter, canEditCharacter, items, companions) : buildEmptyState(canCreateCharacter, offline)}
        </section>
      </div>
      <div class="home-column home-column--right">
        <section class="card home-card home-section home-scroll-panel home-feature-panel home-feature-panel--attacks">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Attacchi</p>
            </div>
            <div class="actions">
              <button class="icon-button icon-button--dice" data-open-dice="attack-roll" aria-label="Lancia dadi attacchi">
                <span aria-hidden="true">🎲</span>
              </button>
            </div>
          </header>
          <div class="home-scroll-body">
            ${activeCharacter
    ? buildAttackSection(sheetCharacter, items || [], companions, canEditCharacter)
    : '<p>Nessun personaggio selezionato.</p>'}
          </div>
        </section>
        ${activeCharacter?.data?.is_spellcaster ? `
        <section class="card home-card home-section home-scroll-panel home-feature-panel home-feature-panel--spells">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Incantesimi</p>
            </div>
            <div class="actions">
              ${activeCharacter?.data?.spellcasting?.can_prepare ? `
                <button class="icon-button icon-button--spell-prepare" type="button" data-open-prepared-spells aria-label="Prepara incantesimi" title="Prepara incantesimi">
                  <span aria-hidden="true">📖</span>
                </button>
              ` : ''}
              ${activeCharacter && canEditCharacter ? `
                <button class="icon-button icon-button--add icon-button--section-add" type="button" data-add-spell aria-label="Aggiungi incantesimo">
                  <span aria-hidden="true">+</span>
                </button>
              ` : ''}
            </div>
          </header>
          <div class="home-scroll-body">
            ${buildSpellSection(activeCharacter, canEditCharacter)}
          </div>
        </section>
        ` : ''}
        <section class="card home-card home-section home-scroll-panel home-feature-panel home-feature-panel--resources">
          <header class="card-header home-feature-header">
            <div>
              <p class="eyebrow">Risorse</p>           
            </div>
            ${activeCharacter && canManageResources && hasCatalogSelection(activeCharacter) ? `
              <button class="icon-button" data-sync-catalog-resources aria-label="Sincronizza risorse dal catalogo" title="Sincronizza risorse dal catalogo">
                <span aria-hidden="true">⟳</span>
              </button>
            ` : ''}
            ${activeCharacter && canManageResources ? `
              <button class="icon-button icon-button--add" data-add-resource aria-label="Nuova risorsa">
                <span aria-hidden="true">+</span>
              </button>
            ` : ''}
          </header>
          <div class="home-scroll-body home-scroll-body--resources">
            ${buildFeatureRollTables(featureMechanics)}
            ${activeCharacter
    ? buildResourceSections(resources.map((resource) => ({
      ...resource,
      child_resource_count: resources.filter((entry) => String(entry.parent_resource_id) === String(resource.id)).length
    })), canManageResources)
    : '<p>Nessun personaggio selezionato.</p>'}
            ${activeCharacter && !canManageResources ? '<p class="muted">Connettiti per aggiungere nuove risorse.</p>' : ''}
          </div>
        </section>
      </div>
    </div>
  `;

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
  attackShortcut = bindAttackShortcut({
    container,
    character: activeCharacter,
    sheetCharacter,
    items,
    companions,
    canEditCharacter,
    openRoller: openDiceRollerModal,
    onRefresh: () => renderHome(container)
  });
  bindSpellShortcut({
    container,
    character: activeCharacter,
    canEditCharacter,
    openPicker: openSharedSpellPicker,
    onRefresh: () => renderHome(container)
  });
  bindGlobalFabHandlers();

  container.querySelectorAll('[data-edit-general-modifier]')
    .forEach((button) => button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!activeCharacter || !canEditCharacter) return;
      const dialog = button.closest('dialog.sheet-detail');
      const present = dialog?.open
        ? (options) => presentSheetDetail(dialog, options)
        : openFormModal;
      await openGeneralModifierEditor(
        activeCharacter,
        button.dataset.editGeneralModifier,
        () => renderHome(container),
        { present }
      );
    }));

  const createButton = container.querySelector('[data-create-character]');
  if (createButton) {
    createButton.addEventListener('click', () => {
      openCharacterDrawer(user, () => renderHome(container));
    });
  }

  const editButton = container.querySelector('[data-edit-character]');
  if (editButton) {
    editButton.addEventListener('click', () => {
      openCharacterDrawer(user, () => renderHome(container), activeCharacter);
    });
  }

  const syncResourcesButton = container.querySelector('[data-sync-catalog-resources]');
  if (syncResourcesButton) {
    syncResourcesButton.addEventListener('click', async () => {
      syncResourcesButton.disabled = true;
      try {
        const result = await syncCatalogResources(activeCharacter);
        const details = [
          `${result.created} create`, `${result.updated} aggiornate`,
          result.review.length ? `${result.review.length} con costo da revisionare` : '',
          result.unresolved.length ? `${result.unresolved.length} non automatizzabili` : '',
          result.skipped.length ? `${result.skipped.length} già presenti manualmente` : ''
        ].filter(Boolean).join(' · ');
        createToast(`Risorse dal catalogo: ${details}`, result.unresolved.length ? 'error' : 'success');
        if (result.unresolved.length) console.info('Risorse del catalogo non automatizzabili', result.unresolved);
        renderHome(container);
      } catch (error) {
        console.warn('Sincronizzazione risorse del catalogo non riuscita', error);
        createToast(error?.message || 'Sincronizzazione risorse non riuscita', 'error');
        syncResourcesButton.disabled = false;
      }
    });
  }

  const addResourceButton = container.querySelector('[data-add-resource]');
  if (addResourceButton) {
    addResourceButton.addEventListener('click', () => {
      openResourceDrawer(activeCharacter, () => renderHome(container));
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
          submitButton.classList.remove('primary');
          submitButton.classList.add('ghost-button', 'proficiency-modal__close');
          leftActions.appendChild(submitButton);
          return () => {
            submitButton.classList.remove('ghost-button', 'proficiency-modal__close');
            submitButton.classList.add('primary');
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

  container.querySelectorAll('[data-open-dice]')
    .forEach((button) => button.addEventListener('click', () => {
      openHomeDiceShortcut(button.dataset.openDice);
    }));

  bindSavingThrowsShortcut({
    container,
    character: activeCharacter,
    canEditCharacter,
    openRoller: openDiceRollerModal,
    onRefresh: () => renderHome(container)
  });

  container.querySelectorAll('[data-skill-card]')
    .forEach((card) => card.addEventListener('click', () => {
      if (!activeCharacter) return;
      const skillKey = card.dataset.skillCard;
      if (!skillKey) return;
      const options = buildSkillRollOptions(activeCharacter, items || []);
      const selected = options.find((entry) => entry.value === skillKey);
      if (!selected) return;
      openDiceRollerModal({
        title: `Tiro abilità • ${selected.shortLabel || selected.label}`,
        mode: 'd20',
        rollType: 'TA',
        selection: {
          label: 'Abilità',
          options,
          value: selected.value
        },
        allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
        weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
        characterId: activeCharacter.id
      });
    }));
  container.querySelectorAll('[data-ability-card]')
    .forEach((card) => card.addEventListener('click', () => {
      if (!activeCharacter) return;
      const abilityKey = card.dataset.abilityCard;
      const options = buildAbilityRollOptions(sheetCharacter || activeCharacter, items || []);
      const selected = options.find((entry) => entry.value === abilityKey);
      if (!selected) return;
      openDiceRollerModal({
        title: `Prova di caratteristica • ${selected.shortLabel}`,
        mode: 'd20',
        rollType: 'TA',
        selection: { label: 'Caratteristica', options, value: selected.value },
        allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
        weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
        characterId: activeCharacter.id
      });
    }));
  container.querySelectorAll('[data-special-skill-card]')
    .forEach((card) => card.addEventListener('click', () => {
      if (!activeCharacter) return;
      const specialKey = card.dataset.specialSkillCard;
      if (!specialKey) return;
      const options = buildSpecialSkillRollOptions(activeCharacter, items || []);
      const selected = options.find((entry) => entry.value === specialKey);
      if (!selected) return;
      openDiceRollerModal({
        title: `Tiro abilità speciale • ${selected.shortLabel || selected.label}`,
        mode: 'd20',
        rollType: 'TA',
        selection: {
          label: 'Abilità speciale',
          options,
          value: selected.value
        },
        allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
        weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
        characterId: activeCharacter.id
      });
    }));

  bindResourcesShortcut({
    container,
    character: activeCharacter,
    resources,
    canManageResources,
    featureMechanics,
    onRefresh: () => renderHome(container)
  });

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

  const openItemDetails = async (item, { attackDetail = false } = {}) => {
    let modeChanged = false;
    const formData = await openEquipmentItemDetail(item, {
      items,
      weightUnit: getWeightUnit(activeCharacter),
      onEdit: canEditCharacter
        ? () => openItemModal(activeCharacter, item, items, () => renderHome(container))
        : null,
      removeLabel: 'Disequipaggia',
      onRemove: canEditCharacter && attackDetail
        ? async () => {
          const confirmed = await openConfirmModal({
            title: 'Disequipaggia arma',
            message: `${item.name || 'Questa arma'} resterà nell’inventario, ma non comparirà più tra gli attacchi.`,
            confirmLabel: 'Disequipaggia',
            cancelLabel: 'Annulla',
            danger: true
          });
          if (!confirmed) return false;
          try {
            await updateItem(item.id, { equip_slot: null, equip_slots: [] });
            createToast('Arma disequipaggiata');
            await renderHome(container);
            return true;
          } catch (error) {
            createToast('Errore durante il disequipaggiamento', 'error');
            return false;
          }
        }
        : null,
      onModeChange: canEditCharacter && attackDetail
        ? async (modeId) => {
          try {
            const saved = await updateItem(item.id, { selected_damage_mode: modeId });
            const nextItems = (getState().cache.items || items || []).map(entry => String(entry.id) === String(item.id)
              ? { ...entry, ...(saved || {}), selected_damage_mode: modeId }
              : entry);
            updateCache('items', nextItems);
            await cacheSnapshot({ items: nextItems });
            modeChanged = true;
            createToast('Impugnatura aggiornata');
            return saved || { selected_damage_mode: modeId };
          } catch (error) {
            createToast('Errore cambio impugnatura', 'error');
            return null;
          }
        }
        : null
    });
    if (modeChanged && !formData?.get?.('item_detail_action')) await renderHome(container);
  };

  container.querySelectorAll('[data-item-image]')
    .forEach((image) => {
      image.setAttribute('draggable', 'false');
      image.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const item = items?.find((entry) => String(entry.id) === image.dataset.itemImage);
        if (item) openItemDetails(item);
      });
    });
  container.querySelectorAll('[data-item-preview]')
    .forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const item = items?.find((entry) => String(entry.id) === button.dataset.itemPreview);
        if (item) openItemDetails(item, { attackDetail: Boolean(button.closest('.play-card--attack')) });
      });
    });
  restoreHomeScrollState(container, scrollState);
  restoreSheetPanel(container, panelContext);
  } finally {
    setGlobalLoading(false);
  }
}

export async function handleConditionsAction(container) {
  const { activeCharacter, canEditCharacter } = getHomeContext();
  if (!activeCharacter || !canEditCharacter) return;
  const formData = await openConditionsModal(activeCharacter);
  if (!formData) return;
  const selected = formData.getAll('conditions');
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    conditions: selected
  }, 'Condizioni aggiornate', () => {
    if (container) renderHome(container);
  });
}
async function handleWeaknessAction(container) {
  const { activeCharacter, canEditCharacter } = getHomeContext();
  if (!activeCharacter || !canEditCharacter) return;
  const formData = await openWeaknessModal(activeCharacter);
  if (!formData) return;
  const level = Math.max(0, Math.min(6, Number(formData.get('weakness_level')) || 0));
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    hp: { ...(activeCharacter.data?.hp || {}), weak_points: level }
  }, 'Punti indebolimento aggiornati', () => {
    if (container) renderHome(container);
  });
}
function getRollAdjustmentData(character) {
  const adjustments = character?.data?.roll_adjustments || {};
  return {
    attack_rolls: adjustments.attack_rolls || {},
    saving_throws: adjustments.saving_throws || {},
    skills: adjustments.skills || {}
  };
}

function buildRollAdjustmentFields(character) {
  const adjustments = getRollAdjustmentData(character);
  const items = getState().cache.items || [];
  const form = document.createElement('div');
  form.className = 'modal-form-grid compact-settings-form compact-settings-form--rolls';
  const modeOptions = [
    { value: '', label: 'Nessuno' },
    { value: 'advantage', label: 'Vantaggio' },
    { value: 'disadvantage', label: 'Svantaggio' }
  ];
  const buildRows = (title, scope, entries) => {
    const section = document.createElement('section');
    section.className = 'character-edit-section compact-settings-section';
    section.innerHTML = `<h4>${title}</h4><p class="muted compact-settings-help">Indica solo gli override manuali; gli effetti automatici restano visibili sotto la riga.</p>`;
    const grid = document.createElement('div');
    grid.className = 'compact-setting-grid compact-setting-grid--roll';
    entries.forEach((entry) => {
      const current = adjustments[scope]?.[entry.key] || {};
      const automaticEffects = getAutomaticRollEffects(character, items, scope, entry);
      const automaticRollMode = resolveRollModeEffects(automaticEffects).rollMode || '';
      const automaticSource = automaticEffects.length === 1 ? (automaticEffects[0].source || '') : '';
      const selectedMode = current.mode || automaticRollMode;
      const selectedSource = current.source || automaticSource;
      const row = document.createElement('div');
      row.className = 'compact-setting-row compact-setting-row--roll';
      const modeField = document.createElement('label');
      modeField.className = 'field compact-setting-field';
      const modeLabel = document.createElement('span');
      modeLabel.textContent = entry.label;
      const modeSelect = buildSelect(modeOptions, selectedMode);
      modeSelect.name = `roll_${scope}_${entry.key}_mode`;
      modeField.append(modeLabel, modeSelect);
      const sourceField = document.createElement('label');
      sourceField.className = 'field compact-setting-field';
      const sourceLabel = document.createElement('span');
      sourceLabel.textContent = 'Fonte manuale';
      const sourceSelect = buildSelect(rollAdjustmentSourceOptions, selectedSource);
      sourceSelect.name = `roll_${scope}_${entry.key}_source`;
      sourceField.append(sourceLabel, sourceSelect);
      row.append(modeField, sourceField);
      if (automaticEffects.length) {
        const automaticList = document.createElement('p');
        automaticList.className = 'muted compact-setting-note';
        automaticList.textContent = `Automatico: ${automaticEffects.map((effect) => effect.reason).join(' ')}`;
        row.appendChild(automaticList);
      }
      grid.appendChild(row);
    });
    section.appendChild(grid);
    form.appendChild(section);
  };
  buildRows('Tiri per colpire', 'attack_rolls', getAttackRollAdjustmentEntries(character, items));
  buildRows('Tiri salvezza', 'saving_throws', savingThrowList);
  buildRows('Abilità', 'skills', skillList);
  return form;
}

function parseRollAdjustmentsForm(formData, character) {
  const items = getState().cache.items || [];
  const next = { attack_rolls: {}, saving_throws: {}, skills: {} };
  [
    { scope: 'attack_rolls', entries: getAttackRollAdjustmentEntries(character, items) },
    { scope: 'saving_throws', entries: savingThrowList },
    { scope: 'skills', entries: skillList }
  ].forEach(({ scope, entries }) => {
    entries.forEach((entry) => {
      const mode = formData.get(`roll_${scope}_${entry.key}_mode`)?.toString() || '';
      const source = formData.get(`roll_${scope}_${entry.key}_source`)?.toString().trim() || '';
      const automaticEffects = getAutomaticRollEffects(character, items, scope, entry);
      const automaticMode = resolveRollModeEffects(automaticEffects).rollMode || '';
      const automaticSource = automaticEffects.length === 1 ? (automaticEffects[0].source || '') : '';
      const matchesAutomatic = mode === automaticMode && source === automaticSource;
      if ((mode === 'advantage' || mode === 'disadvantage') && !matchesAutomatic) {
        next[scope][entry.key] = { mode, source };
      }
    });
  });
  return next;
}

export async function handleRollAdjustmentsAction(container) {
  const { activeCharacter, canEditCharacter } = getHomeContext();
  if (!activeCharacter || !canEditCharacter) return;
  const formData = await openFormModal({
    title: 'Vantaggi / Svantaggi situazionali',
    submitLabel: 'Salva',
    content: buildRollAdjustmentFields(activeCharacter),
    cardClass: 'modal-card--wide'
  });
  if (!formData) return;
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    roll_adjustments: parseRollAdjustmentsForm(formData, activeCharacter)
  }, 'Vantaggi/svantaggi aggiornati', () => {
    if (container) renderHome(container);
  });
}

function buildDamageDefenseFields(character) {
  const defenses = character?.data?.damage_defenses || {};
  const grouped = damageTypeList.reduce((groups, type) => {
    const group = type.group || 'Altro';
    if (!groups[group]) groups[group] = [];
    groups[group].push(type);
    return groups;
  }, {});
  const form = document.createElement('div');
  form.className = 'modal-form-grid compact-settings-form compact-settings-form--defenses';
  form.innerHTML = Object.entries(grouped).map(([group, types]) => `
    <section class="character-edit-section compact-settings-section">
      <h4>${group}</h4>
      <div class="compact-setting-grid compact-setting-grid--defense">
        ${types.map((type) => `
          <div class="compact-setting-row compact-setting-row--defense">
            <strong>${type.label}</strong>
            <div class="character-toggle-group">
              <label class="toggle-pill">
                <input type="checkbox" name="damage_resistance_${type.key}" ${(Array.isArray(defenses.resistances) && defenses.resistances.includes(type.key)) ? 'checked' : ''} />
                <span>Resistenza</span>
              </label>
              <label class="toggle-pill">
                <input type="checkbox" name="damage_immunity_${type.key}" ${(Array.isArray(defenses.immunities) && defenses.immunities.includes(type.key)) ? 'checked' : ''} />
                <span>Immunità</span>
              </label>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `).join('');
  return form;
}

function parseDamageDefensesForm(formData) {
  return {
    resistances: damageTypeList.filter((type) => formData.has(`damage_resistance_${type.key}`)).map((type) => type.key),
    immunities: damageTypeList.filter((type) => formData.has(`damage_immunity_${type.key}`)).map((type) => type.key)
  };
}

export async function handleResistancesAction(container) {
  const { activeCharacter, canEditCharacter } = getHomeContext();
  if (!activeCharacter || !canEditCharacter) return;
  const formData = await openFormModal({
    title: 'Resistenze & Immunità',
    submitLabel: 'Salva',
    content: buildDamageDefenseFields(activeCharacter),
    cardClass: 'modal-card--wide'
  });
  if (!formData) return;
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    damage_defenses: parseDamageDefensesForm(formData)
  }, 'Resistenze aggiornate', () => {
    if (container) renderHome(container);
  });
}

export function buildSkillRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const skillStates = data.skills || {};
  const skillMasteryStates = data.skill_mastery || {};
  const generalBonus = Number(data.skill_check_bonus) || 0;
  return skillList.map((skill) => {
    const proficient = Boolean(skillStates[skill.key]);
    const mastery = Boolean(skillMasteryStates[skill.key]);
    const baseTotal = calculateSkillModifier(abilities[skill.ability], proficiencyBonus, proficient ? (mastery ? 2 : 1) : 0);
    const total = baseTotal === null ? null : baseTotal + generalBonus;
    const modifierValue = total ?? 0;
    const rollEffects = getAutomaticSkillRollEffects(character, items, skill);
    rollEffects.push(getManualRollAdjustment(character, 'skills', skill.key, skill.label));
    const rollMode = resolveRollModeEffects(rollEffects);
    return {
      value: skill.key,
      label: `${skill.label} (${formatSigned(total)})`,
      shortLabel: skill.label,
      modifier: modifierValue,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}

function buildAbilityRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const generalBonus = Number(data.skill_check_bonus) || 0;
  return savingThrowList.map((ability) => {
    const modifier = getAbilityModifier(abilities[ability.key]) ?? 0;
    const total = modifier + generalBonus;
    const effects = getAutomaticSpecialSkillRollEffects(character, items, ability.key, {
      id: `ability_${ability.key}`,
      name: ability.label,
      ability: ability.key
    });
    const rollMode = resolveRollModeEffects(effects);
    return {
      value: ability.key,
      label: `${ability.label} (${formatSigned(total)})`,
      shortLabel: ability.label,
      modifier: total,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}

export function buildSpecialSkillRollOptions(character, items = []) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const generalBonus = Number(data.skill_check_bonus) || 0;
  const configuredSpecialSkills = Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [];
  const hasInitiative = configuredSpecialSkills.some((skill) => {
    const id = String(skill?.id ?? '').toLowerCase();
    const name = String(skill?.name ?? '').trim().toLowerCase();
    return id === 'initiative' || id === 'default_initiative' || name === 'iniziativa';
  });
  const specialSkills = hasInitiative
    ? configuredSpecialSkills
    : [{ id: 'default_initiative', name: 'Iniziativa', ability: 'dex', proficient: false, mastery: false, bonus: 0 }, ...configuredSpecialSkills];

  return specialSkills.map((skill, index) => {
    const abilityKey = abilityShortLabel[skill.ability] ? skill.ability : 'str';
    const proficient = Boolean(skill.proficient);
    const mastery = Boolean(skill.mastery) && proficient;
    const baseTotal = calculateSkillModifier(abilities[abilityKey], proficiencyBonus, proficient ? (mastery ? 2 : 1) : 0);
    const extraBonus = Number(skill.bonus) || 0;
    const total = (baseTotal ?? 0) + extraBonus + generalBonus;
    const name = skill.name?.trim() || `Tiro speciale ${index + 1}`;
    const rollEffects = getAutomaticSpecialSkillRollEffects(character, items, abilityKey, skill);
    const rollMode = resolveRollModeEffects(rollEffects);
    return {
      value: String(skill.id ?? index),
      label: `${name} (${formatSigned(total)})`,
      shortLabel: name,
      modifier: total,
      rollMode: rollMode.rollMode,
      rollModeReason: rollMode.rollModeReason
    };
  });
}


export function buildSpellAttackRollOptions(character) {
  const data = character.data || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const spellcasting = data.spellcasting || {};
  const spellAbilityKey = spellcasting.ability;
  const spellAbilityScore = spellAbilityKey ? data.abilities?.[spellAbilityKey] : null;
  const spellAbilityMod = getAbilityModifier(spellAbilityScore);
  if (!spellAbilityKey || spellAbilityMod === null || proficiencyBonus === null) {
    return [];
  }
  const attackBonus = spellAbilityMod + proficiencyBonus;
  const value = 'spell-attack';
  const rollMode = resolveRollModeEffects([
    ...getAutomaticAttackRollEffects(character),
    getManualRollAdjustment(character, 'attack_rolls', value, 'Incantesimi')
  ]);
  return [{
    value,
    label: `Incantesimi (${formatSigned(attackBonus)})`,
    shortLabel: 'Incantesimi',
    modifier: attackBonus,
    rollMode: rollMode.rollMode,
    rollModeReason: rollMode.rollModeReason
  }];
}


export async function handleHpAction(action, container) {
  const { activeCharacter, companions, canEditCharacter } = getHomeContext();
  if (!activeCharacter) return;
  if (!canEditCharacter) {
    createToast('Azioni HP disponibili solo con profilo online', 'error');
    return;
  }
  const title = action === 'heal' ? 'Cura PF' : 'Subisci danno';
  const submitLabel = action === 'heal' ? 'Cura' : 'Danno';
  const formData = await openFormModal({
    title,
    submitLabel,
    cardClass: ['modal-card--quick-action', 'modal-card--hp-action'],
    content: buildHpActionFields(activeCharacter, action, {
      wildShape: getActiveWildShape(activeCharacter, companions)
    })
  });
  if (!formData) return;
  const useHitDice = formData.has('use_hit_dice');
  const healingTarget = formData.get('healing_target');
  const useTempHp = healingTarget === 'temp';
  const useWildShapeHp = healingTarget === 'wild_shape';
  const hitDice = activeCharacter.data?.hit_dice || {};
  const abilities = activeCharacter.data?.abilities || {};
  const hitDiceUsed = Number(hitDice.used) || 0;
  const hitDiceMax = Number(hitDice.max) || 0;
  const hitDiceSides = getHitDiceSides(hitDice.die);
  const diceCount = Math.max(Number(formData.get('hit_dice_count')) || 1, 1);
  let amount = Number(formData.get('amount'));

  if (action === 'heal' && useHitDice) {
    if (!hitDiceSides) {
      createToast('Configura un dado vita valido', 'error');
      return;
    }
    if (hitDiceUsed >= hitDiceMax) {
      createToast('Nessun dado vita disponibile', 'error');
      return;
    }
    const remaining = Math.max(hitDiceMax - hitDiceUsed, 0);
    if (diceCount > remaining) {
      createToast(`Hai solo ${remaining} dadi vita disponibili`, 'error');
      return;
    }
    const conMod = getAbilityModifier(abilities.con) ?? 0;
    const rolls = Array.from({ length: diceCount }, () => rollDie(hitDiceSides));
    const totalRoll = rolls.reduce((sum, roll) => sum + roll, 0);
    amount = Math.max(totalRoll + conMod * diceCount, 1);
  }

  if (!amount || amount <= 0) {
    createToast('Inserisci un valore valido', 'error');
    return;
  }
  const currentHp = Number(activeCharacter.data?.hp?.current) || 0;
  const currentTempHp = Number(activeCharacter.data?.hp?.temp) || 0;
  const maxHp = activeCharacter.data?.hp?.max;
  const activeWildShape = getActiveWildShape(activeCharacter, companions);
  const maxOverrideRaw = formData.get('hp_max_override');
  const maxOverrideValue = maxOverrideRaw === null || maxOverrideRaw === '' ? null : Number(maxOverrideRaw);
  if (action === 'damage' && maxOverrideValue !== null && (!Number.isFinite(maxOverrideValue) || maxOverrideValue <= 0)) {
    createToast('Inserisci un massimo PF valido', 'error');
    return;
  }
  let nextCurrent = currentHp;
  let nextTemp = currentTempHp;
  let nextWildShape = activeCharacter.data?.wild_shape ?? null;
  let wildShapeDamageTaken = 0;
  let normalDamageTaken = 0;
  if (action === 'heal' && useTempHp) {
    nextTemp = currentTempHp + amount;
  } else if (action === 'heal' && useWildShapeHp && activeWildShape) {
    nextWildShape = {
      ...(activeCharacter.data?.wild_shape || {}),
      active_companion_id: activeWildShape.companion.id,
      hp_current: Math.min(activeWildShape.hpCurrent + amount, activeWildShape.hpMax)
    };
  } else if (action === 'heal') {
    nextCurrent = currentHp + amount;
  } else {
    const absorbed = Math.min(currentTempHp, amount);
    nextTemp = currentTempHp - absorbed;
    let remainingDamage = amount - absorbed;
    if (activeWildShape && remainingDamage > 0) {
      wildShapeDamageTaken = Math.min(activeWildShape.hpCurrent, remainingDamage);
      const nextWildHp = Math.max(activeWildShape.hpCurrent - wildShapeDamageTaken, 0);
      remainingDamage -= wildShapeDamageTaken;
      nextWildShape = nextWildHp > 0
        ? {
          ...(activeCharacter.data?.wild_shape || {}),
          active_companion_id: activeWildShape.companion.id,
          hp_current: nextWildHp
        }
        : null;
    }
    if (remainingDamage > 0) {
      normalDamageTaken = remainingDamage;
      nextCurrent = Math.max(currentHp - remainingDamage, 0);
    }
  }
  const effectiveMax = maxOverrideValue !== null && maxOverrideValue !== undefined
    ? maxOverrideValue
    : maxHp;
  const adjusted = effectiveMax !== null && effectiveMax !== undefined
    ? Math.min(nextCurrent, Number(effectiveMax))
    : nextCurrent;
  const nextHitDice = action === 'heal' && useHitDice
    ? {
      ...hitDice,
      used: Math.min(hitDiceUsed + diceCount, hitDiceMax)
    }
    : hitDice;
  const wildShapeLabel = action === 'damage' && wildShapeDamageTaken > 0
    ? ` · forma selvatica -${wildShapeDamageTaken}`
    : '';
  const normalHpLabel = action === 'damage' && normalDamageTaken > 0
    ? ` · PF -${normalDamageTaken}`
    : '';
  const message = action === 'heal'
    ? `${useWildShapeHp ? 'Forma selvatica curata +' : (useTempHp ? 'HP temporanei +' : 'PF curati +')}${amount}${useHitDice ? ` (${diceCount}d${hitDiceSides})` : ''}`
    : `Danno ${amount}${wildShapeLabel}${normalHpLabel}`;
  const shouldOpenConcentrationSave = action === 'damage' && Number(amount) > 0 && Boolean(activeCharacter.data?.concentration_active);
  const saveOnComplete = async () => {
    if (container) await renderHome(container);
    if (!shouldOpenConcentrationSave) return;
    const concentrationCharacter = buildWildShapeAdjustedCharacter(activeCharacter, companions);
    const options = buildSavingThrowRollOptions(concentrationCharacter || activeCharacter);
    const conSave = options.find((entry) => entry.value === 'con');
    if (!conSave || conSave.disabled) return;
    openDiceRollerModal({
      title: 'Tiro salvezza concentrazione • COS',
      mode: 'd20',
      rollType: 'TS',
      selection: {
        label: 'Tiro salvezza',
        options,
        value: conSave.value
      },
      allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
      weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
      characterId: activeCharacter.id,
      historyLabel: 'TS concentrazione'
    });
  };
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    hp: {
      ...activeCharacter.data?.hp,
      current: adjusted,
      temp: nextTemp,
      max: maxOverrideValue !== null && maxOverrideValue !== undefined ? maxOverrideValue : maxHp
    },
    wild_shape: nextWildShape,
    hit_dice: nextHitDice
  }, message, saveOnComplete);
}
