import { buildAttackPlayCard } from '../shortcuts/attacks/playCards.js';
import { buildResourcePlayCard } from '../shortcuts/resources/playCards.js';
import { buildSpellPlayCard } from '../shortcuts/spells/playCards.js';
import { textElement } from '../shortcuts/shared/playCardUtils.js';

export function buildPlayCards(dialog) {
  dialog.querySelectorAll('.catalog-pages .catalog-game-card').forEach((card) => {
    const isResource = card.hasAttribute('data-resource-card');
    const isSpell = card.classList.contains('spell-prepared-list__card');
    const name = card.querySelector('.attack-card__name, .spell-prepared-list__name')?.textContent.trim() || 'Attacco';
    const itemImage = card.querySelector('[data-attack-item-image]');
    const badges = [...card.querySelectorAll('.resource-chip--floating')].map(entry => entry.textContent.trim());
    const footer = document.createElement('div');
    footer.className = 'play-card__footer';
    const header = document.createElement('div');
    header.className = 'play-card__header';
    const eyebrow = badges.join(' · ') || (isResource ? 'Capacità' : isSpell ? 'Incantesimo' : card.dataset.attackRange === 'ranged' ? 'Distanza' : 'Mischia');
    header.append(textElement('span', 'play-card__eyebrow', eyebrow), textElement('h3', 'play-card__title', name));
    const content = document.createElement('div');
    content.className = 'play-card__content';
    const context = { card, name, badges, footer, header, content };
    if (isResource) buildResourcePlayCard(context);
    else if (isSpell) buildSpellPlayCard(context);
    else buildAttackPlayCard(context);
if (itemImage) { header.classList.add('play-card__header--image'); header.prepend(itemImage); }
  card.replaceChildren(card._detailSurface || header, ...(card._detailSurface ? [] : [content]));
  delete card._detailSurface;
  if (footer.children.length) {
    footer.addEventListener('click', (event) => event.stopPropagation());
    card.append(footer);
  }
  });
}

