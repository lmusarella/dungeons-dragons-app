export { ABILITY_FILTER_OPTIONS } from './constants.js';

export function createProficiencyCard(proficiencyBonus) {
  const card = document.createElement('div');
  card.className = 'skill-filter-proficiency';
  card.innerHTML = `<small>Bonus competenza</small><strong>${proficiencyBonus}</strong>`;
  return card;
}
