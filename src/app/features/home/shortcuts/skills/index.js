export const skillsShortcut = {
  key: 'skills',
  icon: '◇',
  title: 'Tiri Abilità',
  hint: 'Prove e modificatori',
  panelSelector: '.home-feature-panel--skills'
};

export { buildSkillList, buildSpecialSkillList } from './skills.view.js';
export { bindSkillsShortcut } from './skills.controller.js';
export { buildAbilityRollOptions, buildSkillRollOptions, buildSpecialSkillRollOptions } from './skills.model.js';
