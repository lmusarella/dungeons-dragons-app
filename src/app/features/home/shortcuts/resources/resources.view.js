import { escapeHtml } from '../../../../shared/utils/html.js';
import { damageTypeList } from '../../../../shared/constants/character.js';
import { getResourceCastTimeClass, getResourceCastTimeRank, normalizeCastTimeLabel } from '../shared/actionTime.js';
import { action, appendDamageTypeLabel, savingThrowInfo, textElement } from '../shared/playCardUtils.js';

const rangeLabel = (entry) => (
  entry.minRoll === entry.maxRoll ? String(entry.minRoll) : `${entry.minRoll}–${entry.maxRoll}`
);

export function buildFeatureRollTables(features = []) {
  const interactive = features.filter((feature) => feature.tables.length || feature.diceFormulas.length);
  if (!interactive.length) return '';

  return `<section class="feature-mechanics" aria-label="Meccaniche speciali">
    <header><span class="eyebrow">Capacità speciali</span><strong>Effetti e tabelle</strong></header>
    ${interactive.map((feature) => `<article class="feature-mechanics__card" data-feature-mechanic="${escapeHtml(feature.id)}">
      <div class="feature-mechanics__heading"><div><small>Livello ${feature.unlockLevel}${feature.activationType ? ` · ${escapeHtml(feature.activationType)}` : ''}</small><h4>${escapeHtml(feature.name)}</h4></div></div>
      ${feature.description ? `<p>${escapeHtml(feature.description)}</p>` : ''}
      ${feature.tables.map((table) => `<div class="feature-roll-table" data-feature-table="${escapeHtml(table.id)}">
        <div class="feature-roll-table__actions">
          <button class="cb__primary feature-roll-table__roll" type="button" data-roll-feature-table="${escapeHtml(table.id)}">🎲 Tira ${escapeHtml(table.diceFormula)}</button>
          ${feature.capabilities.reactionRoll ? `<button class="cb__ghost" type="button" data-roll-feature-reaction="${escapeHtml(table.id)}">Reazione</button>` : ''}
          <button class="cb__ghost" type="button" data-toggle-feature-table="${escapeHtml(table.id)}">Consulta tabella</button>
        </div>
        <div class="feature-roll-table__result" data-feature-result="${escapeHtml(table.id)}" aria-live="polite" hidden></div>
        <div class="feature-roll-table__complete" data-feature-table-content="${escapeHtml(table.id)}" hidden>
          ${table.entries.map((entry) => `<div data-feature-table-entry="${rangeLabel(entry)}"><strong>${rangeLabel(entry)}</strong><span>${escapeHtml(entry.description)}</span></div>`).join('')}
        </div>
      </div>`).join('')}
      ${feature.tables.length ? '' : feature.diceFormulas.map((formula) => `<button class="cb__ghost feature-mechanics__formula" type="button" data-roll-feature-formula="${escapeHtml(formula)}" data-feature-name="${escapeHtml(feature.name)}">🎲 Tira ${escapeHtml(formula)}</button>`).join('')}
    </article>`).join('')}
  </section>`;
}

function sortResourcesByCastTime(resources) {
  return [...resources].sort((a, b) => {
    const rankDiff = getResourceCastTimeRank(a.cast_time) - getResourceCastTimeRank(b.cast_time);
    if (rankDiff !== 0) return rankDiff;
    return (a.name ?? '').localeCompare(b.name ?? '', 'it', { sensitivity: 'base' });
  });
}

function getResourceDiceLabel(resource) {
  const notation = String(resource?.damage_dice_notation || '').trim();
  if (!notation) return '';
  const modifier = Number(resource?.damage_modifier) || 0;
  return `${notation}${modifier ? ` ${modifier > 0 ? '+' : ''}${modifier}` : ''}`;
}

function getResourceDamageTypeLabel(resource) {
  const damageType = String(resource?.damage_type || '').trim();
  if (!damageType) return '';
  return damageTypeList.find((type) => type.key === damageType)?.label || damageType;
}

