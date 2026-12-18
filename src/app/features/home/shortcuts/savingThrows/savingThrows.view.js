import { abilityShortLabel, savingThrowList } from '../../../../shared/constants/character.js';
import { calculateSkillModifier, formatSigned, normalizeNumber } from '../../../../shared/utils/character.js';

export function buildSavingThrowSection(character, canEditCharacter = false) {
  const data = character.data || {};
  const abilities = data.abilities || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const savingStates = data.saving_throws || {};
  const generalBonus = Number(data.saving_throw_bonus) || 0;
  const rollBonuses = data.saving_throw_roll_bonuses || {};

  return `
    <div class="detail-section">
      <div class="roll-general-modifier" aria-label="Modificatore generale tiri salvezza">
        <span><small>Bonus generale</small><strong>${formatSigned(generalBonus)}</strong></span>
        ${canEditCharacter ? '<button type="button" data-edit-general-modifier="savingThrows" aria-label="Modifica bonus generale tiri salvezza" title="Modifica bonus generale">✎</button>' : ''}
      </div>
      <div class="detail-grid detail-grid--compact">
        ${savingThrowList.map((save) => {
    const proficient = Boolean(savingStates[save.key]);
    const baseTotal = calculateSkillModifier(abilities[save.key], proficiencyBonus, proficient ? 1 : 0);
    const rollBonus = Number(rollBonuses[save.key]) || 0;
    const total = baseTotal === null ? null : baseTotal + generalBonus + rollBonus;
    const statusClass = proficient ? 'modifier-card--proficiency' : '';
    return `
          <article class="modifier-card modifier-card--interactive saving-throw-card ${statusClass}" data-saving-throw-card="${save.key}" role="button" tabindex="0" aria-label="Tira salvezza ${save.label}">
            <span class="saving-throw-card__ability saving-throw-card__ability--${save.key}" aria-hidden="true">${abilityShortLabel[save.key]}</span>
            <span class="saving-throw-card__content">
              <span class="saving-throw-card__name">${save.label}</span>
              <span class="saving-throw-card__status">${proficient ? 'Competente' : 'Base'}</span>
            </span>
            <span class="modifier-value saving-throw-card__modifier">${formatSigned(total)}${rollBonus ? `<small>${formatSigned(rollBonus)} fisso</small>` : ''}</span>
            ${canEditCharacter ? `<button class="roll-card-bonus-edit" type="button" data-edit-roll-bonus="savingThrows" data-roll-key="${save.key}" data-roll-label="${save.label}" aria-label="Modifica bonus fisso del tiro salvezza su ${save.label}" title="Modifica bonus fisso">✎</button>` : ''}
          </article>
        `;
  }).join('')}
      </div>
    </div>
  `;
}
