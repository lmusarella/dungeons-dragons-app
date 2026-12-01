import { buildSelect } from '../../../../shared/ui/components.js';
import { damageTypeList } from '../../../../shared/constants/character.js';
import { getAutomaticRollAdjustment, getRollAdjustmentGroups } from '../../displayCharacter/rollAdjustments.controller.js';
import { ROLL_ADJUSTMENT_MODE_OPTIONS, rollAdjustmentSourceOptions } from '../../home.constants.js';

export function buildRollAdjustmentFields(character, items = []) {
  const stored = character?.data?.roll_adjustments || {};
  const adjustments = {
    attack_rolls: stored.attack_rolls || {},
    saving_throws: stored.saving_throws || {},
    skills: stored.skills || {}
  };
  const form = document.createElement('div');
  form.className = 'modal-form-grid ui-form-grid compact-settings-form compact-settings-form--rolls';
  const buildRows = (title, scope, entries) => {
    const section = document.createElement('section');
    section.className = 'character-edit-section compact-settings-section';
    section.innerHTML = `<h4>${title}</h4><p class="muted compact-settings-help">Indica solo gli override manuali; gli effetti automatici restano visibili sotto la riga.</p>`;
    const grid = document.createElement('div');
    grid.className = 'compact-setting-grid compact-setting-grid--roll';
    entries.forEach(entry => {
      const current = adjustments[scope]?.[entry.key] || {};
      const automatic = getAutomaticRollAdjustment(character, items, scope, entry);
      const row = document.createElement('div');
      row.className = 'compact-setting-row compact-setting-row--roll';
      const modeField = document.createElement('label');
      modeField.className = 'field compact-setting-field';
      const modeLabel = document.createElement('span');
      modeLabel.textContent = entry.label;
      const modeSelect = buildSelect(ROLL_ADJUSTMENT_MODE_OPTIONS, current.mode || automatic.mode);
      modeSelect.name = `roll_${scope}_${entry.key}_mode`;
      modeField.append(modeLabel, modeSelect);
      const sourceField = document.createElement('label');
      sourceField.className = 'field compact-setting-field';
      const sourceLabel = document.createElement('span');
      sourceLabel.textContent = 'Fonte manuale';
      const sourceSelect = buildSelect(rollAdjustmentSourceOptions, current.source || automatic.source);
      sourceSelect.name = `roll_${scope}_${entry.key}_source`;
      sourceField.append(sourceLabel, sourceSelect);
      row.append(modeField, sourceField);
      if (automatic.effects.length) {
        const automaticList = document.createElement('p');
        automaticList.className = 'muted compact-setting-note';
        automaticList.textContent = `Automatico: ${automatic.effects.map(effect => effect.reason).join(' ')}`;
        row.appendChild(automaticList);
      }
      grid.appendChild(row);
    });
    section.appendChild(grid);
    form.appendChild(section);
  };
  getRollAdjustmentGroups(character, items).forEach(({ title, scope, entries }) => buildRows(title, scope, entries));
  return form;
}

export function buildDamageDefenseFields(character) {
  const defenses = character?.data?.damage_defenses || {};
  const grouped = damageTypeList.reduce((groups, type) => {
    const group = type.group || 'Altro';
    if (!groups[group]) groups[group] = [];
    groups[group].push(type);
    return groups;
  }, {});
  const form = document.createElement('div');
  form.className = 'modal-form-grid ui-form-grid compact-settings-form compact-settings-form--defenses';
  form.innerHTML = Object.entries(grouped).map(([group, types]) => `
    <section class="character-edit-section compact-settings-section">
      <h4>${group}</h4>
      <div class="compact-setting-grid compact-setting-grid--defense">
        ${types.map(type => `
          <div class="compact-setting-row compact-setting-row--defense">
            <strong>${type.label}</strong>
            <div class="character-toggle-group">
              <label class="ui-choice-chip"><input type="checkbox" name="damage_resistance_${type.key}" ${Array.isArray(defenses.resistances) && defenses.resistances.includes(type.key) ? 'checked' : ''} /><span>Resistenza</span></label>
              <label class="ui-choice-chip"><input type="checkbox" name="damage_immunity_${type.key}" ${Array.isArray(defenses.immunities) && defenses.immunities.includes(type.key) ? 'checked' : ''} /><span>Immunità</span></label>
            </div>
          </div>`).join('')}
      </div>
    </section>`).join('');
  return form;
}
