import { getState, normalizeCharacterId } from '../../../../core/state/state.js';
import { createToast, openConfirmModal } from '../../../../shared/ui/components.js';
import { bindGeneralModifierEditors } from '../shared/generalModifiers.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { openSpellDrawer } from './drawer/drawer.controller.js';
import { openSpellQuickDetailModal } from './quickDetail/quickDetail.controller.js';
import { openPreparedSpellsModal } from './preparation/preparation.controller.js';
import { getCharacterSpellLimits } from './preparation.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';
import { consumeSpellSlot, restoreSpellSlot } from './data.js';
import { buildSpellDamageOverlayConfig, chooseSpellSlotLevel, mapSharedSpellToCharacterSpell } from './spells.model.js';
import { assignSharedSpellToCharacter, fetchCharacterSpells, removeCharacterSpell } from '../../services/spellbook.repository.js';
import { openDiceOverlay } from '../../../../shared/dice-roller/overlay/dice.js';

async function deleteSpell(character, spell, onRefresh) {
  if (!spell || !character) return;
  const confirmed = await openConfirmModal({
    title: 'Conferma eliminazione incantesimo',
    message: `Stai per eliminare l'incantesimo "${spell.name}" dalla scheda del personaggio. Questa azione non può essere annullata.`,
    confirmLabel: 'Elimina'
  });
  if (!confirmed) return;
  if (spell.shared_spell_id) {
    try {
      const rows = await fetchCharacterSpells(character.id);
      const linked = rows.find((row) => row.shared_spell_id === spell.shared_spell_id);
      if (linked?.id) await removeCharacterSpell(linked.id);
    } catch {
      createToast('Errore rimozione associazione incantesimo', 'error');
      return;
    }
  }
  const spells = Array.isArray(character.data?.spells) ? character.data.spells : [];
  await saveCharacterData(character, {
    ...(character.data || {}),
    spells: spells.filter((entry) => entry.id !== spell.id)
  }, 'Incantesimo eliminato', onRefresh);
}

async function addSpells({ character, button, openPicker, onRefresh }) {
  const dialog = button.closest('dialog');
  const present = (options) => presentSheetDetail(dialog, options);
  try {
    const preferredRulesVersion = (character.data?.spells || [])
      .find((entry) => ['2014', '2024'].includes(String(entry.rules_version)))?.rules_version || '2014';
    const selected = await openPicker(present, {
      defaultRulesVersion: preferredRulesVersion,
      canPrepare: Boolean(character.data?.spellcasting?.can_prepare),
      onCreateSpell: () => openSpellDrawer(character, onRefresh, null, { present })
    });
    if (!selected?.length) return;
    const current = Array.isArray(character.data?.spells) ? character.data.spells : [];
    const linkedIds = new Set(current.map((entry) => String(entry.shared_spell_id || '')).filter(Boolean));
    const spellsToAdd = selected.filter((spell) => !linkedIds.has(String(spell.id)));
    const duplicateCount = selected.length - spellsToAdd.length;
    if (!spellsToAdd.length) return createToast('Gli incantesimi selezionati sono già presenti nella scheda', 'info');
    const limits = getCharacterSpellLimits(character);
    const leveledToAdd = spellsToAdd.filter((spell) => Number(spell.level) > 0);
    if (Number.isFinite(limits.knownRemaining) && leveledToAdd.length > limits.knownRemaining) {
      createToast(`Limite raggiunto: puoi aggiungere ancora ${limits.knownRemaining} incantesimi conosciuti`, 'error');
      return;
    }
    const preparedToAdd = leveledToAdd.filter((spell) => spell.assignment_prep_state === 'prepared');
    if (Number.isFinite(limits.preparedRemaining) && preparedToAdd.length > limits.preparedRemaining) {
      createToast(`Limite raggiunto: puoi preparare ancora ${limits.preparedRemaining} incantesimi`, 'error');
      return;
    }
    const mapped = spellsToAdd.map((spell) => mapSharedSpellToCharacterSpell(spell, {
      prepState: spell.assignment_prep_state === 'always' ? 'always' : 'prepared'
    }));
    if (character.user_id) {
      await Promise.all(spellsToAdd.map((spell, index) => assignSharedSpellToCharacter({
        user_id: character.user_id,
        character_id: character.id,
        shared_spell_id: spell.id,
        prep_state: mapped[index].prep_state === 'always' ? 'always_prepared' : 'prepared'
      })));
    }
    await saveCharacterData(character, {
      ...(character.data || {}), spells: [...current, ...mapped]
    }, `${mapped.length} ${mapped.length === 1 ? 'incantesimo aggiunto' : 'incantesimi aggiunti'} dalla raccolta`, onRefresh);
    if (duplicateCount) createToast(`${duplicateCount} incantesimi già presenti sono stati ignorati`, 'info');
  } catch {
    createToast('Errore durante l\'associazione dell\'incantesimo condiviso', 'error');
  }
}

