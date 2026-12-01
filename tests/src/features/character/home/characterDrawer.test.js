import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readCharacterEditorPayload } from '../../../../../src/app/features/characterEditor/characterEditor.model.js';
import { readHomeThemeStyles } from '../../../../helpers/styles.js';

const editorSource = [
  'characterEditor.controller.js',
  'characterEditor.view.js',
  'characterEditor.wizard.view.js',
  'characterEditor.combat.view.js',
  'characterEditor.model.js'
].map(file => readFileSync(`src/app/features/characterEditor/${file}`, 'utf8')).join('\n');

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/features/characterEditor/characterEditor.controller.js', () => {
  it('defines module-level API surface', () => {
    const source = editorSource;
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('leaves shortcut-managed attacks and special rolls out of the character wizard', () => {
    const source = editorSource;
    expect(source).not.toContain('+ Aggiungi colpo senz’arma');
    expect(source).not.toContain('+ Aggiungi tiro speciale');
    expect(source).not.toContain('unarmed_attack_count');
    expect(source).not.toContain('special_skill_name_');
    expect(source).toContain('unarmed_attacks: nextUnarmedAttacks');
    expect(source).toContain('const nextUnarmedAttacks = Array.isArray(characterData.unarmed_attacks)');
    expect(source).toContain('const nextSpecialSkillRolls = Array.isArray(characterData.special_skill_rolls)');
  });

  it('reveals the verified 2024 mastery choices only when the feature is enabled', () => {
    const source = editorSource;
    const masteries = readFileSync('src/app/features/home/shortcuts/inventory/weaponProperties.js', 'utf8') + '\n' + readFileSync('src/app/features/home/shortcuts/inventory/weapon.constants.js', 'utf8');
    expect(source).toContain('weaponMasterySection.hidden = !enabled');
    expect(source).toContain("weaponMasterySection.setAttribute('aria-hidden', String(!enabled))");
    expect(source).toContain("name=\"weapon_mastery_enabled\"");
    ['cleave', 'graze', 'nick', 'push', 'sap', 'slow', 'topple', 'vex'].forEach((key) => {
      expect(masteries).toContain(`key: '${key}'`);
    });
    expect((masteries.match(/key:\s*'/g) || [])).toHaveLength(8);
  });

  it('presents the character editor as a horizontal guided workflow', () => {
    const source = editorSource;
    const styles = readHomeThemeStyles();
    expect(source).toContain("stepperNav.className = 'character-edit-stepper-nav ui-wizard-nav'");
    expect(source).toContain("stepperActions.className = 'character-edit-stepper-actions character-edit-stepper-actions--footer ui-wizard-actions'");
    expect(styles).toMatch(/\.character-edit-stepper\s*\{[^}]*grid-template-rows:\s*auto minmax\(0,1fr\)/s);
    expect(styles).toMatch(/\.character-edit-stepper-nav\s*\{[^}]*grid-auto-flow:\s*column/s);
    expect(styles).toContain('overflow-x: auto');
    expect(styles).toMatch(/\.field input:not\(\.number-stepper input\),[\s\S]*?\.field textarea\s*\{[^}]*min-height:\s*40px/s);
    expect(styles).toContain('.modal-actions.modal-actions--with-center');
    expect(styles).toContain('grid-template-columns: minmax(0,1fr) auto minmax(0,1fr)');
  });

  it('groups related character data and restores the roll-adjustment step after defenses', () => {
    const source = editorSource;
    const styles = readHomeThemeStyles();
    expect(source).toContain("title: 'Identità & Background'");
    expect(source).toContain("title: 'Caratteristiche & Vita'");
    expect(source).toContain("title: 'Abilità & Competenze'");
    expect(source).toContain("title: 'Combattimento e magia'");
    expect(source).toContain("title: 'Resistenze & Immunità'");
    expect(source).toContain("title: 'Vantaggi & Svantaggi'");
    expect(source.indexOf("title: 'Vantaggi & Svantaggi'")).toBeGreaterThan(source.indexOf("title: 'Resistenze & Immunità'"));
    expect(source).not.toContain("title: 'Background'");
    expect(source).not.toContain("title: 'Vita e CA'");
    expect(source).toContain("layoutClass: 'character-edit-group--core-stats'");
    expect(source).toContain("layoutClass: 'character-edit-group--skills-proficiencies'");
    expect(source).toContain("layoutClass: 'character-edit-group--combat-magic'");
    expect(source).toContain('const nextRollAdjustments = { attack_rolls: {}, saving_throws: {}, skills: {} }');
    expect(source).toContain("mode === 'advantage' || mode === 'disadvantage'");
    expect(styles).toContain('.character-vitals-grid');
    expect(styles).toContain('grid-template-columns: repeat(6,minmax(0,1fr))');
    expect(source).toContain('class="defense-type-grid"');
    expect(source).toContain('class="ui-choice-chip defense-choice defense-choice--resistance"');
    expect(source).toContain('class="ui-choice-chip defense-choice defense-choice--immunity"');
    expect(source).toContain("name: 'fighting_styles'");
    expect(source).toContain("fighting_styles: formData.get('fighting_styles')");
    expect(source).toContain('spellcastingSection.hidden = !enabled');
    expect(styles).toContain('.character-edit-group--combat-magic__content:has(.character-edit-section--spellcasting[hidden])');
    expect(styles).toContain('.character-edit-section--background');
    expect(styles).toContain('grid-template-columns: minmax(220px,.35fr) minmax(0,1.65fr)');
  });

  it('persists the general skill and saving throw modifiers from the character editor', () => {
    const source = editorSource;
    expect(source).toContain("name: 'skill_check_bonus'");
    expect(source).toContain("name: 'saving_throw_bonus'");
    expect(source).toContain("skill_check_bonus: toNumberOrNull(formData.get('skill_check_bonus')) ?? 0");
    expect(source).toContain("saving_throw_bonus: toNumberOrNull(formData.get('saving_throw_bonus')) ?? 0");
    expect(source).toContain("name: 'damage_bonus_melee'");
    expect(source).toContain("name: 'damage_bonus_ranged'");
  });

  it('uses the same payload model for creation and editing without dropping linked data', () => {
    const formData = new FormData();
    formData.set('spell_rules_version', '2024');
    formData.set('is_spellcaster', 'on');
    formData.set('spell_slot_max_1', '3');
    formData.set('spell_slot_used_1', '1');
    const characterData = {
      avatar_url: 'avatar.webp',
      shared_class_id: 'class-1',
      catalog_choice_option_ids: ['choice-1'],
      special_skill_rolls: [{ name: 'Psionica' }],
      unarmed_attacks: [{ name: 'Pugno' }]
    };

    const payload = readCharacterEditorPayload(formData, {
      name: 'Seraphiel',
      characterData,
      characterRulesVersion: '2014',
      adjustmentEntriesByScope: { attack_rolls: [], saving_throws: [], skills: [] }
    });

    expect(payload.system).toBe('2024');
    expect(payload.data.avatar_url).toBe('avatar.webp');
    expect(payload.data.shared_class_id).toBe('class-1');
    expect(payload.data.catalog_choice_option_ids).toEqual(['choice-1']);
    expect(payload.data.special_skill_rolls).toEqual(characterData.special_skill_rolls);
    expect(payload.data.unarmed_attacks).toEqual(characterData.unarmed_attacks);
    expect(payload.data.spellcasting.slots[1]).toBe(2);
    expect(payload.data.spellcasting.slots_max[1]).toBe(3);
  });
});
