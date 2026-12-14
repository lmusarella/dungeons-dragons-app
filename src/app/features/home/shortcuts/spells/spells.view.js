import { escapeHtml } from '../../../../shared/utils/html.js';
import { abilityShortLabel, damageTypeList } from '../../../../shared/constants/character.js';
import { formatSigned, getAbilityModifier, normalizeNumber, sortSpellsByLevel } from '../../../../shared/utils/character.js';
import { DAMAGE_ACTION_ICON, getResourceCastTimeClass, normalizeCastTimeLabel } from '../shared/actionTime.js';
import { action, actionWithValue, appendDamageTypeLabel, detailSurface, savingThrowInfo, textElement } from '../shared/playCardUtils.js';
import { buildSpellDamageOverlayConfig, normalizeSpellSchool } from './spells.model.js';

function getSpellcastingStats(data) {
  const spellcasting = data.spellcasting || {};
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const abilityKey = spellcasting.ability;
  const abilityScore = abilityKey ? data.abilities?.[abilityKey] : null;
  const abilityMod = getAbilityModifier(abilityScore);
  const dcBonus = Number(data.spell_dc_bonus ?? spellcasting.dc_bonus) || 0;
  const attackExtra = Number(data.spell_attack_bonus ?? spellcasting.attack_bonus) || 0;
  const spellSaveDc = abilityMod === null || proficiencyBonus === null
    ? null
    : 8 + abilityMod + proficiencyBonus + dcBonus;
  const spellAttackBonus = abilityMod === null || proficiencyBonus === null
    ? null
    : abilityMod + proficiencyBonus + attackExtra;
  const spellAbilityLabel = abilityKey ? abilityShortLabel[abilityKey] : null;
  return {
    ability: spellAbilityLabel ?? '-',
    saveDc: spellSaveDc === null ? '-' : spellSaveDc,
    attackBonus: spellAttackBonus === null ? '-' : formatSigned(spellAttackBonus),
    dcBonus,
    attackExtra
  };
}

function buildSpellStatsRow(data) {
  const stats = getSpellcastingStats(data);
  const chips = [
    { label: 'Caratteristica magica', value: stats.ability, tone: 'ability' },
    { label: 'Classe difficoltà', value: stats.saveDc, tone: 'save' },
    { label: 'Tiro per colpire', value: stats.attackBonus, tone: 'attack' }
  ];
  const modifier = (label, value) => `<div class="roll-general-modifier spell-general-modifier" aria-label="${label}"><span><small>${label}</small><strong>${value}</strong></span><button type="button" data-spell-global-mods data-edit-general-modifier="spells" aria-label="Modifica ${label}" title="Modifica bonus generale">✎</button></div>`;
  return `<div class="spell-stats" aria-label="Statistiche da incantatore">${chips.map((chip) => `
    <span class="spell-stat spell-stat--${chip.tone}">
      <small>${chip.label}</small>
      <strong>${chip.value}</strong>
    </span>
  `).join('')}${modifier('Bonus difficoltà', formatSigned(stats.dcBonus))}${modifier('Bonus per colpire', formatSigned(stats.attackExtra))}</div>`;
}

