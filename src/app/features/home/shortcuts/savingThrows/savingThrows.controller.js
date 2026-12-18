import { createToast, openFormModal } from '../../../../shared/ui/components.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { applyDeathSaveRoll } from '../../../../shared/utils/character.js';
import { openDiceOverlay } from '../../../../shared/dice-roller/overlay/dice.js';
import { buildSavingThrowRollOptions } from './savingThrows.model.js';
import { getSituationalSavingThrowAdjustments } from '../../displayCharacter/rollAdjustments.controller.js';
import { escapeHtml } from '../../../../shared/utils/html.js';
import { openSingleRollBonusEditor } from '../shared/generalModifiers.js';
import { presentSheetDetail } from '../../../../shared/modal/sheetDetail.js';

function buildDeathSaveManagerContent(deathSaves = {}) {
  const successes = Math.max(0, Math.min(3, Number(deathSaves.successes) || 0));
  const failures = Math.max(0, Math.min(3, Number(deathSaves.failures) || 0));
  const track = (group, label, symbol, value) => `
    <section class="death-save-manager__track death-save-manager__track--${group}">
      <div><span aria-hidden="true">${symbol}</span><strong>${label}</strong><output data-death-save-output="${group}">${value}/3</output></div>
      <div class="death-save-manager__dots" role="group" aria-label="${label}">
        ${Array.from({ length: 3 }, (_, index) => `<button class="death-save-dot ${index < value ? 'is-filled' : ''}" type="button" data-modal-death-save="${group}" data-death-save-index="${index + 1}" aria-label="${label} ${index + 1}"><span aria-hidden="true"></span></button>`).join('')}
      </div>
    </section>`;
  return `
    <div class="death-save-manager">
      <div class="death-save-manager__intro">
        <span aria-hidden="true">†</span>
        <div><strong>Tiri salvezza contro morte</strong><small>Registra manualmente gli esiti oppure tira un d20.</small></div>
      </div>
      <input type="hidden" name="death_save_successes" value="${successes}" />
      <input type="hidden" name="death_save_failures" value="${failures}" />
      <div class="death-save-manager__tracks">
        ${track('successes', 'Successi', '✓', successes)}
        ${track('failures', 'Fallimenti', '✕', failures)}
      </div>
      <div class="death-save-manager__actions">
        <button class="cb__ghost death-save-manager__reset" type="button" data-reset-death-saves><span aria-hidden="true">↺</span> Azzera</button>
        <button class="cb__primary death-save-manager__roll" type="button" data-modal-roll-death-save><span aria-hidden="true">🎲</span> Tira TS morte</button>
      </div>
    </div>`;
}

