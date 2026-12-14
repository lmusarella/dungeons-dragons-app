import { getState, updateCache } from '../../../../core/state/state.js';
import { createToast, openConfirmModal, openFormModal } from '../../../../shared/ui/components.js';
import { fetchResources, updateResourcesReset } from '../../services/character.repository.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { openPreparedSpellsModal } from '../../shortcuts/spells/preparation/preparation.controller.js';
import { applyRestRecovery, getAbilityModifier, getHitDiceSides } from '../../../../shared/utils/character.js';
import { openDiceOverlay } from '../../../../shared/dice-roller/overlay/dice.js';
import { getWeaponMasteryLabel, getWeaponMasterySummary } from '../../shortcuts/inventory/weaponProperties.js';

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function getResourceRecovery(resource, resetOn) {
  const maximum = Math.max(0, Number(resource?.max_uses) || 0);
  const used = Math.max(0, Number(resource?.used) || 0);
  if (!maximum || !used || !resource?.reset_on || resource.reset_on === 'none') return 0;
  const configured = Number(resetOn === 'short_rest' ? resource.recovery_short : resource.recovery_long);
  const hasConfiguredRecovery = resource[resetOn === 'short_rest' ? 'recovery_short' : 'recovery_long'] !== null
    && resource[resetOn === 'short_rest' ? 'recovery_short' : 'recovery_long'] !== '';
  if (resource.catalog_key) return Math.min(used, Math.max(0, configured || 0));
  if (resetOn === 'short_rest' && resource.reset_on !== 'short_rest') return 0;
  if (resetOn === 'long_rest' && resource.reset_on === 'short_rest') {
    const shortValue = resource.recovery_short;
    const shortConfigured = shortValue !== null && shortValue !== '';
    return Math.min(used, Math.max(0, shortConfigured ? Number(shortValue) || 0 : maximum));
  }
  const fallback = resource.reset_on === resetOn ? maximum : 0;
  return Math.min(used, Math.max(0, hasConfiguredRecovery ? configured || 0 : fallback));
}

export function getRestRecoveryPreview(activeCharacter, resources = [], resetOn = 'short_rest') {
  const resourceRecoveries = resources
    .map((resource) => ({
      name: resource.name || 'Risorsa',
      amount: getResourceRecovery(resource, resetOn)
    }))
    .filter((entry) => entry.amount > 0);
  const spellcasting = activeCharacter?.data?.spellcasting || {};
  const shouldRecoverSlots = resetOn === 'long_rest' || spellcasting.recharge === 'short_rest';
  const slotRecoveries = shouldRecoverSlots
    ? Array.from({ length: 9 }, (_, index) => {
        const level = index + 1;
        const current = Math.max(0, Number(spellcasting.slots?.[level]) || 0);
        const maximum = Math.max(current, Number(spellcasting.slots_max?.[level]) || 0);
        return { level, amount: Math.max(0, maximum - current) };
      }).filter((entry) => entry.amount > 0)
    : [];
  const hp = activeCharacter?.data?.hp || {};
  const hpRecovered = resetOn === 'long_rest'
    ? Math.max(0, (Number(hp.max) || 0) - (Number(hp.current) || 0))
    : 0;
  const hitDice = activeCharacter?.data?.hit_dice || {};
  const hitDiceRecovered = resetOn === 'long_rest'
    ? Math.min(Number(hitDice.used) || 0, Math.floor((Number(hitDice.max) || 0) / 2))
    : 0;
  return { resourceRecoveries, slotRecoveries, hpRecovered, hitDiceRecovered };
}

function buildRecoveryList(preview) {
  const rows = [
    ...preview.resourceRecoveries.map((entry) => `<li><span>${escapeHtml(entry.name)}</span><strong>+${entry.amount}</strong></li>`),
    ...preview.slotRecoveries.map((entry) => `<li><span>Slot di ${entry.level}° livello</span><strong>+${entry.amount}</strong></li>`),
    ...(preview.hpRecovered ? [`<li><span>Punti ferita</span><strong>+${preview.hpRecovered}</strong></li>`] : []),
    ...(preview.hitDiceRecovered ? [`<li><span>Dadi vita</span><strong>+${preview.hitDiceRecovered}</strong></li>`] : [])
  ];
  return rows.length ? `<ul class="rest-choice__recoveries">${rows.join('')}</ul>` : '<p class="rest-choice__empty">Nessun recupero disponibile al momento.</p>';
}

export async function handleRestChoiceShortcut({ activeCharacter, container, onRefresh }) {
  if (!activeCharacter) return;
  const resources = getState().cache.resources || [];
  const shortPreview = getRestRecoveryPreview(activeCharacter, resources, 'short_rest');
  const longPreview = getRestRecoveryPreview(activeCharacter, resources, 'long_rest');
  const content = document.createElement('div');
  content.className = 'rest-choice';
  content.innerHTML = `
    <p class="rest-choice__intro">Scegli il riposo. Prima di confermare puoi vedere esattamente cosa verrà recuperato.</p>
    <label class="rest-choice__option is-selected">
      <input type="radio" name="rest_type" value="short_rest" checked>
      <span><strong>Riposo breve</strong><small>Recupera le risorse configurate per il riposo breve e gli eventuali slot a ricarica breve.</small>${buildRecoveryList(shortPreview)}</span>
    </label>
    <label class="rest-choice__option">
      <input type="radio" name="rest_type" value="long_rest">
      <span><strong>Riposo lungo</strong><small>Ripristina PF, parte dei dadi vita, slot e risorse previste dal riposo lungo; include i recuperi brevi compatibili.</small>${buildRecoveryList(longPreview)}</span>
    </label>`;
  const selection = await openFormModal({
    title: 'Scegli il riposo',
    content,
    submitLabel: 'Conferma riposo',
    cardClass: ['modal-card--wide', 'modal-card--scrollable', 'modal-card--rest-choice'],
    showCloseButton: true,
    onOpen: ({ fieldsEl }) => {
      const updateSelection = () => fieldsEl?.querySelectorAll('.rest-choice__option').forEach((option) => {
        option.classList.toggle('is-selected', Boolean(option.querySelector('input')?.checked));
      });
      fieldsEl?.addEventListener('change', updateSelection);
      updateSelection();
      return () => fieldsEl?.removeEventListener('change', updateSelection);
    }
  });
  const resetOn = selection?.get('rest_type');
  if (!['short_rest', 'long_rest'].includes(resetOn)) return;
  await handleRestShortcut(resetOn, { activeCharacter, container, onRefresh }, { skipConfirm: true });
}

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
    cardClass: ['modal-card--wide', 'modal-card--scrollable'],
    showCloseButton: true
  });
  if (!formData) return;
  await saveCharacterData(character, {
    ...(character.data || {}),
    weapon_masteries: available.filter((key) => formData.has(`rest_weapon_mastery_${key}`))
  }, null, onRefresh);
}

export async function handleRestShortcut(resetOn, { activeCharacter, container, onRefresh }, { skipConfirm = false } = {}) {
  if (!activeCharacter) return;
  const shouldRest = skipConfirm || await openConfirmModal({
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