function openSpellDamage(character, spell, level, initialAttackCount = 1, criticalAttackIndexes = []) {
  const config = buildSpellDamageOverlayConfig(spell, level);
  if (!config) return createToast('Danno non calcolabile per questo incantesimo.', 'error');
  openDiceOverlay({
    keepOpen: true, mode: 'generic', rollType: 'DMG', characterId: character.id,
    historyLabel: spell.name || null, sneakAttackDice: character.data?.sneak_attack_dice || null,
    allowMultipleAttacks: initialAttackCount > 1, initialAttackCount, criticalAttackIndexes, ...config
  });
}

function openSpellAttack(character, spell, button) {
  const modifier = Number(button?.dataset.attackModifier);
  const castLevel = Number(spell.cast_level ?? spell.level) || 0;
  const damageConfig = buildSpellDamageOverlayConfig(spell, castLevel);
  openDiceOverlay({
    keepOpen: true,
    mode: 'd20',
    rollType: 'TC',
    title: `Tiro per colpire · ${spell.name || 'Incantesimo'}`,
    modifier: Number.isFinite(modifier) ? modifier : 0,
    characterId: character.id,
    historyLabel: spell.name || 'Incantesimo',
    onRequestDamage: damageConfig
      ? ({ attackCount = 1, criticalAttackIndexes = [] } = {}) => openSpellDamage(character, spell, castLevel, attackCount, criticalAttackIndexes)
      : null
  });
}

async function castSpell(character, spell, onRefresh) {
  const level = Number(spell.level) || 0;
  if (level < 1) return;
  const selectedLevel = await chooseSpellSlotLevel(character, spell);
  if (!selectedLevel || !await consumeSpellSlot(character, selectedLevel, onRefresh)) return;
  const refreshed = getState().characters.find((entry) => normalizeCharacterId(entry.id) === normalizeCharacterId(character.id)) || character;
  if (spell.concentration && !refreshed.data?.concentration_active) {
    await saveCharacterData(refreshed, { ...refreshed.data, concentration_active: true }, 'Concentrazione attiva', onRefresh);
  }
  await onRefresh?.();
  openSpellDamage(character, spell, selectedLevel);
}

export function bindSpellShortcut({ container, character, canEditCharacter, openPicker, onRefresh }) {
  const getSpell = (id) => (Array.isArray(character?.data?.spells) ? character.data.spells : [])
    .find((spell) => String(spell.id) === String(id));
  bindGeneralModifierEditors({ container, character, canEditCharacter, onRefresh });
  container.querySelector('[data-add-spell]')?.addEventListener('click', (event) => {
    if (character) void addSpells({ character, button: event.currentTarget, openPicker, onRefresh });
  });
  container.querySelectorAll('[data-edit-spell]').forEach((button) => button.addEventListener('click', () => {
    const spell = getSpell(button.dataset.editSpell);
    if (spell) openSpellDrawer(character, onRefresh, spell);
  }));
  container.querySelectorAll('[data-delete-spell]').forEach((button) => button.addEventListener('click', () => {
    void deleteSpell(character, getSpell(button.dataset.deleteSpell), onRefresh);
  }));
  container.querySelector('[data-open-prepared-spells]')?.addEventListener('click', () => {
    void openPreparedSpellsModal(character, onRefresh);
  });
  container.querySelectorAll('[data-spell-quick-open]').forEach((button) => button.addEventListener('click', (event) => {
    if (button.dataset.conceptCardDetail !== undefined && event.target.closest('button') !== button) return;
    const spell = getSpell(button.dataset.spellQuickOpen);
    if (!spell) return;
    openSpellQuickDetailModal(character, spell, onRefresh, {
      present: (options) => presentSheetDetail(button.closest('dialog'), options),
      shortcutSize: false,
      onEdit: canEditCharacter ? () => openSpellDrawer(character, onRefresh, spell) : null,
      onDelete: canEditCharacter ? () => deleteSpell(character, spell, onRefresh) : null
    });
  }));
  container.querySelectorAll('[data-use-spell]').forEach((button) => button.addEventListener('click', () => {
    const spell = getSpell(button.dataset.useSpell);
    if (spell) void castSpell(character, spell, onRefresh);
  }));
  container.querySelectorAll('[data-roll-damage^="spell:"]').forEach((button) => button.addEventListener('click', () => {
    const spell = getSpell(button.dataset.rollDamage.replace('spell:', ''));
    if (spell) openSpellDamage(character, spell, Number(spell.cast_level ?? spell.level) || 0);
  }));
  container.querySelectorAll('[data-roll-attack^="spell:"]').forEach((button) => button.addEventListener('click', () => {
    const spell = getSpell(button.dataset.rollAttack.replace('spell:', ''));
    if (spell) openSpellAttack(character, spell, button);
  }));
  container.querySelectorAll('[data-consume-spell-slot]').forEach((button) => button.addEventListener('click', () => {
    const level = Number(button.dataset.consumeSpellSlot);
    if (character && Number.isFinite(level) && level > 0) void consumeSpellSlot(character, level, onRefresh);
  }));
  container.querySelectorAll('[data-restore-spell-slot]').forEach((button) => button.addEventListener('click', () => {
    const level = Number(button.dataset.restoreSpellSlot);
    if (character && Number.isFinite(level) && level > 0) void restoreSpellSlot(character, level, onRefresh);
  }));
}