function buildResourceList(
  resources,
  canManageResources,
  {
    showCharges = true,
    showUseButton = true,
    showDescription = false,
    showCastTime = true
  } = {}
) {
  return `
    <ul class="resource-list resource-list--compact">
      ${resources.map((res) => `
        <li class="modifier-card attack-card resource-card resource-card--${res.resource_type || 'uses'}" data-resource-card="${res.id}" data-resource-saving-throw="${escapeHtml(res.saving_throw_ability || '')}" data-resource-damage-type="${escapeHtml(getResourceDamageTypeLabel(res))}">
          ${showCastTime && normalizeCastTimeLabel(res.cast_time) ? `<span class="resource-chip resource-chip--floating ${getResourceCastTimeClass(res.cast_time)}">${normalizeCastTimeLabel(res.cast_time)}</span>` : ''}
          ${res.reset_on && res.reset_on !== 'none' ? `<span data-resource-recovery="${res.reset_on}">${res.reset_on === 'short_rest' ? 'Riposo breve' : res.reset_on === 'long_rest' ? 'Riposo lungo' : res.reset_on === 'daily' ? 'Giornaliera' : res.reset_on}</span>` : ''}
          <span class="resource-card__marker" aria-hidden="true">${res.resource_type === 'passive' ? '◇' : res.resource_type === 'pool' ? '◉' : '◆'}</span>
          <div class="attack-card__body resource-card__body">
            <div class="attack-card__title resource-card__title">
              <strong class="attack-card__name">${res.name}</strong>
              ${Number(res.child_resource_count) ? `<span class="resource-child-count">${res.child_resource_count} opzioni</span>` : ''}
            </div>
            ${res.resource_type === 'pool' ? '<span class="resource-card__kind">Riserva</span>' : ''}
            ${showDescription
    ? `<p class="resource-card__description">${res.description ?? ''}</p>`
    : ''}
            ${showCharges && Number(res.max_uses)
    ? `
              <div class="resource-card__charges">
                ${res.resource_type === 'pool' ? buildResourcePool(res) : buildResourceCharges(res)}
              </div>
            `
    : ''}
          </div>
          <div class="resource-card-actions">
            ${getResourceDiceLabel(res) ? `
              <button
                class="cb__primary resource-card-action resource-card-action--dice"
                type="button"
                data-roll-resource="${res.id}"
                data-dice-notation="${escapeHtml(getResourceDiceLabel(res))}"
                aria-label="Tira ${escapeHtml(getResourceDiceLabel(res))} per ${escapeHtml(res.name)}"
              >${escapeHtml(getResourceDiceLabel(res))}</button>
            ` : ''}
            ${showUseButton ? `
              <button
                class="cb__primary resource-card-action resource-card-action--use"
                data-use-resource="${res.id}"
                ${!Number(res.max_uses) || res.used >= Number(res.max_uses) ? 'disabled' : ''}
              >
                ${res.resource_type === 'pool' ? 'Consuma' : 'Usa'}
              </button>
            ` : ''}
          </div>
        </li>
      `).join('')}
    </ul>
  `;
}

export function buildResourceSections(resources, canManageResources) {
  const rootResources = resources.filter((resource) => !resource.parent_resource_id);
  if (!rootResources.length) {
    return '<p>Nessuna risorsa.</p>';
  }
  const sortedResources = sortResourcesByCastTime(rootResources);
  const passiveResources = sortedResources.filter((resource) => resource.resource_type === 'passive' || resource.reset_on === null || resource.reset_on === 'none');
  const activeResources = sortedResources.filter((resource) => resource.resource_type !== 'passive' && resource.reset_on !== null && resource.reset_on !== 'none');
  const activeSection = `
    <details class="resource-accordion resource-section resource-section--active" open>
      <summary class="resource-accordion__summary">
        <span>Consumabili</span>
        <span class="resource-accordion__meta">${activeResources.length} risorse</span>
        <span class="resource-accordion__icon" aria-hidden="true">▾</span>
      </summary>
      <div class="resource-section__body resource-accordion__body">
        ${activeResources.length
    ? buildResourceList(activeResources, canManageResources, { showUseButton: true })
    : '<p class="muted">Nessuna abilità consumabile.</p>'}
      </div>
    </details>
  `;
  const passiveSection = `
    <details class="resource-accordion resource-section" ${activeResources.length ? '' : 'open'}>
      <summary class="resource-accordion__summary">
        <span>Sempre attiva</span>
        <span class="resource-accordion__meta">${passiveResources.length} risorse</span>
        <span class="resource-accordion__icon" aria-hidden="true">▾</span>
      </summary>
      <div class="resource-section__body resource-accordion__body">
        ${passiveResources.length
    ? buildResourceList(passiveResources, canManageResources, {
      showCharges: false,
      showUseButton: false,
      showDescription: true,
      showCastTime: true
    })
    : '<p class="muted">Nessuna abilità sempre attiva.</p>'}
      </div>
    </details>
  `;
  return `<div class="resource-accordion-stack">${activeSection}${passiveSection}</div>`;
}

