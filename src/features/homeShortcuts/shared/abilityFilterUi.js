export const ABILITY_FILTER_OPTIONS = [
  ['str', 'FOR'], ['dex', 'DES'], ['con', 'COS'], ['int', 'INT'], ['wis', 'SAG'], ['cha', 'CAR']
];

export function createProficiencyCard(proficiencyBonus) {
  const card = document.createElement('div');
  card.className = 'skill-filter-proficiency';
  card.innerHTML = `<small>Bonus competenza</small><strong>${proficiencyBonus}</strong>`;
  return card;
}

