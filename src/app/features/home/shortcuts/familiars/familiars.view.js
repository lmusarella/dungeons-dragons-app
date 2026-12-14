import { ABILITY_KEYS, abilityShortLabel } from '../../../../shared/constants/character.js';
import { formatSigned, getAbilityModifier } from '../../../../shared/utils/character.js';
import { escapeHtml } from '../../../../shared/utils/html.js';
import { normalizeStatBlock } from './familiars.model.js';
import { KIND_OPTIONS, SPEED_LABELS } from './familiars.constants.js';

export function buildFamiliarsView({ companions, showsShortcutDetail, selectedCompanionId }) {
  return `
    <div class="home-layout familiars-layout familiars-layout--refined ${companions.length ? '' : 'is-empty'}">
      ${companions.length ? `<aside class="card home-card home-section familiars-quick-panel familiars-quick-panel--refined" aria-label="Seleziona famiglio">
        <div class="familiars-quick-panel__header">
          <div>
            <p class="eyebrow">Compagni</p>
            <span class="muted">${companions.length} ${companions.length === 1 ? 'scheda' : 'schede'}</span>
          </div>
        </div>
        <div class="familiars-slider">
          <button class="familiars-slider__arrow" type="button" data-familiar-slide="-1" aria-label="Precedente">‹</button>
          <div class="familiars-quick-list familiars-slider__track" data-familiar-track>
            ${companions.map((companion) => buildCompanionQuickButton(companion, showsShortcutDetail && companion.id === selectedCompanionId)).join('')}
          </div>
          <button class="familiars-slider__arrow" type="button" data-familiar-slide="1" aria-label="Successivo">›</button>
        </div>
      </aside>` : ''}
      <main class="familiars-detail-area">
        ${companions.length ? companions.map((companion) => buildCompanionCard(companion, companion.id === selectedCompanionId)).join('') : `
          <section class="card home-card home-section familiar-empty-state">
            <span class="familiar-empty-state__icon" aria-hidden="true">♞</span>
            <p class="eyebrow">Nessuna scheda</p>
            <h3>Crea il primo famiglio</h3>
            <p class="muted">Aggiungi foto, caratteristiche, punti ferita, velocità, tiri salvezza e attacchi per tirare rapidamente durante la sessione.</p>
            <button class="familiar-add-button familiar-empty-state__action" type="button" data-add-companion aria-label="Aggiungi il primo famiglio o evocazione"><span aria-hidden="true">+</span><strong>Aggiungi il primo compagno</strong></button>
          </section>
        `}
      </main>
    </div>
  `;
}

function formatKind(kind) {
  return KIND_OPTIONS.find((option) => option.value === kind)?.label || kind || 'Famiglio';
}

function formatSpeed(value) {
  return value === null || value === undefined || value === '' ? '-' : `${Number(value) || 0} m`;
}

