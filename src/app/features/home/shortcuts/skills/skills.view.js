import { abilityShortLabel, skillList } from '../../../../shared/constants/character.js';
import {
  calculateSkillModifier,
  formatSigned,
  isInitiativeSpecialSkill,
  normalizeNumber
} from '../../../../shared/utils/character.js';

export function buildSkillList(character, canEditCharacter = false) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const skillStates = data.skills || {};
  const skillMasteryStates = data.skill_mastery || {};
  const generalBonus = Number(data.skill_check_bonus) || 0;
  const rollBonuses = data.skill_roll_bonuses || {};

  return `
    <div class="detail-section">
      <div class="roll-general-modifier" aria-label="Modificatore generale tiri abilità">
        <span><small>Bonus generale</small><strong>${formatSigned(generalBonus)}</strong></span>
        ${canEditCharacter ? '<button type="button" data-edit-general-modifier="skills" aria-label="Modifica bonus generale tiri abilità" title="Modifica bonus generale">✎</button>' : ''}
      </div>
      <div class="detail-grid detail-grid--compact">
        ${skillList.map((skill) => {
    const proficient = Boolean(skillStates[skill.key]);
    const mastery = Boolean(skillMasteryStates[skill.key]);
    const baseTotal = calculateSkillModifier(abilities[skill.ability], proficiencyBonus, proficient ? (mastery ? 2 : 1) : 0);
    const rollBonus = Number(rollBonuses[skill.key]) || 0;
    const total = baseTotal === null ? null : baseTotal + generalBonus + rollBonus;
    const statusClass = mastery ? 'modifier-card--mastery' : proficient ? 'modifier-card--proficiency' : '';
    const rank = mastery ? 'mastery' : proficient ? 'proficiency' : 'untrained';
    return `
          <article class="modifier-card modifier-card--interactive skill-card ${statusClass}" data-skill-card="${skill.key}" data-skill-rank="${rank}" data-skill-ability="${skill.ability}" role="button" tabindex="0" aria-label="Tira abilità ${skill.label}">
            <span class="skill-card__ability skill-card__ability--${skill.ability}" aria-hidden="true">${abilityShortLabel[skill.ability]}</span>
            <span class="skill-card__content">
              <span class="skill-card__name">${skill.label}</span>
              <span class="skill-card__status">${mastery ? 'Maestria' : proficient ? 'Competenza' : 'Prova base'}</span>
            </span>
            <span class="modifier-value skill-card__modifier">${formatSigned(total)}${rollBonus ? `<small>${formatSigned(rollBonus)} fisso</small>` : ''}</span>
            ${canEditCharacter ? `<button class="roll-card-bonus-edit" type="button" data-edit-roll-bonus="skills" data-roll-key="${skill.key}" data-roll-label="${skill.label}" aria-label="Modifica bonus fisso di ${skill.label}" title="Modifica bonus fisso">✎</button>` : ''}
          </article>
        `;
  }).join('')}
      </div>
    </div>
  `;
}

function getSpecialSkillRollsWithDefault(data) {
  const specialSkills = Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [];
  const hasInitiative = specialSkills.some(isInitiativeSpecialSkill);
  const initiativeRoll = {
    id: 'default_initiative',
    name: 'Iniziativa',
    ability: 'dex',
    proficient: false,
    mastery: false,
    bonus: 0
  };
  return hasInitiative ? specialSkills : [initiativeRoll, ...specialSkills];
}

export function buildSpecialSkillList(character) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const specialSkills = getSpecialSkillRollsWithDefault(data);
  const generalBonus = Number(data.skill_check_bonus) || 0;

  return `
    <div class="detail-section">
      <div class="detail-grid detail-grid--compact">
        ${specialSkills.map((skill, index) => {
    const abilityKey = abilityShortLabel[skill.ability] ? skill.ability : 'str';
    const proficient = Boolean(skill.proficient);
    const mastery = Boolean(skill.mastery) && proficient;
    const baseTotal = calculateSkillModifier(
      abilities[abilityKey],
      proficiencyBonus,
      proficient ? (mastery ? 2 : 1) : 0
    );
    const extraBonus = Number(skill.bonus) || 0;
    const total = (baseTotal ?? 0) + extraBonus + generalBonus;
    const statusClass = mastery ? 'modifier-card--mastery' : proficient ? 'modifier-card--proficiency' : '';
    const rank = mastery ? 'mastery' : proficient ? 'proficiency' : 'untrained';
    const skillLabel = skill.name?.trim() || `Tiro speciale ${index + 1}`;
    return `
          <button class="modifier-card modifier-card--interactive skill-card special-skill-card ${statusClass}" type="button" data-special-skill-card="${skill.id ?? index}" data-skill-rank="${rank}" data-skill-ability="${abilityKey}" aria-label="Tira abilità speciale ${skillLabel}">
            <span class="skill-card__ability skill-card__ability--${abilityKey}" aria-hidden="true">${abilityShortLabel[abilityKey]}</span>
            <span class="skill-card__content">
              <span class="skill-card__name">${skillLabel}</span>
              <span class="skill-card__status">${mastery ? 'Maestria' : proficient ? 'Competenza' : extraBonus ? `Bonus ${formatSigned(extraBonus)}` : 'Tiro speciale'}</span>
            </span>
            <span class="modifier-value skill-card__modifier">${formatSigned(total)}</span>
          </button>
        `;
  }).join('')}
      </div>
    </div>
  `;
}
