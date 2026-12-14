import { getState } from '../../../core/state/state.js';
import { createToast, openFormModal } from '../../../shared/ui/components.js';
import { getAbilityModifier, getHitDiceSides, rollDie } from '../../../shared/utils/character.js';
import { buildWildShapeAdjustedCharacter, getActiveWildShape } from './wildShape.controller.js';
import { parseRollAdjustmentsForm } from './rollAdjustments.controller.js';
import { openConditionsModal, openWeaknessModal, parseDamageDefensesForm } from '../modals/character/characterModal.controller.js';
import { buildDamageDefenseFields, buildRollAdjustmentFields } from '../modals/character/characterModal.view.js';
import { saveCharacterData } from './characterPersistence.controller.js';
import { buildHpActionFields } from '../modals/hp/hpModal.view.js';
import { buildSavingThrowRollOptions } from '../shortcuts/savingThrows/savingThrows.model.js';

export function createSheetActions({ renderHome, getHomeContext, openDiceRollerModal }) {
  async function handleConditionsAction(container) {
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
  async function handleRollAdjustmentsAction(container) {
    const { activeCharacter, canEditCharacter } = getHomeContext();
    if (!activeCharacter || !canEditCharacter) return;
    const formData = await openFormModal({
      title: 'Vantaggi / Svantaggi situazionali',
      submitLabel: 'Salva',
      content: buildRollAdjustmentFields(activeCharacter, getState().cache.items || []),
      cardClass: 'modal-card--wide'
    });
    if (!formData) return;
    await saveCharacterData(activeCharacter, {
      ...activeCharacter.data,
      roll_adjustments: parseRollAdjustmentsForm(formData, activeCharacter, getState().cache.items || [])
    }, 'Vantaggi/svantaggi aggiornati', () => {
      if (container) renderHome(container);
    });
  }

  async function handleResistancesAction(container) {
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

  async function handleExtraConditionsAction(container) {
    const { activeCharacter, canEditCharacter } = getHomeContext();
    if (!activeCharacter || !canEditCharacter) return;
    const content = document.createElement('div');
    content.className = 'extra-conditions-shortcut';
    const defenses = buildDamageDefenseFields(activeCharacter);
    const adjustments = buildRollAdjustmentFields(activeCharacter, getState().cache.items || []);
    const tabs = document.createElement('nav');
    tabs.className = 'extra-conditions-shortcut__tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.innerHTML = '<button type="button" role="tab" data-extra-tab="defenses" aria-selected="true">Resistenze e immunità</button><button type="button" role="tab" data-extra-tab="adjustments" aria-selected="false">Vantaggi e svantaggi</button>';
    defenses.dataset.extraPanel = 'defenses';
    adjustments.dataset.extraPanel = 'adjustments';
    adjustments.hidden = true;
    tabs.addEventListener('click', (event) => {
      const button = event.target.closest('[data-extra-tab]');
      if (!button) return;
      tabs.querySelectorAll('[data-extra-tab]').forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
      [defenses, adjustments].forEach((panel) => { panel.hidden = panel.dataset.extraPanel !== button.dataset.extraTab; });
    });
    content.append(tabs, defenses, adjustments);
    const formData = await openFormModal({
      title: 'Condizioni extra', submitLabel: 'Salva', content,
      cardClass: ['modal-card--wide', 'modal-card--scrollable', 'modal-card--shortcut-size', 'modal-card--extra-conditions'],
      onOpen: ({ modal }) => {
        const actions = modal.querySelector('[data-form-header-actions]');
        const cancel = modal.querySelector('[data-form-cancel]');
        if (!actions || !cancel) return null;
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'sheet-detail-x';
        close.setAttribute('aria-label', 'Chiudi la shortcut');
        close.title = 'Chiudi';
        close.textContent = '×';
        const onClose = () => cancel.click();
        close.addEventListener('click', onClose);
        actions.append(close);
        return () => { close.removeEventListener('click', onClose); close.remove(); };
      }
    });
    if (!formData) return;
    await saveCharacterData(activeCharacter, {
      ...activeCharacter.data,
      damage_defenses: parseDamageDefensesForm(formData),
      roll_adjustments: parseRollAdjustmentsForm(formData, activeCharacter, getState().cache.items || [])
    }, 'Condizioni extra aggiornate', () => { if (container) renderHome(container); });
  }

  async function handleHpAction(action, container) {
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

  return { handleConditionsAction, handleWeaknessAction, handleRollAdjustmentsAction, handleResistancesAction, handleExtraConditionsAction, handleHpAction };
}