function renderSpellQuickItem(spell, spellAttackBonus = '—') {
  const level = Number(spell.level) || 0;
  const preparationState = spell.prep_state === 'prepared' ? 'prepared' : 'always';
  const preparationLabel = preparationState === 'prepared' ? 'Preparato' : 'Sempre conosciuto';
  const castTimeLabel = normalizeCastTimeLabel(spell.cast_time);
  const castTimeClass = getResourceCastTimeClass(castTimeLabel);
  const damageOverlay = buildSpellDamageOverlayConfig(spell, level);
  const damageNotation = damageOverlay
    ? `${damageOverlay.notation}${damageOverlay.modifier ? ` ${formatSigned(damageOverlay.modifier)}` : ''}`
    : '';
  const damageTypeLabel = spell.damage_type
    ? (damageTypeList.find((type) => type.key === spell.damage_type)?.label || spell.damage_type)
    : '';
  return `
    <div class="modifier-card attack-card resource-card spell-prepared-list__card"
      data-spell-level="${level}"
      data-spell-preparation-state="${preparationState}"
      data-spell-preparation-label="${preparationLabel}"
      data-spell-ritual="${Boolean(spell.is_ritual)}"
      data-spell-concentration="${Boolean(spell.concentration)}"
      data-spell-attack-roll="${Boolean(spell.attack_roll)}"
      data-spell-saving-throw="${escapeHtml(spell.saving_throw_ability || '')}"
      data-spell-damage-type="${escapeHtml(damageTypeLabel)}">
      <div class="resource-card__badges spell-card__badges">
        ${spell.concentration ? '<span class="resource-chip resource-chip--floating resource-chip--concentration">C</span>' : ''}
        ${spell.is_ritual ? '<span class="resource-chip resource-chip--floating resource-chip--ritual">R</span>' : ''}
        ${castTimeLabel ? `<span class="resource-chip resource-chip--floating ${castTimeClass}">${castTimeLabel}</span>` : ''}
      </div>
      <button class="spell-prepared-list__item" type="button" data-spell-quick-open="${spell.id}">
        ${level > 0
    ? `<span class="spell-card__sigil" aria-label="Incantesimo di ${level}° livello">${level}°</span>`
    : '<span class="spell-card__sigil" aria-hidden="true">✦</span>'}
        <span class="spell-card__identity">
          <span class="spell-prepared-list__name">${spell.name}</span>
          <span class="spell-card__meta">${normalizeSpellSchool(spell.school) || (level > 0 ? 'Incantesimo' : 'Trucchetto')}</span>
        </span>
      </button>
      ${(spell.cast_time || spell.range || spell.duration || spell.components) ? '<div class="catalog-spell-facts">' +
    [['Tempo', spell.cast_time], ['Gittata', spell.range], ['Componenti', spell.components], ['Durata', spell.duration]]
      .filter(([, value]) => value).map(([label, value]) => '<span><small>' + label + '</small>' + escapeHtml(value) + '</span>').join('') +
    '</div>' : ''}
      <div class="resource-card-actions spell-card-actions">
        ${damageOverlay ? `
          <button class="icon-button attack-action-button attack-action-button--damage attack-action-button--spell spell-card-actions__damage" type="button" data-roll-damage="spell:${spell.id}" data-damage-notation="${escapeHtml(damageNotation)}" aria-label="Lancia danni ${spell.name}" title="Lancia danni">
            ${DAMAGE_ACTION_ICON}
          </button>
        ` : ''}
        ${spell.attack_roll ? `<button class="cb__primary spell-card-action" type="button" data-roll-attack="spell:${spell.id}" data-attack-range="${getCantripAttackRange(spell)}" data-attack-modifier="${escapeHtml(spellAttackBonus)}">Colpire</button>` : ''}
        ${level > 0 ? `<button class="cb__primary spell-card-action" type="button" data-use-spell="${spell.id}">Usa</button>` : ''}
      </div>
    </div>
  `;
}

