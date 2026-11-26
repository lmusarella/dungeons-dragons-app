import { action, actionWithValue, appendDamageTypeLabel, detailSurface, savingThrowInfo, textElement } from '../shared/playCardUtils.js';

export function buildSpellPlayCard({ card, name, badges, footer, header, content }) {
card.dataset.resourceAction = badges.find(label => ['Azione','Azione Bonus','Reazione','Azione Gratuita'].includes(label)) || '';
  const spellLevel = card.querySelector('.spell-card__sigil')?.textContent.trim();
  header.querySelector('.play-card__eyebrow').textContent = (spellLevel && spellLevel !== '✦' ? spellLevel + ' livello' : 'Trucchetto') + (badges.includes('C') ? ' · Concentrazione' : '') + (badges.includes('R') ? ' · Rituale' : '');
  const preparationState = card.dataset.spellPreparationState || 'always';
  const preparationLabel = card.dataset.spellPreparationLabel || 'Sempre conosciuto';
  header.append(textElement('span', `play-card__spell-state play-card__spell-state--${preparationState}`, preparationLabel));
  const facts = card.querySelector('.catalog-spell-facts');
  if (facts) {
    facts.className = 'play-card__facts';

    content.append(facts);
  }
  const detail = card.querySelector('[data-spell-quick-open]');
  const use = card.querySelector('[data-use-spell]');
  const damage = card.querySelector('[data-roll-damage]');
  const hit = card.querySelector('[data-roll-attack]');
  const savingThrow = savingThrowInfo(card.dataset.spellSavingThrow);
  const spellDamageType = card.dataset.spellDamageType;
  if (hit) footer.append(actionWithValue(hit, 'Tiro per colpire', hit.dataset.attackModifier, true));
  if (damage) {
    const damageAction = action(damage, damage.dataset.damageNotation || 'Danni');
    damageAction.classList.add('play-card__button--damage');
    appendDamageTypeLabel(damageAction, spellDamageType);
    footer.append(damageAction);
  }
  if (savingThrow) footer.append(savingThrow);
  if (use) {
    const launch = action(use, 'Lancia');
    launch.classList.add('play-card__button--launch');
    footer.append(launch);
  }
  card.className = 'play-card play-card--spell';
  card._detailSurface = detailSurface(header, content, {
    spellId: detail?.dataset.spellQuickOpen,
    label: `Apri la scheda di ${name}`
  });
}

