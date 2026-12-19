import { damageTypeList, equipmentProficiencyList, savingThrowList, skillList } from '../../shared/constants/character.js';
import { weaponMasteries2024 } from '../home/shortcuts/inventory/weaponProperties.js';

export function readCharacterEditorPayload(formData, { name, characterData, characterRulesVersion, adjustmentEntriesByScope }) {
  const toNumberOrNull = (value) => (value === '' ? null : Number(value));
  const nextSkills = { ...characterData.skills };
  const nextMastery = { ...characterData.skill_mastery };
  skillList.forEach((skill) => {
    const masteryChecked = formData.has(`mastery_${skill.key}`);
    const proficiencyChecked = formData.has(`skill_${skill.key}`) || masteryChecked;
    nextSkills[skill.key] = proficiencyChecked;
    nextMastery[skill.key] = masteryChecked && proficiencyChecked;
  });
  const nextSaving = { ...characterData.saving_throws };
  savingThrowList.forEach((save) => {
    nextSaving[save.key] = formData.has(`save_${save.key}`);
  });
  const nextProficiencies = { ...characterData.proficiencies };
  equipmentProficiencyList.forEach((prof) => {
    nextProficiencies[prof.key] = formData.has(`prof_${prof.key}`);
  });
  const nextRollAdjustments = { attack_rolls: {}, saving_throws: {}, skills: {} };
  if (characterData.roll_adjustments?.saving_throw_situations) {
    nextRollAdjustments.saving_throw_situations = characterData.roll_adjustments.saving_throw_situations;
  }
  Object.entries(adjustmentEntriesByScope).forEach(([scope, entries]) => {
    entries.forEach((entry) => {
      const mode = String(formData.get(`roll_${scope}_${entry.key}_mode`) || '');
      const source = String(formData.get(`roll_${scope}_${entry.key}_source`) || '').trim();
      if (mode === 'advantage' || mode === 'disadvantage') {
        nextRollAdjustments[scope][entry.key] = { mode, source: source || 'situational' };
      }
    });
  });
  const nextDamageDefenses = {
    resistances: damageTypeList.filter((type) => formData.has(`damage_resistance_${type.key}`)).map((type) => type.key),
    immunities: damageTypeList.filter((type) => formData.has(`damage_immunity_${type.key}`)).map((type) => type.key)
  };
  const nextAcModifiers = { ...characterData.ac_ability_modifiers };
  ['str', 'con', 'int', 'wis', 'cha'].forEach((ability) => {
    nextAcModifiers[ability] = formData.has(`ac_mod_${ability}`);
  });
  // Tiri speciali e colpi senz'arma sono gestiti dalle rispettive shortcut.
  // Il salvataggio del wizard non deve modificarli o cancellarli.
  const nextSpecialSkillRolls = Array.isArray(characterData.special_skill_rolls)
    ? characterData.special_skill_rolls
    : [];
  const isSpellcaster = formData.get('is_spellcaster') === 'on';
  const canPrepare = formData.get('spell_can_prepare') === 'on';
  const selectedRulesVersion = ['2014', '2024'].includes(String(formData.get('spell_rules_version')))
    ? String(formData.get('spell_rules_version'))
    : characterRulesVersion;
  const spellSlotLevels = Array.from({ length: 9 }, (_, index) => index + 1);
  const nextSpellcasting = isSpellcaster
    ? {
      ability: formData.get('spellcasting_ability') || null,
      recharge: formData.get('spell_slot_recharge') || 'long_rest',
      can_prepare: canPrepare,
      known_limit: canPrepare ? null : (() => {
        const value = toNumberOrNull(formData.get('spell_known_limit'));
        return value === null ? null : Math.max(0, value);
      })(),
      prepared_limit: canPrepare ? (() => {
        const value = toNumberOrNull(formData.get('spell_prepared_limit'));
        return value === null ? null : Math.max(0, value);
      })() : null,
      caster_classes: formData.getAll('spell_caster_classes'),
      rules_version: selectedRulesVersion,
      slots: spellSlotLevels.reduce((acc, level) => {
        const maxSlots = Math.max(0, toNumberOrNull(formData.get(`spell_slot_max_${level}`)) ?? 0);
        const usedSlots = Math.min(maxSlots, Math.max(0, toNumberOrNull(formData.get(`spell_slot_used_${level}`)) ?? 0));
        acc[level] = Math.max(maxSlots - usedSlots, 0);
        return acc;
      }, {}),
      slots_max: spellSlotLevels.reduce((acc, level) => {
        acc[level] = Math.max(0, toNumberOrNull(formData.get(`spell_slot_max_${level}`)) ?? 0);
        return acc;
      }, {})
    }
    : characterData.spellcasting ?? null;
  const nextAbilities = {
    str: toNumberOrNull(formData.get('ability_str')),
    dex: toNumberOrNull(formData.get('ability_dex')),
    con: toNumberOrNull(formData.get('ability_con')),
    int: toNumberOrNull(formData.get('ability_int')),
    wis: toNumberOrNull(formData.get('ability_wis')),
    cha: toNumberOrNull(formData.get('ability_cha'))
  };
  const nextProficiencyBonus = toNumberOrNull(formData.get('proficiency_bonus'));
  const nextUnarmedAttacks = Array.isArray(characterData.unarmed_attacks)
    ? characterData.unarmed_attacks
    : [];
  const nextData = {
    ...characterData,
    avatar_url: characterData.avatar_url ?? null,
    description: formData.get('description')?.trim() || null,
    hp: {
      current: toNumberOrNull(formData.get('hp_current')),
      temp: toNumberOrNull(formData.get('hp_temp')),
      max: toNumberOrNull(formData.get('hp_max'))
    },
    hit_dice: {
      die: formData.get('hit_dice_die')?.trim() || null,
      max: toNumberOrNull(formData.get('hit_dice_max')),
      used: toNumberOrNull(formData.get('hit_dice_used'))
    },
    ac: toNumberOrNull(formData.get('ac')),
    level: toNumberOrNull(formData.get('level')),
    race: formData.get('race')?.trim() || null,
    alignment: formData.get('alignment')?.trim() || null,
    background: formData.get('background')?.trim() || null,
    class_name: formData.get('class_name')?.trim() || null,
    archetype: formData.get('archetype')?.trim() || null,
    shared_class_id: characterData.shared_class_id ?? null,
    shared_subclass_id: characterData.shared_subclass_id ?? null,
    shared_species_id: characterData.shared_species_id ?? null,
    shared_species_variant_id: characterData.shared_species_variant_id ?? null,
    shared_background_id: characterData.shared_background_id ?? null,
    catalog_choice_option_ids: characterData.catalog_choice_option_ids ?? [],
    species_asi: characterData.species_asi ?? null,
    speed: toNumberOrNull(formData.get('speed')),
    darkvision_enabled: formData.has('darkvision_enabled'),
    darkvision_range_m: formData.has('darkvision_enabled') ? (toNumberOrNull(formData.get('darkvision_range_m')) ?? 18) : null,
    proficiency_bonus: nextProficiencyBonus,
    skill_check_bonus: toNumberOrNull(formData.get('skill_check_bonus')) ?? 0,
    saving_throw_bonus: toNumberOrNull(formData.get('saving_throw_bonus')) ?? 0,
    initiative: toNumberOrNull(formData.get('initiative')),
    attack_bonus_melee: toNumberOrNull(formData.get('attack_bonus_melee')) ?? (Number(characterData.attack_bonus_melee ?? characterData.attack_bonus) || 0),
    attack_bonus_ranged: toNumberOrNull(formData.get('attack_bonus_ranged')) ?? (Number(characterData.attack_bonus_ranged ?? characterData.attack_bonus) || 0),
    extra_attacks: toNumberOrNull(formData.get('extra_attacks')) ?? 0,
    damage_bonus_melee: toNumberOrNull(formData.get('damage_bonus_melee')) ?? 0,
    damage_bonus_ranged: toNumberOrNull(formData.get('damage_bonus_ranged')) ?? 0,
    sneak_attack_dice: formData.get('sneak_attack_dice')?.toString().trim() || null,
    ac_bonus: toNumberOrNull(formData.get('ac_bonus')) ?? 0,
    is_spellcaster: isSpellcaster,
    rules_version: selectedRulesVersion,
    wild_shape_enabled: formData.get('wild_shape_enabled') === 'on',
    wild_shape: formData.get('wild_shape_enabled') === 'on' ? (characterData.wild_shape || null) : null,
    spellcasting: nextSpellcasting,
    ac_ability_modifiers: nextAcModifiers,
    proficiency_notes: formData.get('proficiency_notes')?.trim() || null,
    language_proficiencies: formData.get('language_proficiencies')?.trim() || null,
    talents: formData.get('talents')?.trim() || null,
    fighting_styles: formData.get('fighting_styles')?.trim() || null,
    abilities: nextAbilities,
    skills: nextSkills,
    skill_mastery: nextMastery,
    special_skill_rolls: nextSpecialSkillRolls,
    unarmed_attacks: nextUnarmedAttacks,
    saving_throws: nextSaving,
    weapon_mastery_enabled: formData.has('weapon_mastery_enabled'),
    weapon_masteries: formData.has('weapon_mastery_enabled')
      ? weaponMasteries2024
        .filter((mastery) => formData.has(`weapon_mastery_${mastery.key}`))
        .map((mastery) => mastery.key)
      : [],
    proficiencies: nextProficiencies,
    damage_defenses: nextDamageDefenses,
    roll_adjustments: nextRollAdjustments
  };
  return {
    name,
    system: selectedRulesVersion,
    data: nextData
  };
}
