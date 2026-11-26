import { actionWithValue, detailSurface, textElement, weaponFact } from '../shared/playCardUtils.js';

export function buildAttackPlayCard({ card, name, footer, header, content }) {
const rollAttack = card.dataset.rollAttack;
  const attackRange = card.dataset.attackRange;
  const origin = card.dataset.attackOrigin || 'Attacco';
  const magicLabel = card.dataset.attackMagic === 'true' ? 'Magico' : 'Non magico';
  const damageType = card.dataset.attackDamageType;
  const rangeLabel = card.dataset.attackRangeLabel;
  const ammoLabel = card.dataset.attackAmmoLabel;
  const ammoValue = card.dataset.attackAmmoValue;
  const gripLabel = card.dataset.attackGripLabel;
  const bonus = card.querySelector('.attack-card__sigil strong')?.textContent || '—';
  const damageText = card.querySelector('.attack-card__damage')?.textContent.replace(/^\s*Danni\s*/i, '').trim() || '—';
  const damage = card.querySelector('[data-roll-damage]');
  const isHybrid = attackRange === 'hybrid';
  const appendHitAction = (range, value, label = 'Tiro per colpire') => {
    const hit = textElement('button', 'play-card__button', '');
    hit.type = 'button';
    hit.dataset.rollAttack = rollAttack;
    if (range) hit.dataset.attackRange = range;
    hit.setAttribute('aria-label', `${label} con ${name}`);
    footer.append(actionWithValue(hit, label, value, true));
  };
  if (rollAttack && isHybrid) {
    appendHitAction('melee', card.dataset.attackMeleeBonus || bonus);
  } else if (rollAttack) {
    appendHitAction(attackRange, bonus);
  }
  if (damage) {
    const damageActions = document.createElement('span');
    damageActions.className = 'play-card__damage-actions';
    const appendDamageAction = (source, range, value, label = '') => {
      if (range) source.dataset.attackRange = range;
      source.className = 'play-card__button play-card__button--damage';
      source.replaceChildren(document.createTextNode(value || 'Danni'));
      if (label) source.setAttribute('aria-label', `${label}: ${value}`);
      damageActions.append(source);
    };
    if (isHybrid) {
      const meleeDamage = card.dataset.attackMeleeDamage || damageText;
      appendDamageAction(damage, 'melee', meleeDamage, `Danni in mischia con ${name}`);
    } else {
      appendDamageAction(damage, attackRange, damageText, `Danni con ${name}`);
    }
    footer.append(damageActions);
  }
  card.className = 'play-card play-card--attack';
  const eyebrow = header.querySelector('.play-card__eyebrow');
  eyebrow.textContent = `${isHybrid ? 'Ibrida' : attackRange === 'ranged' ? 'Distanza' : 'Mischia'} · ${origin}`;
  const metadata = document.createElement('div');
  metadata.className = 'play-card__metadata play-card__metadata--heading';
  eyebrow.replaceWith(metadata);
  metadata.append(eyebrow);
  if (damageType) metadata.append(textElement('span', 'play-card__damage-type', damageType));
  header.append(textElement('span', 'play-card__trait play-card__trait--corner ' + (magicLabel === 'Magico' ? 'is-magic' : ''), magicLabel));
  const weaponFacts = [
    weaponFact('Gittata', rangeLabel),
    weaponFact(ammoLabel, ammoValue),
    weaponFact('Impugnatura', gripLabel)
  ].filter(Boolean);
  if (weaponFacts.length) {
    const facts = document.createElement('div');
    facts.className = 'play-card__weapon-facts';
    facts.append(...weaponFacts);
    content.append(facts);
  }
  card._detailSurface = detailSurface(header, content, {
    itemId: card.dataset.attackItemId,
    customAttackIndex: card.dataset.customAttackIndex,
    label: `Apri la scheda di ${name}`
  });
  delete card.dataset.rollAttack;
}

