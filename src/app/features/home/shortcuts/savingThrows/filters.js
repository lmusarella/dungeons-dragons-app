import { ABILITY_FILTER_OPTIONS, createProficiencyCard } from '../shared/abilityFilterUi.js';

export function installSavingThrowFilters(root, proficiencyBonus = '', abilityModifiers = {}) {
  const cards = [...(root?.querySelectorAll('[data-saving-throw-card]') || [])];
  if (!root || !cards.length || root.querySelector('[data-saving-throw-filters]')) return;
  let activeAbility = '';
  const filters = document.createElement('div');
  filters.className = 'skill-filter-toolbar saving-filter-toolbar';
  filters.dataset.savingThrowFilters = '';
  filters.setAttribute('aria-label', 'Filtra i tiri salvezza');
  if (proficiencyBonus) filters.append(createProficiencyCard(proficiencyBonus));
  const group = document.createElement('div');
  group.className = 'skill-filter-group skill-filter-group--ability';
  const heading = document.createElement('span');
  heading.className = 'skill-filter-group__label';
  heading.textContent = 'Caratteristica';
  const controls = document.createElement('div');
  controls.className = 'skill-filter-group__controls';
  ABILITY_FILTER_OPTIONS.forEach(([value, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `skill-filter skill-filter--ability skill-filter--${value}`;
    button.dataset.savingAbilityFilter = value;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<span>${label}</span><small>${abilityModifiers[value] ?? '—'}</small>`;
    button.addEventListener('click', () => {
      activeAbility = activeAbility === value ? '' : value;
      cards.forEach((card) => card.classList.toggle('is-filtered-out', Boolean(activeAbility && card.dataset.savingThrowCard !== activeAbility)));
      controls.querySelectorAll('[data-saving-ability-filter]').forEach((control) => {
        const active = control.dataset.savingAbilityFilter === activeAbility;
        control.classList.toggle('is-active', active);
        control.setAttribute('aria-pressed', String(active));
      });
    });
    controls.append(button);
  });
  group.append(heading, controls);
  filters.append(group);
  const generalModifier = root.querySelector('.roll-general-modifier');
  if (generalModifier) {
    generalModifier.classList.add('skill-filter-general');
    filters.append(generalModifier);
  }
  root.prepend(filters);
}

