import { action, appendDamageTypeLabel, savingThrowInfo, textElement } from '../shared/playCardUtils.js';

export function buildResourcePlayCard({ card, name, badges, footer, header, content }) {
const count = card.querySelector('.resource-charge-count')?.textContent.trim()
    || card.querySelector('.resource-pool__value')?.textContent.trim();
  const pool = card.querySelector('.resource-pool');
  const dots = card.querySelector('.resource-charges');
  const options = card.querySelector('.resource-child-count')?.textContent.trim();
  const use = card.querySelector('[data-use-resource]');
  const dice = card.querySelector('[data-roll-resource]');
  const isAlwaysActive = !use;
  const description = card.querySelector('.resource-card__description')?.textContent.trim();
  const recovery = card.querySelector('[data-resource-recovery]');
  const savingThrow = savingThrowInfo(card.dataset.resourceSavingThrow);
  const damageType = card.dataset.resourceDamageType;
  const castTime = badges.find(label => ['Azione', 'Azione Bonus', 'Reazione', 'Azione Gratuita', 'Durata'].includes(label));
  const exhausted = Boolean(use?.disabled && count);
  const status = document.createElement('div');
  status.className = 'play-card__availability';
  let poolLine = null;
  if (count && !pool) {
    status.append(textElement('strong', 'play-card__count', count));
    status.setAttribute('aria-label', count + (pool ? ' punti disponibili' : ' utilizzi disponibili'));
    status.prepend(textElement('span', 'play-card__caption', pool ? 'Pool' : 'Utilizzi'));
    content.append(status);
  }
  if (dots) {
    const indicators = document.createElement('span');
    indicators.className = 'play-card__charges';
    [...dots.children].forEach(dot => {
      const indicator = document.createElement('i');
      indicator.className = dot.classList.contains('charge-indicator--used') ? '' : 'is-available';
      indicators.append(indicator);
    });
    content.append(indicators);
  }
  if (pool) {
    const progress = pool.querySelector('.resource-pool__track')?.cloneNode(true);
    const percent = pool.querySelector('.resource-pool__label small')?.textContent.trim();
    if (progress) {
      const poolProgress = document.createElement('div');
      poolProgress.className = 'play-card__pool-progress';
      poolProgress.append(progress);
      if (percent) poolProgress.append(textElement('strong', 'play-card__pool-percent', percent));
      poolLine = document.createElement('div');
      poolLine.className = 'play-card__pool-line';
      poolLine.append(poolProgress);
      content.append(poolLine);
    }
  }

  if (options) content.append(textElement('span', 'play-card__options', options));
  if (castTime) {
    header.append(textElement('span', 'play-card__timing', castTime));
  }
  if (recovery && !isAlwaysActive) {
    const recoveryLabel = textElement('span', `play-card__recovery play-card__recovery--${recovery.dataset.resourceRecovery || 'other'}`, recovery.textContent.trim());
    recoveryLabel.prepend(textElement('span', 'play-card__recovery-icon', '↻'));
    if (poolLine) poolLine.append(recoveryLabel);
    else content.append(recoveryLabel);
  }
  card.dataset.resourceAction = castTime || '';
  card.dataset.resourceKind = isAlwaysActive ? 'always' : 'consumable';
  if (!isAlwaysActive) {
    const title = header.querySelector('.play-card__title');
    const titleButton = textElement('button', 'play-card__title play-card__title--link', name);
    titleButton.type = 'button';
    titleButton.setAttribute('aria-label', 'Dettagli di ' + name);
    titleButton.addEventListener('click', event => { event.stopPropagation(); card.click(); });
    title.replaceWith(titleButton);
  }
  if (dice && !options) {
    const diceAction = action(dice, dice.dataset.diceNotation || dice.textContent.trim());
    diceAction.classList.add('play-card__button--damage');
    appendDamageTypeLabel(diceAction, damageType);
    footer.append(diceAction);
  }
  if (savingThrow) footer.append(savingThrow);
  if (use) {
    const useAction = action(use, exhausted ? 'Esaurita' : options ? 'Scegli opzione' : use.textContent.trim(), true);
    useAction.classList.add('play-card__button--use');
    footer.append(useAction);
  }
  card.className = 'play-card play-card--resource' + (exhausted ? ' is-exhausted' : '');
  header.querySelector('.play-card__eyebrow')?.remove();
  if (isAlwaysActive) {
    card.classList.add('play-card--always');
    header.querySelector('.play-card__eyebrow')?.remove();
    content.replaceChildren(textElement('p', 'play-card__description', description || 'Nessuna descrizione disponibile.'));
  }
}