function buildCompanionQuickButton(companion, isSelected = false) {
  const statBlock = normalizeStatBlock(companion.stat_block);
  const hpCurrent = Number(statBlock.hp.current) || 0;
  const hpMax = Math.max(Number(statBlock.hp.max) || hpCurrent || 1, 1);
  const hpPercent = Math.min(Math.max((hpCurrent / hpMax) * 100, 0), 100);
  const armorClass = statBlock.armor_class ?? (10 + (getAbilityModifier(Number(statBlock.abilities?.dex) || 10) ?? 0));
  const imageUrl = statBlock.image_url?.trim();
  const avatar = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="Foto di ${escapeHtml(companion.name)}" draggable="false" />`
    : '<span aria-hidden="true">🐾</span>';

  return `
    <button class="familiar-quick-card ${isSelected ? 'is-active' : ''}" type="button" data-select-companion="${escapeHtml(companion.id)}" aria-pressed="${isSelected}">
      <span class="familiar-quick-card__avatar">${avatar}</span>
      <span class="familiar-quick-card__body">
        <strong>${escapeHtml(companion.name)}</strong>
        <span>${escapeHtml(formatKind(companion.kind))}</span>
        <small><b>${hpCurrent}/${hpMax}</b> PF · <b>${armorClass}</b> CA</small>
        <span class="familiar-quick-card__health" role="meter" aria-label="Punti ferita ${hpCurrent} su ${hpMax}" aria-valuemin="0" aria-valuemax="${hpMax}" aria-valuenow="${hpCurrent}"><i style="width:${hpPercent}%"></i></span>
      </span>
      <span class="familiar-quick-card__selected" aria-hidden="true">✓ Attivo</span>
    </button>
  `;
}

function buildCompanionCard(companion, isSelected = false) {
  const statBlock = normalizeStatBlock(companion.stat_block);
  const imageUrl = statBlock.image_url?.trim();
  const avatar = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="Foto di ${escapeHtml(companion.name)}" draggable="false" />`
    : '<span aria-hidden="true">🐾</span>';
  const abilities = ABILITY_KEYS.map((key) => {
    const score = Number(statBlock.abilities?.[key]) || 10;
    const mod = getAbilityModifier(score) ?? 0;
    return `
      <button class="stat-card stat-card--${key} stat-card--button familiar-ability-card" type="button" data-roll-ability="${escapeHtml(companion.id)}:${key}" aria-label="Tira ${abilityShortLabel[key]} per ${escapeHtml(companion.name)}">
        <span>${abilityShortLabel[key]}</span>
        <strong>${score}</strong>
        <span class="stat-card__modifier">${formatSigned(mod)}</span>
      </button>
    `;
  }).join('');
  const speeds = Object.entries(SPEED_LABELS)
    .map(([key, config]) => `
      <div class="combat-stat familiar-operation-card familiar-operation-card--speed">
        <span class="combat-stat__label"><span aria-hidden="true">${config.icon}</span> ${config.label}</span>
        <strong>${formatSpeed(statBlock.speeds?.[key])}</strong>
      </div>
    `).join('');
  const initiative = statBlock.initiative === null || statBlock.initiative === undefined || statBlock.initiative === ''
    ? (getAbilityModifier(Number(statBlock.abilities?.dex) || 10) ?? 0)
    : Number(statBlock.initiative) || 0;
  const darkvisionLabel = statBlock.darkvision_range_m === null || statBlock.darkvision_range_m === undefined || statBlock.darkvision_range_m === ''
    ? '-'
    : `${Number(statBlock.darkvision_range_m) || 0} m`;
  const armorClass = statBlock.armor_class ?? (10 + (getAbilityModifier(Number(statBlock.abilities?.dex) || 10) ?? 0));
  const attacks = statBlock.attacks.length
    ? statBlock.attacks.map((attack, index) => {
      const damageModifier = Number(attack.damage_modifier) || 0;
      const damageLabel = `${attack.damage || '-'}${damageModifier ? ` (${formatSigned(damageModifier)})` : ''}`;
      return `
      <article class="play-card play-card--attack familiar-attack-card" aria-label="Attacco ${escapeHtml(attack.name || `Attacco ${index + 1}`)}">
        <div class="play-card__header">
          <div class="play-card__metadata play-card__metadata--heading">
            <span class="play-card__eyebrow">Mischia · ${escapeHtml(formatKind(companion.kind))}</span>
          </div>
          <h3 class="play-card__title">${escapeHtml(attack.name || `Attacco ${index + 1}`)}</h3>
        </div>
        <div class="play-card__footer">
          <button class="play-card__button play-card__button--with-value play-card__button--primary" type="button" data-roll-attack="${escapeHtml(companion.id)}:${index}" aria-label="Tiro per colpire con ${escapeHtml(attack.name || `Attacco ${index + 1}`)}">
            <span class="play-card__button-label">Tiro per colpire</span>
            <strong class="play-card__button-value">${formatSigned(attack.to_hit || 0)}</strong>
          </button>
          <span class="play-card__damage-actions">
            <button class="play-card__button play-card__button--damage familiar-damage-button" type="button" data-roll-damage="${escapeHtml(companion.id)}:${index}" aria-label="Danni con ${escapeHtml(attack.name || `Attacco ${index + 1}`)}">${escapeHtml(damageLabel)}</button>
          </span>
        </div>
      </article>
    `;
    }).join('')
    : '<p class="muted">Nessun attacco configurato.</p>';
  const notes = companion.notes?.trim() ? escapeHtml(companion.notes) : '';
  const hpCurrent = Number(statBlock.hp.current) || 0;
  const hpMax = Math.max(Number(statBlock.hp.max) || hpCurrent || 1, 1);
  const hpTemp = Math.max(Number(statBlock.hp.temp) || 0, 0);
  const hpPercent = Math.min(Math.max((hpCurrent / hpMax) * 100, 0), 100);
  const hasTempHp = hpTemp > 0;
  const tempHpPercent = Math.min(Math.max((hpTemp / hpMax) * 100, 0), 100);

  return `
    <article class="card home-card home-section familiar-sheet familiar-sheet--refined ${isSelected ? 'is-active' : ''}" data-familiar-panel="${escapeHtml(companion.id)}" ${isSelected ? '' : 'hidden'}>
      <header class="card-header familiar-sheet__header">
        ${imageUrl ? `
        <button class="familiar-avatar familiar-avatar--image familiar-avatar--button" type="button" data-preview-companion="${escapeHtml(companion.id)}" aria-label="Apri foto di ${escapeHtml(companion.name)}">${avatar}</button>
        ` : `<span class="familiar-avatar" aria-hidden="true">${avatar}</span>`}
        <button
          class="familiar-sheet__toggle"
          type="button"
          data-toggle-familiar-sheet="${escapeHtml(companion.id)}"
          aria-expanded="true"
          aria-controls="familiar-content-${escapeHtml(companion.id)}"
        >
          <span class="familiar-sheet__title">
            <span class="familiar-sheet__kicker">Compagno attivo · ${escapeHtml(formatKind(companion.kind))}</span>
            <strong>${escapeHtml(companion.name)}</strong>
             ${notes ? `<span class="familiar-sheet__notes">${notes}</span>` : ''}
          </span>
        </button>
        <details class="familiar-sheet__menu">
          <summary aria-label="Azioni per ${escapeHtml(companion.name)}">•••</summary>
          <div class="familiar-sheet__menu-popover">
            <button data-edit-companion="${escapeHtml(companion.id)}" type="button"><span aria-hidden="true">✎</span> Modifica</button>
            <button class="familiar-sheet__menu-delete" data-delete-companion="${escapeHtml(companion.id)}" type="button"><span aria-hidden="true">×</span> Elimina</button>
          </div>
        </details>
      </header>
      <div class="familiar-dashboard" id="familiar-content-${escapeHtml(companion.id)}" data-familiar-content>
        <section class="character-sheet-section familiar-detail-panel familiar-characteristics-panel familiar-detail-panel--abilities">
          <header class="character-sheet-section__header familiar-panel-title">
            <div><strong>Caratteristiche</strong><small>Valori e modificatori principali</small></div>
          </header>
          <div class="stat-panel"><div class="stat-grid stat-grid--compact stat-grid--abilities familiar-characteristics-grid familiar-ability-grid">${abilities}</div></div>
        </section>
        <section class="character-sheet-section familiar-detail-panel familiar-operations-panel familiar-detail-panel--operations" aria-label="Statistiche operative di ${escapeHtml(companion.name)}">
          <header class="character-sheet-section__header familiar-panel-title">
            <div><strong>Statistiche operative</strong><small>Iniziativa, difesa, movimento e sensi</small></div>
          </header>
          <div class="character-quick-stats familiar-operational-stats">
            <div class="combat-stat combat-stat--armor" title="Classe armatura" aria-label="Classe armatura ${armorClass}">
              <span class="combat-stat__label">Classe armatura</span>
              <strong>${armorClass}</strong>
            </div>
            <div class="combat-stat combat-stat--initiative" title="Iniziativa" aria-label="Iniziativa ${formatSigned(initiative)}">
              <span class="combat-stat__label">Iniziativa</span>
              <strong>${formatSigned(initiative)}</strong>
            </div>
            <div class="combat-stat combat-stat--proficiency" title="Bonus competenza" aria-label="Bonus competenza ${formatSigned(statBlock.proficiency_bonus)}">
              <span class="combat-stat__label">Bonus competenza</span>
              <strong>${formatSigned(statBlock.proficiency_bonus)}</strong>
            </div>
            <div class="familiar-operational-movement" aria-label="Movimento e sensi">
              <div class="familiar-movement-grid">${speeds}</div>
              <div class="combat-stat familiar-operation-card familiar-operation-card--darkvision"><span class="combat-stat__label">Scurovisione</span><strong>${darkvisionLabel}</strong></div>
            </div>
          </div>
        </section>
        <section class="character-sheet-section familiar-detail-panel familiar-combat-panel familiar-detail-panel--combat" aria-label="Salute e combattimento di ${escapeHtml(companion.name)}">
          <header class="character-sheet-section__header familiar-panel-title">
            <div><strong>Salute e combattimento</strong><small>Punti ferita e stato corrente</small></div>
          </header>
          <div class="familiar-health-combat-grid">
            <div class="hp-vitals-card familiar-hp-card">
              <div class="hp-vitals-card__controls">
                <div class="hp-vitals-card__action-zone hp-vitals-card__action-zone--damage">
                  <button class="hp-inline-action hp-inline-action--damage familiar-hp-action" type="button" data-companion-hp-action="damage" data-companion-id="${escapeHtml(companion.id)}" aria-label="Fai subire danno a ${escapeHtml(companion.name)}"><span aria-hidden="true">−</span><strong>Danno</strong></button>
                </div>
                <div class="hp-vitals-card__life-zone">
                  <div class="hp-vitals-card__header">
                    <span class="hp-vitals-card__heading"><span class="hp-vitals-card__icon" aria-hidden="true">♥</span><strong class="hp-bar-label__title">Punti ferita</strong></span>
                    <span class="hp-vitals-card__values"><strong class="hp-bar-label__value">${hpCurrent}/${hpMax}</strong><span class="hp-bar-label__percent" aria-label="Percentuale vita ${Math.round(hpPercent)}%">${Math.round(hpPercent)}%</span></span>
                  </div>
                  <div class="hp-vitals-card__bars">
                    <div class="hp-bar-track" role="meter" aria-label="Punti ferita attuali" aria-valuemin="0" aria-valuemax="${hpMax}" aria-valuenow="${hpCurrent}"><div class="hp-bar"><div class="hp-bar__fill" style="width: ${hpPercent}%;"></div></div></div>
                    ${hasTempHp ? `<div class="hp-vitals-card__temp-label familiar-temp-hp-label is-active"><span>PF temporanei</span><strong>${hpTemp}</strong></div><div class="hp-bar-track hp-bar-track--temp-secondary" role="meter" aria-label="Punti ferita temporanei" aria-valuemin="0" aria-valuemax="${hpMax}" aria-valuenow="${hpTemp}"><div class="hp-bar hp-bar--temp is-active"><div class="hp-bar__fill hp-bar__fill--temp" style="width: ${tempHpPercent}%;"></div></div></div>` : ''}
                  </div>
                </div>
                <div class="hp-vitals-card__action-zone hp-vitals-card__action-zone--heal">
                  <button class="hp-inline-action hp-inline-action--heal familiar-hp-action" type="button" data-companion-hp-action="heal" data-companion-id="${escapeHtml(companion.id)}" aria-label="Cura o assegna punti ferita temporanei a ${escapeHtml(companion.name)}"><span aria-hidden="true">+</span><strong>Cura</strong></button>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section class="character-sheet-section familiar-detail-panel familiar-attacks-panel familiar-detail-panel--attacks" aria-label="Attacchi di ${escapeHtml(companion.name)}">
          <header class="character-sheet-section__header familiar-panel-title">
            <div><strong>Attacchi</strong><small>Tiri per colpire e danni</small></div>
          </header>
          <div class="detail-grid detail-grid--compact familiar-attacks-grid">${attacks}</div>
        </section>
      </div>
    </article>
  `;
}
