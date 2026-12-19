import { attachNumberStepper, buildInput, buildSelect } from '../../shared/ui/components.js';
import { getAbilityModifier, normalizeNumber } from '../../shared/utils/character.js';
import { inferCharacterCasterClasses, SPELLCASTER_CLASS_OPTIONS } from '../home/shortcuts/spells/preparation.js';

export function buildCharacterCombatFields({ characterData, abilitySection, hasWeaponMasteryFeature }) {
  const spellcasting = characterData.spellcasting || {};
  const selectedCasterClasses = new Set(inferCharacterCasterClasses(characterData));
  const spellSlots = spellcasting.slots || {};
  const spellSlotsMax = spellcasting.slots_max || {};
  const combatSection = document.createElement('div');
  combatSection.className = 'character-edit-section character-edit-section--combat compact-character-section';
  combatSection.innerHTML = '<h4>Combattimento</h4>';
  const combatValuesGrid = document.createElement('div');
  combatValuesGrid.className = 'character-edit-grid character-combat-values-grid';
  combatValuesGrid.appendChild(buildInput({
    label: 'Bonus danni extra (mischia)',
    name: 'damage_bonus_melee',
    type: 'number',
    value: characterData.damage_bonus_melee ?? characterData.damage_bonus ?? 0
  }));
  combatValuesGrid.appendChild(buildInput({
    label: 'Bonus danni extra (distanza)',
    name: 'damage_bonus_ranged',
    type: 'number',
    value: characterData.damage_bonus_ranged ?? characterData.damage_bonus ?? 0
  }));
  combatValuesGrid.appendChild(buildInput({
    label: 'Attacchi extra',
    name: 'extra_attacks',
    type: 'number',
    value: characterData.extra_attacks ?? 0
  }));
  combatValuesGrid.appendChild(buildInput({
    label: 'Dadi attacco furtivo',
    name: 'sneak_attack_dice',
    placeholder: 'Es. 2d6',
    value: characterData.sneak_attack_dice ?? ''
  }));
  combatSection.appendChild(combatValuesGrid);

  const weaponMasteryFeatureField = document.createElement('div');
  weaponMasteryFeatureField.className = 'character-option-card';
  weaponMasteryFeatureField.innerHTML = `
    <label class="ui-choice-card ui-choice-card--wide">
      <input class="ui-choice-card__input" type="checkbox" name="weapon_mastery_enabled" />
      <span class="ui-choice-card__check" aria-hidden="true">✓</span>
      <span class="ui-choice-card__text"><strong>Maestria armi</strong></span>
    </label>
  `;
  const weaponMasteryFeatureInput = weaponMasteryFeatureField.querySelector('input');
  if (weaponMasteryFeatureInput) {
    weaponMasteryFeatureInput.checked = hasWeaponMasteryFeature;
  }
  const spellcasterField = document.createElement('div');
  spellcasterField.className = 'character-option-card';
  spellcasterField.innerHTML = `
    <label class="ui-choice-card ui-choice-card--wide">
      <input class="ui-choice-card__input" type="checkbox" name="is_spellcaster" />
      <span class="ui-choice-card__check" aria-hidden="true">✓</span>
      <span class="ui-choice-card__text"><strong>Incantatore</strong></span>
    </label>
  `;
  const spellcasterInput = spellcasterField.querySelector('input');
  if (spellcasterInput) {
    spellcasterInput.checked = Boolean(characterData.is_spellcaster);
  }
  const wildShapeField = document.createElement('div');
  wildShapeField.className = 'character-option-card';
  wildShapeField.innerHTML = `
    <label class="ui-choice-card ui-choice-card--wide">
      <input class="ui-choice-card__input" type="checkbox" name="wild_shape_enabled" />
      <span class="ui-choice-card__check" aria-hidden="true">✓</span>
      <span class="ui-choice-card__text"><strong>Può trasformarsi</strong></span>
    </label>
  `;
  const wildShapeInput = wildShapeField.querySelector('input');
  if (wildShapeInput) {
    wildShapeInput.checked = Boolean(characterData.wild_shape_enabled);
  }
  const combatFeatureGrid = document.createElement('div');
  combatFeatureGrid.className = 'character-combat-feature-grid';
  combatFeatureGrid.append(wildShapeField, weaponMasteryFeatureField, spellcasterField);
  combatSection.appendChild(combatFeatureGrid);
  const spellcastingSection = document.createElement('div');
  spellcastingSection.className = 'character-edit-section character-edit-section--spellcasting spellcasting-section compact-character-section';
  spellcastingSection.innerHTML = '<h4>Magia</h4>';
  const spellcastingGrid = document.createElement('div');
  spellcastingGrid.className = 'character-edit-grid';
  const spellcastingAbilityField = document.createElement('label');
  spellcastingAbilityField.className = 'field';
  spellcastingAbilityField.innerHTML = '<span>Caratteristica da incantatore</span>';
  const spellcastingAbilitySelect = buildSelect([
    { value: '', label: 'Seleziona...' },
    { value: 'int', label: 'Intelligenza' },
    { value: 'wis', label: 'Saggezza' },
    { value: 'cha', label: 'Carisma' },
    { value: 'str', label: 'Forza' },
    { value: 'dex', label: 'Destrezza' },
    { value: 'con', label: 'Costituzione' }
  ], spellcasting.ability ?? '');
  spellcastingAbilitySelect.name = 'spellcasting_ability';
  spellcastingAbilityField.appendChild(spellcastingAbilitySelect);
  spellcastingGrid.appendChild(spellcastingAbilityField);
  const spellSaveField = buildInput({
    label: 'CD incantesimi',
    name: 'spell_save_dc',
    type: 'number',
    value: ''
  });
  const spellSaveInput = spellSaveField.querySelector('input');
  if (spellSaveInput) {
    spellSaveInput.readOnly = true;
    spellSaveInput.disabled = true;
  }
  spellcastingGrid.appendChild(spellSaveField);
  const spellAttackField = buildInput({
    label: 'Tiro per colpire incantesimi',
    name: 'spell_attack_bonus',
    type: 'number',
    value: ''
  });
  const spellAttackInput = spellAttackField.querySelector('input');
  if (spellAttackInput) {
    spellAttackInput.readOnly = true;
    spellAttackInput.disabled = true;
  }
  spellcastingGrid.appendChild(spellAttackField);
  const knownSpellLimitField = buildInput({
    label: 'Numero incantesimi conosciuti',
    name: 'spell_known_limit',
    type: 'number',
    value: spellcasting.known_limit ?? ''
  });
  const preparedSpellLimitField = buildInput({
    label: 'Numero incantesimi preparabili',
    name: 'spell_prepared_limit',
    type: 'number',
    value: spellcasting.prepared_limit ?? ''
  });
  [knownSpellLimitField, preparedSpellLimitField].forEach((field) => {
    const input = field.querySelector('input');
    if (!input) return;
    input.min = '0';
    input.step = '1';
    attachNumberStepper(input);
    spellcastingGrid.appendChild(field);
  });
  spellcastingSection.appendChild(spellcastingGrid);
  const spellListConfig = document.createElement('section');
  spellListConfig.className = 'spell-list-config';
  spellListConfig.innerHTML = `
    <div class="spell-list-config__heading">
      <div>
        <strong>Liste disponibili per la preparazione</strong>
        <small>Puoi combinare più classi per personaggi multiclasse.</small>
      </div>
    </div>
    <div class="spell-list-config__classes" role="group" aria-label="Liste incantesimi disponibili">
      ${SPELLCASTER_CLASS_OPTIONS.map((casterClass) => `
        <label class="ui-choice-chip">
          <input type="checkbox" name="spell_caster_classes" value="${casterClass}" ${selectedCasterClasses.has(casterClass) ? 'checked' : ''} />
          <span>${casterClass.charAt(0).toUpperCase()}${casterClass.slice(1)}</span>
        </label>
      `).join('')}
    </div>
  `;
  spellcastingSection.appendChild(spellListConfig);
  const slotGrid = document.createElement('div');
  slotGrid.className = 'spell-slot-edit-grid';
  Array.from({ length: 9 }, (_, index) => index + 1).forEach((level) => {
    const remainingSlots = Math.max(0, Number(spellSlots[level]) || 0);
    const totalSlots = Math.max(remainingSlots, Number(spellSlotsMax[level]) || 0);
    const usedSlots = Math.max(0, totalSlots - remainingSlots);
    const slotRow = document.createElement('div');
    slotRow.className = 'spell-slot-edit-row';
    slotRow.appendChild(buildInput({
      label: `${level}° totali`,
      name: `spell_slot_max_${level}`,
      type: 'number',
      value: totalSlots
    }));
    slotRow.appendChild(buildInput({
      label: 'Usati',
      name: `spell_slot_used_${level}`,
      type: 'number',
      value: usedSlots
    }));
    slotGrid.appendChild(slotRow);
  });
  spellcastingSection.appendChild(slotGrid);
  const slotRechargeField = document.createElement('label');
  slotRechargeField.className = 'field';
  slotRechargeField.innerHTML = '<span>Ricarica slot</span>';
  const slotRechargeSelect = buildSelect([
    { value: 'short_rest', label: 'Riposo breve' },
    { value: 'long_rest', label: 'Riposo lungo' }
  ], spellcasting.recharge ?? 'long_rest');
  slotRechargeSelect.name = 'spell_slot_recharge';
  slotRechargeField.appendChild(slotRechargeSelect);
  const canPrepareField = document.createElement('div');
  canPrepareField.className = 'character-option-card';
  canPrepareField.innerHTML = `
    <label class="ui-choice-card ui-choice-card--wide">
      <input class="ui-choice-card__input" type="checkbox" name="spell_can_prepare" />
      <span class="ui-choice-card__check" aria-hidden="true">✓</span>
      <span class="ui-choice-card__text"><strong>Incantatore con preparazione</strong></span>
    </label>
  `;
  const canPrepareInput = canPrepareField.querySelector('input');
  if (canPrepareInput) {
    canPrepareInput.checked = Boolean(spellcasting.can_prepare);
  }
  const syncSpellLimitFields = () => {
    const prepares = Boolean(canPrepareInput?.checked);
    knownSpellLimitField.hidden = prepares;
    preparedSpellLimitField.hidden = !prepares;
  };
  canPrepareInput?.addEventListener('change', syncSpellLimitFields);
  syncSpellLimitFields();
  const spellcastingOptions = document.createElement('div');
  spellcastingOptions.className = 'spellcasting-options-grid';
  spellcastingOptions.append(slotRechargeField, canPrepareField);
  spellcastingSection.appendChild(spellcastingOptions);
  const abilityInputs = {
    str: abilitySection.querySelector('input[name="ability_str"]'),
    dex: abilitySection.querySelector('input[name="ability_dex"]'),
    con: abilitySection.querySelector('input[name="ability_con"]'),
    int: abilitySection.querySelector('input[name="ability_int"]'),
    wis: abilitySection.querySelector('input[name="ability_wis"]'),
    cha: abilitySection.querySelector('input[name="ability_cha"]')
  };
  const proficiencyInput = abilitySection.querySelector('input[name="proficiency_bonus"]');
  const syncSpellcastingDerived = () => {
    const selectedAbility = spellcastingAbilitySelect.value;
    const abilityValue = selectedAbility ? abilityInputs[selectedAbility]?.value : null;
    const abilityMod = getAbilityModifier(abilityValue);
    const proficiencyBonus = normalizeNumber(proficiencyInput?.value);
    const saveValue = abilityMod === null || proficiencyBonus === null
      ? ''
      : String(8 + abilityMod + proficiencyBonus);
    const attackValue = abilityMod === null || proficiencyBonus === null
      ? ''
      : String(abilityMod + proficiencyBonus);
    if (spellSaveInput) spellSaveInput.value = saveValue;
    if (spellAttackInput) spellAttackInput.value = attackValue;
  };
  const toggleSpellcastingSection = () => {
    if (!spellcasterInput) return;
    const enabled = spellcasterInput.checked;
    spellcastingSection.hidden = !enabled;
    spellcastingSection.setAttribute('aria-hidden', String(!enabled));
    combatSection.classList.toggle('is-combat-only', !enabled);
  };
  spellcasterInput?.addEventListener('change', toggleSpellcastingSection);
  spellcastingAbilitySelect.addEventListener('change', syncSpellcastingDerived);
  Object.values(abilityInputs).forEach((input) => input?.addEventListener('input', syncSpellcastingDerived));
  proficiencyInput?.addEventListener('input', syncSpellcastingDerived);
  toggleSpellcastingSection();
  syncSpellcastingDerived();
  return { combatSection, spellcastingSection, weaponMasteryFeatureInput };
}
