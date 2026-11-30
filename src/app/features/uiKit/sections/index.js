import { steppersSection } from './steppers.section.js';
import { fieldsSection } from './fields.section.js';
import { choicesSection } from './choices.section.js';
import { buttonsSection } from './buttons.section.js';
import { cardsSection } from './cards.section.js';
import { modalsSection } from './modals.section.js';
import { feedbackSection } from './feedback.section.js';
import { layoutsSection } from './layouts.section.js';
import { tokensSection } from './tokens.section.js';

const SECTION_STYLES = {
  steppers: ['home', 'characterEditor', 'characterBuilder'],
  fields: ['home', 'characterEditor', 'characterBuilder', 'library', 'dndCatalog'],
  choices: ['home', 'characterEditor', 'characterBuilder', 'library', 'dndCatalog', 'gameRooms'],
  buttons: ['home', 'characterBuilder', 'characterSelection', 'library', 'dndCatalog', 'gameRooms'],
  cards: ['home', 'characterBuilder', 'characterSelection', 'library', 'dndCatalog', 'gameRooms', 'startingEquipment'],
  modals: ['home', 'characterEditor'],
  feedback: ['characterSelection', 'characterBuilder', 'library', 'dndCatalog', 'gameRooms'],
  layouts: ['home', 'characterBuilder', 'characterSelection', 'library', 'dndCatalog', 'gameRooms'],
  tokens: []
};

const MULTIPLE_GROUPS = new Set([
  'field-search',
  'choice-toggle', 'choice-cards',
  'button-icons',
  'card-content', 'card-people',
  'modal-system',
  'feedback-loading', 'feedback-empty', 'feedback-badges',
  'layout-heroes', 'layout-tables'
]);

const REFERENCE_GROUPS = new Set([
  'stepper-contexts', 'field-states', 'choice-steps', 'button-menu',
  'modal-quick', 'modal-editors', 'feedback-toast',
  'token-colors', 'token-type', 'token-shape'
]);

const withTestBookContract = (section) => ({
  ...section,
  styles: SECTION_STYLES[section.id] || [],
  groups: section.groups.map((group) => ({
    ...group,
    mode: group.reference || REFERENCE_GROUPS.has(group.id)
      ? 'reference'
      : MULTIPLE_GROUPS.has(group.id) ? 'multiple' : 'single'
  }))
});

export const SECTIONS = [
  steppersSection,
  fieldsSection,
  choicesSection,
  buttonsSection,
  cardsSection,
  modalsSection,
  feedbackSection,
  layoutsSection,
  tokensSection
].map(withTestBookContract);