export function buildSpellSection(character, canManageSpells = false) {
  const data = character.data || {};
  const notes = data.spell_notes || '';
  const spells = Array.isArray(data.spells) ? sortSpellsByLevel(data.spells) : [];
  const spellcasting = data.spellcasting || {};
  const slots = spellcasting.slots || {};
  const slotsMax = spellcasting.slots_max || {};
  const recharge = spellcasting.recharge || 'long_rest';
  const slotLevels = Array.from({ length: 9 }, (_, index) => index + 1);
  const slotEntries = slotLevels.map((level) => {
    const remaining = Math.max(0, Number(slots[level]) || 0);
    const max = Math.max(remaining, Number(slotsMax[level]) || 0);
    return { level, count: remaining, max };
  }).filter((entry) => entry.max > 0);
  const spellAttackBonus = getSpellcastingStats(data).attackBonus;
  const cantrips = spells.filter((spell) => (Number(spell.level) || 0) === 0);
  const preparedSpells = spells
    .filter((spell) => {
      const level = Number(spell.level) || 0;
      if (level < 1) return false;
      const prepState = spell.prep_state === 'always' || spell.prep_state === 'always_prepared' ? 'always' : 'prepared';
      return !data.spellcasting?.can_prepare || prepState === 'prepared' || prepState === 'always';
    });
  const launchSpells = [...cantrips, ...preparedSpells];
  return `
    ${buildSpellStatsRow(data)}
    <div class="detail-section">
      <div class="detail-card detail-card--text spell-summary-card">
        <div class="spell-slots">       
          <div class="spell-slots__list">
            <div class="spell-slot-row spell-slot-row--cantrips" data-spell-slot-filter="0" role="button" tabindex="0" aria-pressed="false" aria-label="Mostra trucchetti">
              <span class="spell-slot-label">Trucchetti</span>
              <span class="spell-slot-cantrip-mark" aria-hidden="true">✧</span>
            </div>
            ${slotEntries.map((entry) => {
    const baseIndicatorClass = recharge === 'short_rest' ? 'charge-indicator' : 'charge-indicator charge-indicator--long';
    const charges = Array.from({ length: entry.max }, (_, index) => {
      const isUsed = index >= entry.count;
      const usedClass = isUsed ? 'charge-indicator--used' : '';
      const classes = [baseIndicatorClass, usedClass].filter(Boolean).join(' ');
      if (canManageSpells && isUsed) {
        return `<button type="button" class="${classes}" data-restore-spell-slot="${entry.level}" aria-label="Ripristina uno slot di livello ${entry.level}"></button>`;
      }
      if (canManageSpells && !isUsed) {
        return `<button type="button" class="${classes}" data-consume-spell-slot="${entry.level}" aria-label="Consuma uno slot di livello ${entry.level}"></button>`;
      }
      return `<span class="${classes}"></span>`;
    }).join('');
    return `
              <div class="spell-slot-row" data-spell-slot-filter="${entry.level}" role="button" tabindex="0" aria-pressed="false" aria-label="Mostra incantesimi di ${entry.level}° livello">
                <span class="spell-slot-label">Slot ${entry.level}°</span>
                <div class="spell-slot-charges" aria-hidden="true">${charges || '<span class="spell-slot-empty">-</span>'}</div>
              </div>
            `;
  }).join('')}
          </div>
        </div>
        ${notes ? `<p class="spell-notes">${notes}</p>` : ''}
      </div>
      <div class="spell-prepared-list spell-prepared-list--accordion">
        <details class="spell-list-accordion" open>
          <summary class="spell-list-accordion__summary">
            <span class="inventory-container-accordion__icon" aria-hidden="true">▾</span>
            <span class="spell-list-accordion__title">Trucchetti e incantesimi</span>
            <span class="spell-list-accordion__count">${launchSpells.length}</span>
          </summary>
          <div class="spell-list-accordion__body">
            ${launchSpells.length
      ? `<div class="spell-prepared-list__items">${launchSpells.map((spell) => renderSpellQuickItem(spell, spellAttackBonus)).join('')}</div>`
      : '<p class="muted spell-list-accordion__empty">Nessuna magia pronta da lanciare.</p>'}
          </div>
        </details>
      </div>
    </div>
  `;
}



function getCantripAttackRange(spell) {
  if (spell?.attack_range_type === 'melee' || spell?.attack_range_type === 'ranged') {
    return spell.attack_range_type;
  }
  return String(spell?.range || '').trim() ? 'ranged' : 'melee';
}

export function buildSpellPlayCard({ card, name, badges, footer, header, content }) {
  card.dataset.resourceAction = badges.find((label) => ['Azione', 'Azione Bonus', 'Reazione', 'Azione Gratuita'].includes(label)) || '';
  const spellLevel = card.querySelector('.spell-card__sigil')?.textContent.trim();
  header.querySelector('.play-card__eyebrow').textContent = `${spellLevel && spellLevel !== '✦' ? `${spellLevel} livello` : 'Trucchetto'}${badges.includes('C') ? ' · Concentrazione' : ''}${badges.includes('R') ? ' · Rituale' : ''}`;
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
