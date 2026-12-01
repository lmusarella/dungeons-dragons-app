import { getState, updateCache } from '../../../../core/state/state.js';
import { createToast, openConfirmModal, openFormModal } from '../../../../shared/ui/components.js';
import { fetchResources, updateResourcesReset } from '../../services/character.repository.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { openPreparedSpellsModal } from '../../shortcuts/spells/preparation/preparation.controller.js';
import { applyRestRecovery, getAbilityModifier, getHitDiceSides } from '../../../../shared/utils/character.js';
import { openDiceOverlay } from '../../../../shared/dice-roller/overlay/dice.js';
import { getWeaponMasteryLabel, getWeaponMasterySummary } from '../../shortcuts/inventory/weaponProperties.js';

async function configureLongRestWeaponMasteries(character, items, onRefresh) {
  const current = Array.isArray(character?.data?.weapon_masteries) ? character.data.weapon_masteries : [];
  if (!character?.data?.weapon_mastery_enabled && !current.length) return;
  const available = [...new Set(items
    .filter((item) => item.category === 'weapon' && item.weapon_mastery)
    .map((item) => item.weapon_mastery))];
  if (!available.length) return;
  const content = document.createElement('div');
  content.className = 'drawer-form modal-form-grid ui-form-grid';
  content.innerHTML = `
    <p class="muted">A fine riposo lungo puoi riconfigurare le maestrie tra quelle disponibili sulle armi nel tuo inventario.</p>
    <div class="weapon-mastery-list">
      ${available.map((key) => `
        <label class="ui-choice-chip weapon-mastery-card">
          <input type="checkbox" name="rest_weapon_mastery_${key}" ${current.includes(key) ? 'checked' : ''} />
          <span class="weapon-mastery-card__body">
            <strong>${getWeaponMasteryLabel(key)}</strong>
            <small>${getWeaponMasterySummary(key)}</small>
          </span>
        </label>`).join('')}
    </div>`;
  const formData = await openFormModal({
    title: 'Maestrie armi dopo riposo lungo',
    submitLabel: 'Salva maestrie',
    content,
    cardClass: ['modal-card--wide', 'modal-card--scrollable']
  });
  if (!formData) return;
  await saveCharacterData(character, {
    ...(character.data || {}),
    weapon_masteries: available.filter((key) => formData.has(`rest_weapon_mastery_${key}`))
  }, null, onRefresh);
}

export async function handleRestShortcut(resetOn, { activeCharacter, container, onRefresh }) {
  if (!activeCharacter) return;
  const shouldRest = await openConfirmModal({
    title: 'Conferma riposo',
    message: resetOn === 'long_rest'
      ? 'Stai per effettuare un riposo lungo: risorse, slot e recuperi verranno aggiornati in base alle regole configurate.'
      : 'Stai per effettuare un riposo breve: verranno aggiornate solo le risorse che si recuperano con questo tipo di riposo.',
    confirmLabel: 'Conferma riposo'
  });
  if (!shouldRest) return;
  try {
    await updateResourcesReset(activeCharacter.id, resetOn);
    createToast(resetOn === 'long_rest' ? 'Riposo lungo completato' : 'Riposo breve completato');
    const resources = await fetchResources(activeCharacter.id);
    updateCache('resources', resources);
    const nextData = applyRestRecovery(activeCharacter.data, resetOn);
    if (nextData) await saveCharacterData(activeCharacter, nextData, null, onRefresh);
    else await onRefresh?.();

    if (resetOn !== 'long_rest') return;
    const refreshed = getState().characters.find((character) => character.id === activeCharacter.id);
    if (refreshed) {
      await configureLongRestWeaponMasteries(refreshed, getState().cache.items || [], onRefresh);
    }
    const afterMastery = getState().characters.find((character) => character.id === activeCharacter.id) || refreshed;
    if (afterMastery?.data?.spellcasting?.can_prepare) {
      const spellShortcut = container?.querySelector("dialog.sheet-detail[data-sheet-panel='Lancia incantesimi']");
      if (spellShortcut?.isConnected && !spellShortcut.open && typeof spellShortcut.showModal === 'function') {
        spellShortcut.showModal();
      }
      await openPreparedSpellsModal(afterMastery, onRefresh);
    }
  } catch {
    createToast('Errore aggiornamento risorse', 'error');
  }
}

export async function handleHitDiceShortcut(activeCharacter, { canEditCharacter, onRefresh }) {
  if (!activeCharacter) return;
  if (!canEditCharacter) {
    createToast('Azioni HP disponibili solo con profilo online', 'error');
    return;
  }
  const hitDice = activeCharacter.data?.hit_dice || {};
  const used = Number(hitDice.used) || 0;
  const max = Number(hitDice.max) || 0;
  const remaining = Math.max(max - used, 0);
  const sides = getHitDiceSides(hitDice.die);
  if (!sides) return createToast('Configura un dado vita valido', 'error');
  if (remaining <= 0) return createToast('Nessun dado vita disponibile', 'error');

  let rolledDiceCount = 1;
  const rollSession = openDiceOverlay({
    keepOpen: false,
    title: `Dado vita • ${hitDice.die || `d${sides}`}`,
    mode: 'generic',
    notation: `1d${sides}`,
    modifier: getAbilityModifier(activeCharacter.data?.abilities?.con) ?? 0,
    rollType: 'GEN',
    characterId: activeCharacter.id,
    historyLabel: 'Dado vita',
    genericDiceMax: remaining,
    warning: 'Attenzione: ogni dado vita lanciato verrà sottratto ai dadi vita disponibili.',
    onRollComplete: ({ diceCount }) => { rolledDiceCount = Math.max(Number(diceCount) || 1, 1); }
  });
  const amount = await rollSession.waitForRoll;
  if (!amount || amount <= 0) return;
  if (rolledDiceCount > remaining) return createToast(`Hai solo ${remaining} dadi vita disponibili`, 'error');
  const currentHp = Number(activeCharacter.data?.hp?.current) || 0;
  const maxHp = activeCharacter.data?.hp?.max;
  const healedHp = maxHp == null ? currentHp + Number(amount) : Math.min(currentHp + Number(amount), Number(maxHp));
  await saveCharacterData(activeCharacter, {
    ...activeCharacter.data,
    hp: { ...activeCharacter.data?.hp, current: healedHp },
    hit_dice: { ...hitDice, used: Math.min(used + rolledDiceCount, max) }
  }, `PF curati +${amount} (${rolledDiceCount}d${sides})`, onRefresh);
}