export function bindSavingThrowsShortcut({ container, character, canEditCharacter, openRoller, onRefresh }) {
  container.querySelectorAll('[data-saving-throw-card]')
  .forEach((card) => {
  const openRoll = async () => {
  if (!character) return;
  const saveKey = card.dataset.savingThrowCard;
  if (!saveKey) return;
  const options = buildSavingThrowRollOptions(character);
  const selected = options.find((entry) => entry.value === saveKey);
  if (!selected) return;
  const situations = getSituationalSavingThrowAdjustments(character, saveKey);
  let selectedSituation = null;
  if (situations.length) {
    const content = document.createElement('div');
    content.className = 'saving-throw-context-picker';
    content.innerHTML = `<p>Questo tiro ha modificatori situazionali. Scegli il contesto applicabile.</p><div>
      <label><input type="radio" name="saving_throw_context" value="" checked><span><strong>Tiro normale</strong><small>Nessuna restrizione specifica</small></span></label>
      ${situations.map((entry, index) => `<label><input type="radio" name="saving_throw_context" value="${index}"><span><strong>${entry.mode === 'advantage' ? 'Vantaggio' : 'Svantaggio'}</strong><small>${escapeHtml(entry.label)}</small></span></label>`).join('')}
    </div>`;
    const contextData = await openFormModal({ title: `Contesto del TS • ${selected.shortLabel}`, submitLabel: 'Continua al tiro', content, cardClass: 'modal-card--saving-throw-context' });
    if (!contextData) return;
    const contextIndex = contextData.get('saving_throw_context');
    if (contextIndex !== '') selectedSituation = situations[Number(contextIndex)] || null;
  }
  if (selectedSituation) {
    selected.rollMode = selectedSituation.mode;
    selected.rollModeReason = `${selectedSituation.mode === 'advantage' ? 'Vantaggio' : 'Svantaggio'}: ${selectedSituation.label}.`;
  }
  openRoller({
  title: `Tiro salvezza • ${selected.shortLabel || selected.label}`,
  mode: 'd20',
  rollType: 'TS',
  selection: {
  label: 'Tiro salvezza',
  options,
  value: selected.value
  },
  allowInspiration: Boolean(character?.data?.inspiration) && canEditCharacter,
  weakPoints: Number(character?.data?.hp?.weak_points) || 0,
  characterId: character.id
  });
  };
  card.addEventListener('click', (event) => {
  if (event.target.closest('[data-edit-roll-bonus]')) return;
  void openRoll();
  });
  card.addEventListener('keydown', (event) => {
  if (!['Enter', ' '].includes(event.key) || event.target.closest('button')) return;
  event.preventDefault();
  void openRoll();
  });
  });

  container.querySelectorAll('[data-edit-roll-bonus="savingThrows"]').forEach((button) => button.addEventListener('click', async (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (!canEditCharacter) return;
  const dialog = button.closest('dialog.sheet-detail');
  const present = dialog?.open ? (options) => presentSheetDetail(dialog, options) : undefined;
  await openSingleRollBonusEditor(character, 'savingThrows', button.dataset.rollKey, button.dataset.rollLabel, onRefresh, { present });
  }));
  
  const deathSaveManagerButton = container.querySelector('[data-manage-death-saves]');
  if (deathSaveManagerButton && character && canEditCharacter) {
  deathSaveManagerButton.addEventListener('click', async () => {
  const initialDeathSaves = character.data?.death_saves || {};
  const content = document.createElement('div');
  content.innerHTML = buildDeathSaveManagerContent(initialDeathSaves);
  const values = {
  successes: Math.max(0, Math.min(3, Number(initialDeathSaves.successes) || 0)),
  failures: Math.max(0, Math.min(3, Number(initialDeathSaves.failures) || 0))
  };
  const syncManager = () => {
  ['successes', 'failures'].forEach((group) => {
  const input = content.querySelector(`[name="death_save_${group}"]`);
  const output = content.querySelector(`[data-death-save-output="${group}"]`);
  if (input) input.value = String(values[group]);
  if (output) output.textContent = `${values[group]}/3`;
  content.querySelectorAll(`[data-modal-death-save="${group}"]`).forEach((dot) => {
  dot.classList.toggle('is-filled', Number(dot.dataset.deathSaveIndex) <= values[group]);
  });
  });
  const rollButton = content.querySelector('[data-modal-roll-death-save]');
  if (rollButton) rollButton.disabled = values.successes >= 3 || values.failures >= 3;
  };
  const formData = await openFormModal({
  title: 'Gestisci TS contro morte',
  content,
  submitLabel: 'Salva',
  cancelLabel: 'Annulla',
  cardClass: 'modal-card--death-saves',
  onOpen: () => {
  const dotHandlers = [];
  content.querySelectorAll('[data-modal-death-save]').forEach((dot) => {
  const handler = () => {
  const group = dot.dataset.modalDeathSave;
  const index = Number(dot.dataset.deathSaveIndex);
  values[group] = values[group] === index ? index - 1 : index;
  syncManager();
  };
  dot.addEventListener('click', handler);
  dotHandlers.push([dot, handler]);
  });
  const resetButton = content.querySelector('[data-reset-death-saves]');
  const resetHandler = () => {
  values.successes = 0;
  values.failures = 0;
  syncManager();
  };
  resetButton?.addEventListener('click', resetHandler);
  const rollButton = content.querySelector('[data-modal-roll-death-save]');
  const rollHandler = () => {
  if (values.successes >= 3 || values.failures >= 3) {
  createToast('Azzera i TS morte prima di effettuare un nuovo tiro', 'error');
  return;
  }
  openDiceOverlay({
  title: 'Tiro salvezza su morte',
  mode: 'death-save',
  keepOpen: true,
  modifier: 0,
  rollType: 'TS',
  characterId: character.id,
  historyLabel: 'TS morte',
  onRollComplete: ({ value }) => {
  const result = applyDeathSaveRoll(values, value);
  if (!result) return;
  values.successes = result.successes;
  values.failures = result.failures;
  syncManager();
  const messages = {
  'critical-success': '20 naturale: 2 successi',
  'critical-failure': '1 naturale: 2 fallimenti',
  success: 'TS morte superato: 1 successo',
  failure: 'TS morte fallito: 1 fallimento'
  };
  createToast(messages[result.outcome], result.outcome.includes('failure') ? 'error' : 'success');
  }
  });
  };
  rollButton?.addEventListener('click', rollHandler);
  syncManager();
  return () => {
  dotHandlers.forEach(([dot, handler]) => dot.removeEventListener('click', handler));
  resetButton?.removeEventListener('click', resetHandler);
  rollButton?.removeEventListener('click', rollHandler);
  };
  }
  });
  if (!formData) return;
  const nextDeathSaves = {
  successes: Math.max(0, Math.min(3, Number(formData.get('death_save_successes')) || 0)),
  failures: Math.max(0, Math.min(3, Number(formData.get('death_save_failures')) || 0))
  };
  await saveCharacterData(character, {
  ...(character.data || {}),
  death_saves: nextDeathSaves
  }, 'Tiri salvezza contro morte aggiornati', () => onRefresh?.());
  });
  }
}

