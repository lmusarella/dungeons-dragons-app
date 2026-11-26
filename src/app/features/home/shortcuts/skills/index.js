export const skillsShortcut = {
  key: 'skills',
  icon: '◇',
  title: 'Tiri Abilità',
  hint: 'Prove e modificatori',
  panelSelector: '.home-feature-panel--skills'
};

export { buildSkillList, buildSpecialSkillList } from './view.js';
export { bindSkillsShortcut } from './controller.js';
export { buildAbilityRollOptions, buildSkillRollOptions, buildSpecialSkillRollOptions } from './model.js';
