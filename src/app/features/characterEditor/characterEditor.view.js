import { buildInput, buildSelect, buildTextarea } from '../../shared/ui/components.js';
import { abilityShortLabel, damageTypeList, equipmentProficiencyList, savingThrowList, skillList } from '../../shared/constants/character.js';
import { normalizeNumber } from '../../shared/utils/character.js';
import { weaponMasteries2024 } from '../home/shortcuts/inventory/weaponProperties.js';
import { ROLL_ADJUSTMENT_MODE_OPTIONS } from '../home/home.constants.js';
import { DRAWER_ROLL_ADJUSTMENT_SOURCE_OPTIONS } from './characterEditor.constants.js';
import { buildCharacterEditorWizard } from './characterEditor.wizard.view.js';
import { buildCharacterCombatFields } from './characterEditor.combat.view.js';

export function buildCharacterEditorView({ character, characterData, characterRulesVersion, cachedItems }) {
  const hp = characterData.hp || {};
  const hitDice = characterData.hit_dice || {};
  const abilities = characterData.abilities || {};
  const skillStates = characterData.skills || {};
  const skillMasteryStates = characterData.skill_mastery || {};
  const savingStates = characterData.saving_throws || {};
  const proficiencies = characterData.proficiencies || {};
  const selectedWeaponMasteries = Array.isArray(characterData.weapon_masteries) ? characterData.weapon_masteries : [];
  const hasWeaponMasteryFeature = Boolean(characterData.weapon_mastery_enabled) || selectedWeaponMasteries.length > 0;
  const damageDefenses = characterData.damage_defenses || {};
  const rollAdjustments = characterData.roll_adjustments || { attack_rolls: {}, saving_throws: {}, skills: {} };
  const acAbilityModifiers = characterData.ac_ability_modifiers || {};
  const spellcasting = characterData.spellcasting || {};
  const form = document.createElement('div');
  form.className = 'character-edit-form character-edit-form--guided';
  const buildEditGroup = (title, sections, { icon = '', description = '', layoutClass = '' } = {}) => {
    const group = document.createElement('section');
    group.className = 'character-edit-group';
    if (layoutClass) group.classList.add(layoutClass);

    const header = document.createElement('header');
    header.className = 'character-edit-group__header';
    if (icon) {
      const iconEl = document.createElement('span');
      iconEl.className = 'character-edit-group__icon';
      iconEl.setAttribute('aria-hidden', 'true');
      iconEl.textContent = icon;
      header.appendChild(iconEl);
    }
    const heading = document.createElement('div');
    heading.className = 'character-edit-group__heading';
    heading.innerHTML = `<h3>${title}</h3>${description ? `<p>${description}</p>` : ''}`;
    header.appendChild(heading);

    const content = document.createElement('div');
    content.className = 'character-edit-group__content';
    if (layoutClass) content.classList.add(`${layoutClass}__content`);
    sections.forEach((section) => {
      section.classList.add('character-edit-subsection');
      content.appendChild(section);
    });
    group.append(header, content);
    return group;
  };

  const mainSection = document.createElement('div');
  mainSection.className = 'character-edit-section character-edit-section--identity';
 
  const identityRow = document.createElement('div');
  identityRow.className = 'character-edit-grid character-edit-grid--identity';
  const nameField = buildInput({ label: 'Nome', name: 'name', placeholder: 'Es. Aria', value: character?.name ?? '' });
  nameField.querySelector('input').required = true;
  identityRow.appendChild(nameField);
  const legacyClassField = buildInput({ label: 'Classe', name: 'class_name', value: characterData.class_name ?? characterData.class_archetype ?? '' });
  const legacySubclassField = buildInput({ label: 'Archetipo', name: 'archetype', value: characterData.archetype ?? '' });
  identityRow.appendChild(legacyClassField);
  identityRow.appendChild(legacySubclassField);
  mainSection.appendChild(identityRow);
  const mainGrid = document.createElement('div');
  mainGrid.className = 'character-edit-grid';
  mainGrid.appendChild(buildInput({ label: 'Livello', name: 'level', type: 'number', value: characterData.level ?? '' }));
  const legacySpeciesField = buildInput({ label: 'Razza', name: 'race', value: characterData.race ?? '' });
  mainGrid.appendChild(legacySpeciesField);
  mainGrid.appendChild(buildInput({ label: 'Allineamento', name: 'alignment', value: characterData.alignment ?? '' }));
  const characterSystemField = document.createElement('label');
  characterSystemField.className = 'field';
  characterSystemField.innerHTML = '<span>Regole del personaggio</span>';
  const characterSystemSelect = buildSelect([
    { value: '2014', label: 'D&D 2014' },
    { value: '2024', label: 'D&D 2024' }
  ], characterRulesVersion);
  characterSystemSelect.name = 'spell_rules_version';
  characterSystemField.appendChild(characterSystemSelect);
  mainGrid.appendChild(characterSystemField);
  mainSection.appendChild(mainGrid);
  const backgroundSection = document.createElement('div');
  backgroundSection.className = 'character-edit-section character-edit-section--background';
  const backgroundGrid = document.createElement('div');
  backgroundGrid.className = 'character-edit-grid';
  const legacyBackgroundField = buildInput({ label: 'Background', name: 'background', value: characterData.background ?? '' });
  backgroundGrid.appendChild(legacyBackgroundField);
  backgroundSection.appendChild(backgroundGrid);
  backgroundSection.appendChild(buildTextarea({
    label: 'Descrizione background',
    name: 'description',
    placeholder: 'Dettagli sul background, origini e tratti distintivi...',
    value: characterData.description ?? ''
  }));

  const statsSection = document.createElement('div');
  statsSection.className = 'character-edit-section character-edit-section--vitals compact-character-section';
  statsSection.innerHTML = '<h4>Vita e difesa</h4>';
  const vitalGrid = document.createElement('div');
  vitalGrid.className = 'character-vitals-grid';
  vitalGrid.appendChild(buildInput({ label: 'HP attuali', name: 'hp_current', type: 'number', value: hp.current ?? 0 }));
  vitalGrid.appendChild(buildInput({ label: 'HP massimi', name: 'hp_max', type: 'number', value: hp.max ?? 0 }));
  vitalGrid.appendChild(buildInput({ label: 'HP temporanei', name: 'hp_temp', type: 'number', value: hp.temp ?? 0 }));
  vitalGrid.appendChild(buildInput({ label: 'Classe Armatura', name: 'ac', type: 'number', value: characterData.ac ?? 0 }));
  vitalGrid.appendChild(buildInput({ label: 'Dado vita', name: 'hit_dice_die', placeholder: 'Es. d8', value: hitDice.die ?? '' }));
  vitalGrid.appendChild(buildInput({ label: 'Dadi vita totali', name: 'hit_dice_max', type: 'number', value: hitDice.max ?? 0 }));
  vitalGrid.appendChild(buildInput({ label: 'Dadi vita usati', name: 'hit_dice_used', type: 'number', value: hitDice.used ?? 0 }));
  vitalGrid.appendChild(buildInput({
    label: 'Modificatore CA totale',
    name: 'ac_bonus',
    type: 'number',
    value: characterData.ac_bonus ?? 0
  }));
  statsSection.appendChild(vitalGrid);

  const acSection = document.createElement('div');
  acSection.className = 'character-edit-section character-edit-section--armor-options compact-ac-options';
  acSection.innerHTML = `
    <div class="compact-ac-options__header">
      <h4>Opzioni CA base</h4>
      <span class="muted">Base 10 + DES; extra mod.</span>
    </div>
    <div class="compact-pill-grid compact-ac-options__grid">
      ${[
    { key: 'str', label: 'Forza' },
    { key: 'con', label: 'Costituzione' },
    { key: 'int', label: 'Intelligenza' },
    { key: 'wis', label: 'Saggezza' },
    { key: 'cha', label: 'Carisma' }
  ].map((ability) => `
        <label class="toggle-pill">
          <input type="checkbox" name="ac_mod_${ability.key}" ${acAbilityModifiers[ability.key] ? 'checked' : ''} />
          <span>${ability.label}</span>
        </label>
      `).join('')}
    </div>
  `;
  const abilitySection = document.createElement('div');
  abilitySection.className = 'character-edit-section character-edit-section--abilities compact-character-section';
  abilitySection.innerHTML = '<h4>Caratteristiche</h4>';
  const abilityGrid = document.createElement('div');
  abilityGrid.className = 'compact-ability-grid';
  abilityGrid.appendChild(buildInput({ label: 'Forza', name: 'ability_str', type: 'number', value: abilities.str ?? 0 }));
  abilityGrid.appendChild(buildInput({ label: 'Destrezza', name: 'ability_dex', type: 'number', value: abilities.dex ?? 0 }));
  abilityGrid.appendChild(buildInput({ label: 'Costituzione', name: 'ability_con', type: 'number', value: abilities.con ?? 0 }));
  abilityGrid.appendChild(buildInput({ label: 'Intelligenza', name: 'ability_int', type: 'number', value: abilities.int ?? 0 }));
  abilityGrid.appendChild(buildInput({ label: 'Saggezza', name: 'ability_wis', type: 'number', value: abilities.wis ?? 0 }));
  abilityGrid.appendChild(buildInput({ label: 'Carisma', name: 'ability_cha', type: 'number', value: abilities.cha ?? 0 }));
  abilitySection.appendChild(abilityGrid);
  const abilityMetaGrid = document.createElement('div');
  abilityMetaGrid.className = 'compact-character-meta-grid';
  abilityMetaGrid.appendChild(buildInput({ label: 'Bonus competenza', name: 'proficiency_bonus', type: 'number', value: characterData.proficiency_bonus ?? 0 }));
  abilityMetaGrid.appendChild(buildInput({ label: 'Iniziativa', name: 'initiative', type: 'number', value: characterData.initiative ?? 0 }));
  abilityMetaGrid.appendChild(buildInput({ label: 'Velocità', name: 'speed', type: 'number', value: characterData.speed ?? 0 }));
  const darkvisionField = document.createElement('div');
  darkvisionField.className = 'modal-toggle-field ui-toggle-field compact-darkvision-toggle';
  darkvisionField.innerHTML = `
    <span class="modal-toggle-field__label ui-toggle-field__label">Scurovisione</span>
    <label class="diceov-toggle condition-modal__toggle">
      <input type="checkbox" name="darkvision_enabled" ${characterData.darkvision_enabled ? 'checked' : ''} />
      <span class="diceov-toggle-track" aria-hidden="true"></span>
    </label>
  `;
  const darkvisionRangeField = buildInput({
    label: 'Range scurovisione (m)',
    name: 'darkvision_range_m',
    type: 'number',
    value: characterData.darkvision_range_m ?? 18
  });
  abilityMetaGrid.appendChild(darkvisionField);
  abilityMetaGrid.appendChild(darkvisionRangeField);
  abilitySection.appendChild(abilityMetaGrid);

  const skillSection = document.createElement('div');
  skillSection.className = 'character-edit-section character-edit-section--skills compact-character-section';
  skillSection.innerHTML = `
    <h4>Competenze e maestria</h4>
    <div class="compact-competency-grid">
      ${skillList.map((skill) => {
    const proficient = Boolean(skillStates[skill.key]);
    const mastery = Boolean(skillMasteryStates[skill.key]);
    return `
        <div class="compact-competency-row">
          <div class="character-skill-row__meta">
            <strong>${skill.label}</strong>
            <span class="muted">${abilityShortLabel[skill.ability]}</span>
          </div>
          <div class="character-toggle-group">
            <label class="toggle-pill">
              <input type="checkbox" name="skill_${skill.key}" ${proficient ? 'checked' : ''} />
              <span>Competenza</span>
            </label>
            <label class="toggle-pill">
              <input type="checkbox" name="mastery_${skill.key}" ${mastery ? 'checked' : ''} />
              <span>Maestria</span>
            </label>
          </div>
        </div>
      `;
  }).join('')}
    </div>
  `;
  const skillGeneralBonusField = buildInput({
    label: 'Bonus generale tiri abilità',
    name: 'skill_check_bonus',
    type: 'number',
    value: characterData.skill_check_bonus ?? 0
  });
  skillGeneralBonusField.classList.add('character-general-modifier-field');
  skillSection.querySelector('h4')?.after(skillGeneralBonusField);

  const savingSection = document.createElement('div');
  savingSection.className = 'character-edit-section character-edit-section--saving-throws compact-character-section';
  savingSection.innerHTML = `
    <h4>Tiri salvezza</h4>
    <div class="compact-pill-grid">
      ${savingThrowList.map((save) => {
    const proficient = Boolean(savingStates[save.key]);
    return `
        <label class="toggle-pill">
          <input type="checkbox" name="save_${save.key}" ${proficient ? 'checked' : ''} />
          <span>${save.label}</span>
        </label>
      `;
  }).join('')}
    </div>
  `;
  const savingThrowGeneralBonusField = buildInput({
    label: 'Bonus generale tiri salvezza',
    name: 'saving_throw_bonus',
    type: 'number',
    value: characterData.saving_throw_bonus ?? 0
  });
  savingThrowGeneralBonusField.classList.add('character-general-modifier-field');
  savingSection.querySelector('h4')?.after(savingThrowGeneralBonusField);

  const proficiencySection = document.createElement('div');
  proficiencySection.className = 'character-edit-section character-edit-section--equipment-proficiencies compact-character-section';
  proficiencySection.innerHTML = `
    <h4>Competenze equipaggiamento</h4>
    <div class="compact-pill-grid">
      ${equipmentProficiencyList.map((prof) => {
    const proficient = Boolean(proficiencies[prof.key]);
    return `
        <label class="toggle-pill">
          <input type="checkbox" name="prof_${prof.key}" ${proficient ? 'checked' : ''} />
          <span>${prof.label}</span>
        </label>
      `;
  }).join('')}
    </div>
  `;

  const { combatSection, spellcastingSection, weaponMasteryFeatureInput } = buildCharacterCombatFields({
    characterData, abilitySection, hasWeaponMasteryFeature
  });
  const damageDefenseSection = document.createElement('div');
  damageDefenseSection.className = 'character-edit-section compact-settings-form compact-settings-form--defenses';
  damageDefenseSection.innerHTML = `
    <div class="defense-editor-heading">
      <div>
        <h4>Resistenze & Immunità</h4>
        <p class="muted compact-settings-help">“Tutti i danni” copre ogni tipo nella modale Subisci danno.</p>
      </div>
    </div>
    <div class="defense-type-grid">
      ${damageTypeList.map((type) => `
        <div class="defense-type-card">
          <span class="defense-type-card__name">
            <small>${type.group || 'Altro'}</small>
            <strong>${type.label}</strong>
          </span>
          <label class="defense-choice defense-choice--resistance">
            <input type="checkbox" name="damage_resistance_${type.key}" ${(Array.isArray(damageDefenses.resistances) && damageDefenses.resistances.includes(type.key)) ? 'checked' : ''} />
            <span>Resistenza</span>
          </label>
          <label class="defense-choice defense-choice--immunity">
            <input type="checkbox" name="damage_immunity_${type.key}" ${(Array.isArray(damageDefenses.immunities) && damageDefenses.immunities.includes(type.key)) ? 'checked' : ''} />
            <span>Immunità</span>
          </label>
        </div>
      `).join('')}
    </div>
  `;

  const attackAdjustmentLabels = new Map();
  cachedItems
    .filter((item) => item.category === 'weapon'
      && item.equipable
      && (!character?.id || !item.character_id || String(item.character_id) === String(character.id))
      && (item.equip_slot || (Array.isArray(item.equip_slots) && item.equip_slots.length)))
    .forEach((item) => attackAdjustmentLabels.set(`weapon:${item.id ?? item.name}`, item.name || 'Arma'));
  (Array.isArray(characterData.spells) ? characterData.spells : [])
    .filter((spell) => (spell.kind === 'cantrip' || Number(spell.level) === 0) && spell.attack_roll && spell.damage_die)
    .forEach((spell) => attackAdjustmentLabels.set(`spell:${spell.id}`, spell.name || 'Incantesimo'));
  if (spellcasting.ability && normalizeNumber(characterData.proficiency_bonus) !== null) {
    attackAdjustmentLabels.set('spell-attack', 'Incantesimi');
  }
  Object.keys(rollAdjustments.attack_rolls || {}).forEach((key) => {
    if (!attackAdjustmentLabels.has(key)) attackAdjustmentLabels.set(key, key.replace(/^(weapon|spell):/, ''));
  });
  const adjustmentEntriesByScope = {
    attack_rolls: [...attackAdjustmentLabels].map(([key, label]) => ({ key, label })),
    saving_throws: savingThrowList.map((entry) => ({ key: entry.key, label: entry.label })),
    skills: skillList.map((entry) => ({ key: entry.key, label: entry.label }))
  };
  const rollAdjustmentSection = document.createElement('div');
  rollAdjustmentSection.className = 'character-edit-section character-edit-section--roll-adjustments compact-character-section';
  rollAdjustmentSection.innerHTML = `
    <div class="roll-adjustment-editor__intro">
      <h4>Vantaggi e svantaggi</h4>
      <p class="muted">Configura soltanto gli effetti manuali persistenti. Condizioni e altri effetti automatici continuano ad applicarsi durante il tiro.</p>
    </div>
  `;
  const buildAdjustmentGroup = (title, scope, entries) => {
    const section = document.createElement('section');
    section.className = 'roll-adjustment-editor__group';
    section.innerHTML = `<h5>${title}</h5>`;
    const grid = document.createElement('div');
    grid.className = 'roll-adjustment-editor__grid';
    if (!entries.length) {
      grid.innerHTML = '<p class="muted roll-adjustment-editor__empty">Nessun tiro configurato in questa categoria.</p>';
    }
    entries.forEach((entry) => {
      const current = rollAdjustments[scope]?.[entry.key] || {};
      const row = document.createElement('div');
      row.className = 'roll-adjustment-editor__row';
      const name = document.createElement('strong');
      name.textContent = entry.label;
      const mode = buildSelect(ROLL_ADJUSTMENT_MODE_OPTIONS, current.mode || '');
      mode.name = `roll_${scope}_${entry.key}_mode`;
      mode.setAttribute('aria-label', `Modalità per ${entry.label}`);
      const source = buildSelect(DRAWER_ROLL_ADJUSTMENT_SOURCE_OPTIONS, current.source || '');
      source.name = `roll_${scope}_${entry.key}_source`;
      source.setAttribute('aria-label', `Fonte per ${entry.label}`);
      row.append(name, mode, source);
      grid.appendChild(row);
    });
    section.appendChild(grid);
    return section;
  };
  rollAdjustmentSection.append(
    buildAdjustmentGroup('Tiri per colpire', 'attack_rolls', adjustmentEntriesByScope.attack_rolls),
    buildAdjustmentGroup('Tiri salvezza', 'saving_throws', adjustmentEntriesByScope.saving_throws),
    buildAdjustmentGroup('Abilità', 'skills', adjustmentEntriesByScope.skills)
  );

  const proficiencyNotesSection = document.createElement('div');
  proficiencyNotesSection.className = 'character-edit-section character-edit-section--proficiency-notes compact-character-section';
  proficiencyNotesSection.innerHTML = '<h4>Note e talenti</h4>';
  const proficiencyNotesGrid = document.createElement('div');
  proficiencyNotesGrid.className = 'character-edit-notes-grid';
  proficiencyNotesGrid.appendChild(buildTextarea({
    label: 'Competenze (strumenti, lingue, ecc.)',
    name: 'proficiency_notes',
    placeholder: 'Es. Strumenti: kit da ladro, strumenti musicali; Lingue: comune, elfico',
    value: characterData.proficiency_notes ?? ''
  }));
  proficiencyNotesGrid.appendChild(buildTextarea({
    label: 'Lingue conosciute',
    name: 'language_proficiencies',
    placeholder: 'Es. comune, elfico, draconico',
    value: characterData.language_proficiencies ?? ''
  }));
  proficiencyNotesGrid.appendChild(buildTextarea({
    label: 'Talenti',
    name: 'talents',
    placeholder: 'Es. Maestro d\'armi, Tiratore scelto',
    value: characterData.talents ?? ''
  }));
  proficiencyNotesGrid.appendChild(buildTextarea({
    label: 'Stili di combattimento',
    name: 'fighting_styles',
    placeholder: 'Es. Duellare, Difesa, Tiro con l’arco',
    value: characterData.fighting_styles ?? ''
  }));
  proficiencyNotesSection.appendChild(proficiencyNotesGrid);

  const weaponMasterySection = document.createElement('div');
  weaponMasterySection.className = 'character-edit-section character-edit-section--weapon-masteries compact-character-section';
  weaponMasterySection.innerHTML = `
    <h4>Maestrie delle armi (2024)</h4>
    <p class="muted compact-settings-help">Attiva il flag "Maestria armi" in questo step per selezionare le maestrie conosciute dal personaggio. Ogni arma dell'inventario può indicare quale maestria usa.</p>
    <div class="weapon-mastery-list">
      ${weaponMasteries2024.map((mastery) => `
        <label class="toggle-pill weapon-mastery-card">
          <input type="checkbox" name="weapon_mastery_${mastery.key}" ${selectedWeaponMasteries.includes(mastery.key) ? 'checked' : ''} />
          <span class="weapon-mastery-card__body">
            <strong>${mastery.label}</strong>
            <small>${mastery.summary}</small>
          </span>
        </label>
      `).join('')}
    </div>
  `;
  const syncWeaponMasteryControls = () => {
    const enabled = Boolean(weaponMasteryFeatureInput?.checked);
    weaponMasterySection.hidden = !enabled;
    weaponMasterySection.setAttribute('aria-hidden', String(!enabled));
    weaponMasterySection.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.disabled = !enabled;
    });
  };
  weaponMasteryFeatureInput?.addEventListener('change', syncWeaponMasteryControls);
  syncWeaponMasteryControls();

  const steps = [
    {
      title: 'Identità & Background',
      icon: '🪪',
      description: 'Identità, origini e storia del personaggio.',
      content: buildEditGroup('Identità & Background', [mainSection, backgroundSection], {
        icon: '🪪',
        description: 'Tutte le informazioni narrative e identificative, organizzate in un’unica schermata.',
        layoutClass: 'character-edit-group--identity-background'
      })
    },
    {
      title: 'Caratteristiche & Vita',
      icon: '❤️',
      description: 'Punteggi, PF, difesa, movimento e tiri salvezza.',
      content: buildEditGroup('Caratteristiche & Vita', [abilitySection, statsSection, savingSection, acSection], {
        icon: '❤️',
        description: 'I numeri principali della scheda sono allineati e leggibili in un solo passaggio.',
        layoutClass: 'character-edit-group--core-stats'
      })
    },
    {
      title: 'Abilità & Competenze',
      icon: '🧠',
      description: 'Abilità, maestrie, equipaggiamento, lingue e talenti.',
      content: buildEditGroup('Abilità & Competenze', [
        skillSection,
        proficiencySection,
        proficiencyNotesSection
      ], {
        icon: '🧠',
        description: 'Competenze operative e note libere sono raccolte senza duplicazioni.',
        layoutClass: 'character-edit-group--skills-proficiencies'
      })
    },
    {
      title: 'Combattimento e magia',
      icon: '⚔️',
      description: 'Attacchi, danni, incantesimi e slot.',
      content: buildEditGroup('Combattimento e magia', [combatSection, spellcastingSection, weaponMasterySection], {
        icon: '⚔️',
        description: 'Raccoglie i parametri globali di attacchi e incantesimi; le azioni si gestiscono dalle shortcut.',
        layoutClass: 'character-edit-group--combat-magic'
      })
    },
    {
      title: 'Resistenze & Immunità',
      icon: '🛡️',
      description: 'Riduzioni e immunità per tipo di danno.',
      content: buildEditGroup('Resistenze & Immunità', [damageDefenseSection], {
        icon: '🛡️',
        description: 'Seleziona difese e immunità in modo compatto, raggruppate per famiglia di danno.'
      })
    },
    {
      title: 'Vantaggi & Svantaggi',
      icon: '⚖️',
      description: 'Effetti manuali persistenti sui tiri. ',
      content: buildEditGroup('Vantaggi & Svantaggi', [rollAdjustmentSection], {
        icon: '⚖️',
        description: 'Imposta vantaggi e svantaggi situazionali dopo aver configurato resistenze e immunità.'
      })
    }
  ];

  const { stepper, stepperActions } = buildCharacterEditorWizard(form, steps);
  return { form, adjustmentEntriesByScope, stepper, stepperActions };
}