function buildResourcePool(resource) {
  const maxUses = Math.max(0, Number(resource.max_uses) || 0);
  const used = Math.max(0, Math.min(Number(resource.used) || 0, maxUses));
  if (!maxUses) return '';
  const remaining = Math.max(maxUses - used, 0);
  const percent = Math.min(Math.max((remaining / maxUses) * 100, 0), 100);
  return `
    <div class="resource-pool" aria-label="Pool risorsa ${remaining} su ${maxUses}">
      <div class="resource-pool__label"><span>Pool</span><strong><span class="resource-pool__value">${remaining}/${maxUses}</span><small>${Math.round(percent)}%</small></strong></div>
      <div class="resource-pool__track" role="meter" aria-valuemin="0" aria-valuemax="${maxUses}" aria-valuenow="${remaining}">
        <div class="resource-pool__fill" style="width: ${percent}%;"></div>
      </div>
    </div>
  `;
}

function buildResourceCharges(resource) {
  const maxUses = Number(resource.max_uses) || 0;
  const used = Number(resource.used) || 0;
  if (!maxUses) return '';
  const style = resource.reset_on === 'long_rest' ? 'long' : 'short';
  const remaining = Math.max(maxUses - used, 0);
  const charges = Array.from({ length: maxUses }, (_, index) => {
    const isUsed = index < used;
    const classes = [
      'charge-indicator',
      style === 'long' ? 'charge-indicator--long' : 'charge-indicator--short',
      isUsed ? 'charge-indicator--used' : ''
    ].filter(Boolean).join(' ');
    return `<span class="${classes}" aria-hidden="true"></span>`;
  }).join('');
  return `
    <div class="resource-charge-row" aria-label="Utilizzi risorsa">
      <span class="resource-charge-label">Utilizzi</span>
      <span class="resource-charge-count">${remaining}/${maxUses}</span>
      <div class="resource-charges" aria-hidden="true">${charges}</div>
    </div>
  `;
}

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
  const castTime = badges.find((label) => ['Azione', 'Azione Bonus', 'Reazione', 'Azione Gratuita', 'Durata'].includes(label));
  const exhausted = Boolean(use?.disabled && count);
  const status = document.createElement('div');
  status.className = 'play-card__availability';
  let poolLine = null;
  if (count && !pool) {
    status.append(textElement('strong', 'play-card__count', count));
    status.setAttribute('aria-label', `${count} utilizzi disponibili`);
    status.prepend(textElement('span', 'play-card__caption', 'Utilizzi'));
    content.append(status);
  }
  if (dots) {
    const indicators = document.createElement('span');
    indicators.className = 'play-card__charges';
    [...dots.children].forEach((dot) => {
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
  if (castTime) header.append(textElement('span', 'play-card__timing', castTime));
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
    titleButton.setAttribute('aria-label', `Dettagli di ${name}`);
    titleButton.addEventListener('click', (event) => { event.stopPropagation(); card.click(); });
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
  card.className = `play-card play-card--resource${exhausted ? ' is-exhausted' : ''}`;
  header.querySelector('.play-card__eyebrow')?.remove();
  if (isAlwaysActive) {
    card.classList.add('play-card--always');
    content.replaceChildren(textElement('p', 'play-card__description', description || 'Nessuna descrizione disponibile.'));
  }
}
