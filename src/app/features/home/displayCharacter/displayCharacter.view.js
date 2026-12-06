import { escapeHtml, sanitizeImageUrl } from '../../../shared/utils/html.js';
import {
  conditionList,
  damageTypeList,
  equipmentProficiencyList,
  weaknessLevelList
} from '../../../shared/constants/character.js';
import { getWeaponMasteryLabel, getWeaponMasterySummary } from '../shortcuts/inventory/weaponProperties.js';
import {
  calculateArmorClass,
  calculatePassivePerception,
  formatHitDice,
  formatModifier,
  formatSigned,
  getAbilityModifier,
  isInitiativeSpecialSkill,
  normalizeNumber,
  parseProficiencyNotes,
  parseProficiencyNotesSections
} from '../../../shared/utils/character.js';
import { getActiveWildShape } from './wildShape.controller.js';
import { getEquipSlots } from '../../../shared/domain/equipment.js';
import { getCategoryLabel } from '../shortcuts/inventory/utils.js';
import { coinIcons } from '../shortcuts/inventory/wallet/coinAssets.constants.js';

export function buildHomeLayout(overview, shortcutSources) {
  return `
    <div class="home-layout">
      <main class="home-column home-column--center">
        <section class="card home-card home-section character-sheet-card">${overview}</section>
      </main>
      ${shortcutSources}
    </div>
  `;
}

export function buildEmptyState(canCreateCharacter, offline) {
  if (!canCreateCharacter) {
    const message = offline
      ? 'Modalità offline attiva: crea un personaggio quando torni online.'
      : 'Accedi per creare un personaggio.';
    return `<p class="muted">${message}</p>`;
  }
  return `
    <div>
      <p>Non hai ancora un personaggio.</p>
      <div class="button-row">
        <button class="cb__primary" data-create-character>Nuovo personaggio</button>
      </div>
    </div>
  `;
}

const resourceRecoveryLabels = Object.freeze({
  short_rest: 'Riposo breve',
  long_rest: 'Riposo lungo',
  dawn: 'Alba',
  manual: 'Manuale'
});

export function buildQuickResourceSummary(resources = []) {
  const available = resources
    .filter((resource) => !resource.parent_resource_id && Number(resource.max_uses) > 0)
    .sort((left, right) => Number(right.max_uses) - Number(left.max_uses))
    .slice(0, 4);
  return `
    <section class="character-sheet-section character-sheet-section--resources" aria-labelledby="character-resources-title">
      <header class="character-sheet-section__header character-sheet-section__header--action">
        <div><strong id="character-resources-title">Risorse rapide</strong><small>Utilizzi e recupero delle capacità</small></div>
        <button class="character-section-link" type="button" data-open-quick-resources>Mostra tutte <span aria-hidden="true">›</span></button>
      </header>
      <div class="character-resource-grid">
        ${available.length ? available.map((resource) => {
    const maximum = Math.max(0, Number(resource.max_uses) || 0);
    const used = Math.max(0, Math.min(maximum, Number(resource.used) || 0));
    const remaining = Math.max(0, maximum - used);
    const recovery = resourceRecoveryLabels[resource.reset_on] || resource.reset_on || 'Recupero manuale';
    const indicator = maximum <= 6
      ? `<span class="ui-resource-uses" aria-hidden="true">${Array.from({ length: maximum }, (_, index) => `<i class="${index < remaining ? 'is-available' : ''}"></i>`).join('')}</span>`
      : `<progress class="ui-progress" aria-label="Disponibilità ${escapeHtml(resource.name || 'risorsa')}" max="${maximum}" value="${remaining}">${remaining} su ${maximum}</progress>`;
    return `
          <button class="ui-resource-summary character-resource-card" type="button" data-open-quick-resources data-quick-resource-id="${escapeHtml(resource.id)}" aria-label="Apri ${escapeHtml(resource.name || 'Risorsa')}: ${remaining} utilizzi su ${maximum}">
            <span class="ui-resource-summary__icon" aria-hidden="true">◆</span>
            <span class="ui-resource-summary__copy"><strong>${escapeHtml(resource.name || 'Risorsa')}</strong><small>${escapeHtml(recovery)}</small></span>
            <span class="ui-resource-summary__value"><strong>${remaining}</strong><small>/${maximum}</small></span>
            ${indicator}
          </button>`;
  }).join('') : '<p class="character-resource-empty">Nessuna risorsa a utilizzi configurata.</p>'}
      </div>
    </section>`;
}

const equipmentFallbackIcons = Object.freeze({
  weapon: '⚔', armor: '◈', shield: '⬡', container: '▣', consumable: '◉', gear: '◇'
});

export function buildEquipmentSummary(items = [], wallet = null) {
  const equippedItems = items.filter((item) => Boolean(item.equipped) || getEquipSlots(item).length > 0);
  const coins = ['gp', 'sp', 'cp', 'pp'];
  return `
    <section class="character-sheet-section character-sheet-section--equipment" aria-labelledby="character-equipment-title">
      <header class="character-sheet-section__header character-sheet-section__header--action">
        <div><strong id="character-equipment-title">Equipaggiamento</strong><small>Oggetti indossati e monete disponibili</small></div>
        <button class="character-section-link" type="button" data-open-quick-inventory>Apri inventario <span aria-hidden="true">›</span></button>
      </header>
      <div class="character-equipment-summary">
        <div class="character-equipment-slider" role="list" aria-label="Oggetti equipaggiati">
          ${equippedItems.length ? equippedItems.map((item) => {
    const image = sanitizeImageUrl(item.image_url);
    const name = escapeHtml(item.name || 'Oggetto');
    const category = escapeHtml(getCategoryLabel(item.category));
    const slots = getEquipSlots(item).map((slot) => escapeHtml(slot)).join(' · ');
    const fallback = equipmentFallbackIcons[item.category] || '◇';
    return `
            <button class="character-equipment-card" type="button" role="listitem" data-item-preview="${escapeHtml(item.id)}" aria-label="Apri dettaglio ${name}">
              <span class="character-equipment-card__media">${image ? `<img src="${image}" alt="" loading="lazy" />` : `<span aria-hidden="true">${fallback}</span>`}</span>
              <span class="character-equipment-card__copy"><strong>${name}</strong><small>${slots || category}</small></span>
            </button>`;
  }).join('') : '<p class="character-equipment-empty">Nessun oggetto equipaggiato.</p>'}
        </div>
        <aside class="character-wallet-summary" aria-label="Monete disponibili">
          <span class="character-wallet-summary__label">Monete</span>
          <div class="character-wallet-coins">
            ${coins.map((key) => `<span class="character-wallet-coin" title="${key.toUpperCase()}"><img src="${coinIcons[key]}" alt="" loading="lazy" /><strong>${Math.max(0, Number(wallet?.[key]) || 0)}</strong></span>`).join('')}
          </div>
        </aside>
      </div>
    </section>`;
}

export function buildCharacterOverview(character, canEditCharacter, items = [], companions = [], resources = [], wallet = null) {
  const data = character.data || {};
  const hp = data.hp || {};
  const hitDice = data.hit_dice || {};
  const hitDiceUsed = Math.max(0, Number(hitDice.used) || 0);
  const hitDiceMax = Math.max(0, Number(hitDice.max) || 0);
  const hitDiceRemaining = Math.max(hitDiceMax - hitDiceUsed, 0);
  const hitDiceType = hitDice.die || '—';
  const abilities = data.abilities || {};
  const activeWildShape = getActiveWildShape(character, companions);
  const effectiveAbilities = activeWildShape
    ? {
      ...abilities,
      str: Number(activeWildShape.statBlock.abilities.str) || 10,
      dex: Number(activeWildShape.statBlock.abilities.dex) || 10,
      con: Number(activeWildShape.statBlock.abilities.con) || 10
    }
    : abilities;
  const proficiencyBonus = normalizeNumber(data.proficiency_bonus);
  const hasInspiration = Boolean(data.inspiration);
  const hasConcentration = Boolean(data.concentration_active);
  const characterInitiative = data.initiative ?? getAbilityModifier(abilities.dex);
  const configuredSpecialSkills = Array.isArray(data.special_skill_rolls) ? data.special_skill_rolls : [];
  const configuredInitiativeIndex = configuredSpecialSkills.findIndex(isInitiativeSpecialSkill);
  const initiativeRollKey = configuredInitiativeIndex >= 0
    ? String(configuredSpecialSkills[configuredInitiativeIndex]?.id ?? configuredInitiativeIndex)
    : 'default_initiative';
  const wildShapeInitiative = activeWildShape
    ? (normalizeNumber(activeWildShape.statBlock.initiative) ?? getAbilityModifier(activeWildShape.statBlock.abilities.dex))
    : null;
  const initiativeBonus = activeWildShape ? wildShapeInitiative : characterInitiative;
  const skillStates = data.skills || {};
  const skillMasteryStates = data.skill_mastery || {};
  const passivePerception = calculatePassivePerception(effectiveAbilities, proficiencyBonus, skillStates, skillMasteryStates);
  const currentHp = normalizeNumber(hp.current);
  const maxHp = normalizeNumber(hp.max);
  const tempHp = normalizeNumber(hp.temp);
  const deathSaves = data.death_saves || {};
  const deathSaveSuccesses = Math.max(0, Math.min(3, Number(deathSaves.successes) || 0));
  const deathSaveFailures = Math.max(0, Math.min(3, Number(deathSaves.failures) || 0));
  const hpPercent = maxHp ? Math.min(Math.max((Number(currentHp) / maxHp) * 100, 0), 100) : 0;
  const healthState = hpPercent <= 25 ? 'critical' : hpPercent <= 50 ? 'warning' : 'healthy';
  const characterTempHpValue = Math.max(0, Number(tempHp) || 0);
  const wildShapeBufferValue = activeWildShape ? activeWildShape.hpCurrent : 0;
  const tempHpValue = characterTempHpValue + wildShapeBufferValue;
  const hpPool = Math.max(0, Number(maxHp ?? currentHp ?? 0));
  const hasTempHp = tempHpValue > 0;
  const tempHpPool = activeWildShape
    ? Math.max(characterTempHpValue + activeWildShape.hpMax, tempHpValue, 1)
    : hpPool;
  const tempHpPercent = hasTempHp && tempHpPool ? Math.min((tempHpValue / tempHpPool) * 100, 100) : 0;
  const hpLabel = maxHp ? `${currentHp ?? '-'}/${maxHp}` : `${currentHp ?? '-'}`;
  const hpPercentLabel = maxHp ? `${Math.round(hpPercent)}%` : '-';
  const tempHpLabel = tempHpValue || '-';
  const tempHpTitle = activeWildShape ? 'PF temporanei · Forma selvatica' : 'PF temporanei';
  const tempHpAriaTitle = activeWildShape ? 'Punti ferita temporanei e forma selvatica' : 'Punti ferita temporanei';
  const weakPoints = Math.max(0, Math.min(6, Number(hp.weak_points) || 0));
  const conditionState = Array.isArray(data.conditions)
    ? data.conditions
    : (data.condition ? [data.condition] : []);
  const activeConditions = conditionList.filter((condition) => conditionState.includes(condition.key));
  const weaknessLevels = weaknessLevelList.filter((level) => level.value > 0);
  const currentWeakness = weakPoints > 0 ? weaknessLevels[weakPoints - 1] : null;
  const armorClass = calculateArmorClass(data, abilities, items);
  const wildShapeArmorClass = activeWildShape
    ? (normalizeNumber(activeWildShape.statBlock.armor_class) ?? (10 + (getAbilityModifier(activeWildShape.statBlock.abilities.dex) || 0)))
    : null;
  const effectiveArmorClass = activeWildShape ? wildShapeArmorClass : armorClass;
  const effectiveSpeed = activeWildShape
    ? (normalizeNumber(activeWildShape.statBlock.speeds.walk) ?? '-')
    : (data.speed ?? '-');
  const hasDarkvision = Boolean(data.darkvision_enabled);
  const darkvisionRange = normalizeNumber(data.darkvision_range_m);
  const darkvisionLabel = hasDarkvision
    ? `${darkvisionRange ?? 18} m`
    : 'No';
  const wildShapeForms = (companions || []).filter((entry) => ['familiar', 'summon', 'transformation', 'animal'].includes(entry.kind || 'familiar'));
  const wildShapeHpPercent = activeWildShape ? Math.min(Math.max((activeWildShape.hpCurrent / activeWildShape.hpMax) * 100, 0), 100) : 0;
  const fullAbilityLabels = { str: 'Forza', dex: 'Destrezza', con: 'Costituzione', int: 'Intelligenza', wis: 'Saggezza', cha: 'Carisma' };
  const abilityCards = [
    { key: 'str', label: fullAbilityLabels.str, value: effectiveAbilities.str, wild: Boolean(activeWildShape) },
    { key: 'dex', label: fullAbilityLabels.dex, value: effectiveAbilities.dex, wild: Boolean(activeWildShape) },
    { key: 'con', label: fullAbilityLabels.con, value: effectiveAbilities.con, wild: Boolean(activeWildShape) },
    { key: 'int', label: fullAbilityLabels.int, value: abilities.int },
    { key: 'wis', label: fullAbilityLabels.wis, value: abilities.wis },
    { key: 'cha', label: fullAbilityLabels.cha, value: abilities.cha }
  ];
  const damageDefenses = data.damage_defenses || {};
  const resistanceKeys = Array.isArray(damageDefenses.resistances) ? damageDefenses.resistances : [];
  const immunityKeys = Array.isArray(damageDefenses.immunities) ? damageDefenses.immunities : [];
  const formatDefenseList = (keys) => keys
    .map((key) => damageTypeList.find((damageType) => damageType.key === key)?.label || key)
    .filter(Boolean)
    .join(', ');
  const resistanceLabels = resistanceKeys.map((key) => damageTypeList.find((damageType) => damageType.key === key)?.label || key).filter(Boolean);
  const immunityLabels = immunityKeys.map((key) => damageTypeList.find((damageType) => damageType.key === key)?.label || key).filter(Boolean);
  const defenseTitle = [
    resistanceKeys.length ? `Resistenze: ${formatDefenseList(resistanceKeys)}` : '',
    immunityKeys.length ? `Immunità: ${formatDefenseList(immunityKeys)}` : ''
  ].filter(Boolean).join(' · ') || 'Nessuna resistenza o immunità';
  const avatarUrl = sanitizeImageUrl(data.avatar_url);
  const hasAvatarSlot = Boolean(avatarUrl || canEditCharacter);
  const avatarContent = avatarUrl
    ? `<img class="character-avatar" src="${avatarUrl}" alt="Ritratto di ${escapeHtml(character.name)}" />`
    : '<span class="character-avatar-placeholder"><strong>+</strong><small>Carica ritratto</small></span>';
  const avatarMarkup = hasAvatarSlot
    ? (canEditCharacter
      ? `<button class="character-avatar-frame character-avatar-frame--editable" type="button" data-upload-avatar aria-label="Carica o modifica il ritratto di ${escapeHtml(character.name)}">${avatarContent}<span class="character-avatar-edit-hint" aria-hidden="true">Cambia immagine</span></button>`
      : `<div class="character-avatar-frame">${avatarContent}</div>`)
    : '';
  return `
    <div class="character-overview character-manual">
      <div class="character-summary ${hasAvatarSlot ? '' : 'character-summary--no-avatar'}">
        ${avatarMarkup}
        <div class="character-profile-body">
          <div class="character-identity">
            <span class="character-identity__eyebrow">Scheda del personaggio</span>
            <h3 class="character-name">${character.name}</h3>
            <span class="character-identity__traits">
              <span class="character-identity__kicker">${escapeHtml([data.class_name ?? data.class_archetype, data.archetype].filter(Boolean).join(' · ') || 'Avventuriero')}</span>
              <span class="character-identity__trait-separator" aria-hidden="true">•</span>
              <span class="character-identity__kicker character-identity__kicker--race">${escapeHtml(data.race || 'Razza non specificata')}</span>
              <span class="character-identity__trait-separator" aria-hidden="true">•</span>
              <span class="character-identity__kicker character-identity__kicker--background">${escapeHtml(data.background || 'Background non specificato')}</span>
              <span class="character-identity__trait-separator" aria-hidden="true">•</span>
              <span class="character-identity__kicker character-identity__kicker--alignment">${escapeHtml(data.alignment || 'Allineamento non specificato')}</span>
            </span>
          </div>
        </div>
        <aside class="character-summary-utility" aria-label="Azioni e stato del personaggio">
          ${canEditCharacter ? `
            <button class="character-edit-trigger character-edit-trigger--identity" type="button" data-edit-character aria-label="Modifica personaggio">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16-.8 4.8L8 20l10.6-10.6a2.1 2.1 0 0 0-3-3L4 16Z"/><path d="m13.8 8.2 3 3"/></svg>
              <span>Modifica personaggio</span>
            </button>
          ` : ''}
          <span class="character-identity__badges">
            <button class="inspiration-quick-toggle ${hasInspiration ? 'is-active' : ''}" type="button" data-toggle-inspiration aria-pressed="${hasInspiration}" aria-label="${hasInspiration ? 'Rimuovi' : 'Attiva'} ispirazione" title="Ispirazione" ${canEditCharacter ? '' : 'disabled'}><span aria-hidden="true">★</span></button>
            <span class="character-level-seal"><small>Livello</small><strong>${data.level ?? '-'}</strong></span>
          </span>
        </aside>
        <div class="character-summary-actions" aria-label="Stato del personaggio">
          <button class="profile-status-card profile-status-card--background background-button" type="button" data-show-background title="${escapeHtml(data.background ?? 'Apri dettagli background')}">
            <span class="profile-status-card__icon" aria-hidden="true">◇</span>
            <span class="profile-status-card__copy"><span class="profile-status-card__label">Background</span><strong>${escapeHtml(data.background || 'Non definito')}</strong><small>Apri storia e dettagli</small></span>
            <span class="profile-status-card__arrow" aria-hidden="true">›</span>
          </button>
          <button class="profile-status-card profile-status-card--proficiencies background-button" type="button" data-show-proficiencies title="Apri competenze, maestrie e stili di combattimento">
            <span class="profile-status-card__icon" aria-hidden="true">✦</span>
            <span class="profile-status-card__copy"><span class="profile-status-card__label">Competenze</span><strong>Maestrie e stili</strong><small>Consulta tutte le competenze</small></span>
            <span class="profile-status-card__arrow" aria-hidden="true">›</span>
          </button>
        </div>
      </div>
      ${buildQuickResourceSummary(resources)}
      ${buildEquipmentSummary(items, wallet)}
      <section class="character-sheet-section character-sheet-section--abilities" aria-labelledby="character-abilities-title">
        <header class="character-sheet-section__header">
          <div><strong id="character-abilities-title">Caratteristiche</strong><small>Valori e modificatori principali</small></div>
          <span class="character-proficiency-badge" title="Bonus competenza"><small>Bonus competenza</small><strong>${formatSigned(proficiencyBonus)}</strong></span>
        </header>
        <div class="stat-panel">
          <div class="stat-grid stat-grid--compact stat-grid--abilities">
          ${abilityCards.map((ability) => {
    const score = normalizeNumber(ability.value);
    const modifier = score === null ? '-' : formatModifier(score);
    return `
            <button class="stat-card stat-card--interactive stat-card--${ability.key} ${ability.wild ? 'stat-card--wild-shape' : ''}" type="button" data-ability-card="${ability.key}" aria-label="Tira una prova di ${ability.label} con modificatore ${modifier}">
              <span>${ability.label}${ability.wild ? ' <small>forma</small>' : ''}</span>
              <strong>${score ?? '-'}</strong>
              <span class="stat-card__modifier" aria-label="Modificatore ${ability.label}">${modifier}</span>
            </button>
          `;
  }).join('')}
          </div>
        </div>
      </section>
      <section class="character-sheet-section character-sheet-section--exploration" aria-labelledby="character-exploration-title">
        <header class="character-sheet-section__header">
          <div><strong id="character-exploration-title">Statistiche operative</strong><small>Iniziativa, movimento, sensi e difese</small></div>
        </header>
        <div class="character-quick-stats" aria-label="Statistiche rapide del personaggio">
        <button class="combat-stat combat-stat--initiative combat-stat--interactive" type="button" data-special-skill-card="${escapeHtml(initiativeRollKey)}" title="Tira iniziativa" aria-label="Tira iniziativa ${formatSigned(normalizeNumber(initiativeBonus))}">
          <span class="combat-stat__label">Iniziativa</span>
          <strong>${formatSigned(normalizeNumber(initiativeBonus))}</strong>
          <span class="combat-stat__roll" aria-hidden="true">d20</span>
        </button>
        <div class="combat-stat combat-stat--armor" title="Classe armatura" aria-label="Classe armatura ${effectiveArmorClass ?? '-'}">
          <span class="combat-stat__label">Classe armatura</span>
          <strong>${effectiveArmorClass ?? '-'}</strong>
        </div>
        <div class="combat-stat combat-stat--speed" title="Velocità in metri" aria-label="Velocità ${effectiveSpeed} metri">
          <span class="combat-stat__label">Velocità</span>
          <strong>${effectiveSpeed}<small>m</small></strong>
        </div>
        <div class="combat-stat combat-stat--sense combat-stat--perception" title="Percezione passiva" aria-label="Percezione passiva ${passivePerception ?? '-'}">
          <span class="combat-stat__label">Percezione passiva</span>
          <strong>${passivePerception ?? '-'}</strong>
        </div>
        <div class="combat-stat combat-stat--sense combat-stat--darkvision" title="Scurovisione" aria-label="Scurovisione ${darkvisionLabel}">
          <span class="combat-stat__label">Scurovisione</span>
          <strong>${hasDarkvision ? `${darkvisionRange ?? 18}<small>m</small>` : 'No'}</strong>
        </div>
        <div class="combat-stat combat-stat--defenses" title="${escapeHtml(defenseTitle)}" aria-label="${escapeHtml(defenseTitle)}">
          <span class="combat-stat__label">Resistenze / immunità</span>
          <span class="combat-stat__defense-chips">
            ${resistanceLabels.map((label) => `<span class="combat-stat__defense-chip combat-stat__defense-chip--resistance"><small>R</small>${escapeHtml(label)}</span>`).join('')}
            ${immunityLabels.map((label) => `<span class="combat-stat__defense-chip combat-stat__defense-chip--immunity"><small>I</small>${escapeHtml(label)}</span>`).join('')}
            ${resistanceLabels.length || immunityLabels.length ? '' : '<span class="combat-stat__defense-chip">Nessuna</span>'}
          </span>
        </div>
        </div>
      </section>
      <section class="character-sheet-section character-sheet-section--vitals" aria-labelledby="character-vitals-title">
        <header class="character-sheet-section__header">
          <div><strong id="character-vitals-title">Salute e combattimento</strong><small>Difesa, punti ferita e condizioni attive</small></div>
        </header>
        <div class="hp-panel" data-health-state="${healthState}" aria-label="Statistiche di combattimento, salute ${healthState === 'critical' ? 'critica' : healthState === 'warning' ? 'ridotta' : 'stabile'}">
          <div class="combat-vitals-grid">
          <div class="hp-vitals-card">
            <div class="hp-vitals-card__controls">
              <div class="hp-vitals-card__action-zone hp-vitals-card__action-zone--damage">
                <button class="hp-inline-action hp-inline-action--damage" type="button" data-hp-action="damage" ${canEditCharacter ? '' : 'disabled'} aria-label="Subisci danno"><span aria-hidden="true">−</span><strong>Danno</strong></button>
              </div>
              <div class="hp-vitals-card__life-zone">
                <div class="hp-vitals-card__header">
                  <span class="hp-vitals-card__heading"><span class="hp-vitals-card__icon" aria-hidden="true">♥</span><strong class="hp-bar-label__title">Punti ferita</strong></span>
                  <span class="hp-vitals-card__values"><strong class="hp-bar-label__value">${hpLabel}</strong><span class="hp-bar-label__percent" aria-label="Percentuale vita ${hpPercentLabel}">${hpPercentLabel}</span></span>
                </div>
                <div class="hp-vitals-card__bars">
                  <div class="hp-bar-track" role="meter" aria-label="Punti ferita attuali" aria-valuemin="0" aria-valuemax="${maxHp ?? 0}" aria-valuenow="${currentHp ?? 0}">
                    <div class="hp-bar"><div class="hp-bar__fill" style="width: ${hpPercent}%;"></div></div>
                  </div>
                  ${hasTempHp ? `
                  <div class="hp-vitals-card__temp-label"><span>${tempHpTitle}</span><strong>${tempHpLabel}</strong></div>
                  <div class="hp-bar-track hp-bar-track--temp-secondary" role="meter" aria-label="${tempHpAriaTitle}" aria-valuemin="0" aria-valuemax="${tempHpPool || tempHpValue}" aria-valuenow="${tempHpValue}">
                    <div class="hp-bar hp-bar--temp is-active"><div class="hp-bar__fill hp-bar__fill--temp" style="width: ${tempHpPercent}%;"></div></div>
                  </div>
                  ` : ''}
                </div>
              </div>
              <div class="hp-vitals-card__action-zone hp-vitals-card__action-zone--heal">
                <button class="hp-inline-action hp-inline-action--heal" type="button" data-hp-action="heal" ${canEditCharacter ? '' : 'disabled'} aria-label="Cura punti ferita"><span aria-hidden="true">+</span><strong>Cura</strong></button>
              </div>
            </div>
          </div>
          <div class="combat-vitals-side-stack ${data.wild_shape_enabled ? 'has-wild-shape' : ''}">
            ${data.wild_shape_enabled ? `
            <div class="wild-shape-card ${activeWildShape ? 'is-active' : ''}">
              <button class="wild-shape-card__main" type="button" data-open-wild-shape ${canEditCharacter && (wildShapeForms.length || activeWildShape) ? '' : 'disabled'}>
                <span class="wild-shape-card__icon" aria-hidden="true">♞</span>
                <span class="wild-shape-card__copy"><strong>${activeWildShape ? escapeHtml(activeWildShape.companion.name) : 'Trasformati'}</strong>${activeWildShape ? `<span>PF ${activeWildShape.hpCurrent}/${activeWildShape.hpMax} · ${Math.round(wildShapeHpPercent)}%</span>` : `<span>${wildShapeForms.length} forme disponibili</span>`}</span>
                <span class="wild-shape-card__arrow" aria-hidden="true">›</span>
              </button>
            </div>` : ''}
            <button class="combat-stat combat-stat--hit-dice combat-stat--interactive" type="button" data-roll-hit-dice ${canEditCharacter ? '' : 'disabled'} title="Usa un dado vita" aria-label="Dadi vita disponibili ${formatHitDice(hitDice)}">
              <span class="combat-stat__icon" aria-hidden="true">◆</span>
              <span class="combat-stat__label">Dadi vita</span>
              <strong>${hitDiceRemaining}<small>/${hitDiceMax || '—'}</small></strong>
              <span class="combat-stat__die">${hitDiceType}</span>
            </button>
          </div>
          </div>
          <div class="hp-panel-status-row" aria-label="Stati rapidi del personaggio">
          <button class="combat-status-card status-launch-card status-launch-card--concentration ${hasConcentration ? 'is-active' : ''}" type="button" data-toggle-concentration aria-pressed="${hasConcentration}" ${canEditCharacter ? '' : 'disabled'}>
            <span class="status-launch-card__icon" aria-hidden="true">◉</span>
            <span class="status-launch-card__copy"><span>Concentrazione</span><strong>${hasConcentration ? 'Attiva' : 'Non attiva'}</strong></span>
          </button>
          <button class="combat-status-card status-launch-card status-launch-card--weakness" type="button" data-edit-weakness ${canEditCharacter ? '' : 'disabled'}>
            <span class="status-launch-card__icon" aria-hidden="true">◒</span>
            <span class="status-launch-card__copy">
              <span>Punti indebolimento</span>
              <strong>${weakPoints}<small>/6</small></strong>
              <small>${escapeHtml(currentWeakness?.effect || 'Nessun effetto attivo')}</small>
            </span>
            <span class="status-launch-card__arrow" aria-hidden="true">›</span>
          </button>
          <button class="combat-status-card status-launch-card status-launch-card--conditions" type="button" data-edit-conditions ${canEditCharacter ? '' : 'disabled'}>
            <span class="status-launch-card__icon" aria-hidden="true">✦</span>
            <span class="status-launch-card__copy">
              <span>Condizioni</span>
              <strong>${activeConditions.length || 'Nessuna'}</strong>
              <small>${activeConditions.length ? escapeHtml(activeConditions.map((condition) => condition.label).join(' · ')) : 'Nessuna condizione attiva'}</small>
            </span>
            <span class="status-launch-card__arrow" aria-hidden="true">›</span>
          </button>
          <button class="combat-status-card status-launch-card status-launch-card--death" type="button" data-manage-death-saves ${canEditCharacter ? '' : 'disabled'}>
            <span class="status-launch-card__icon" aria-hidden="true">†</span>
            <span class="status-launch-card__copy">
              <span>TS contro morte</span>
              <strong>${deathSaveSuccesses} ✓ <small>·</small> ${deathSaveFailures} ✕</strong>
              <small>${deathSaveSuccesses >= 3 || deathSaveFailures >= 3 ? 'Esito raggiunto · apri per gestire' : 'Apri, modifica o tira il dado'}</small>
            </span>
            <span class="status-launch-card__arrow" aria-hidden="true">›</span>
          </button>
          </div>
        </div>
      </section>
    </div>
  `;
}




export function buildProficiencyOverview(character, items = [], canEditCharacter = false) {
  const data = character.data || {};
  const proficiencies = data.proficiencies || {};
  const notes = data.proficiency_notes || '';
  const { tools, languages: legacyLanguages } = parseProficiencyNotesSections(notes);
  const languageNotes = data.language_proficiencies || '';
  const explicitLanguages = parseProficiencyNotes(languageNotes);
  const talentNotes = data.talents || '';
  const talents = parseProficiencyNotes(talentNotes);
  const fightingStyles = parseProficiencyNotes(data.fighting_styles || '');
  const combinedLanguages = [...explicitLanguages, ...legacyLanguages];
  const languages = combinedLanguages.reduce((acc, entry) => {
    const cleaned = entry.trim();
    if (!cleaned) return acc;
    const key = cleaned.toLowerCase();
    if (acc.seen.has(key)) return acc;
    acc.seen.add(key);
    acc.values.push(cleaned);
    return acc;
  }, { values: [], seen: new Set() }).values;
  const equipped = equipmentProficiencyList
    .filter((prof) => proficiencies[prof.key])
    .map((prof) => prof.label);
  const weaponMasteries = (Boolean(data.weapon_mastery_enabled) || (Array.isArray(data.weapon_masteries) && data.weapon_masteries.length > 0))
    ? (Array.isArray(data.weapon_masteries) ? data.weapon_masteries : [])
    : [];
  const weaponMasteryTab = weaponMasteries.length > 0 || Boolean(data.weapon_mastery_enabled);
  const configuredCount = equipped.length + weaponMasteries.length + tools.length + languages.length + talents.length + fightingStyles.length;
  return `
    <div class="detail-section proficiency-overview">
      <header class="proficiency-modal__hero">
        <span class="proficiency-modal__hero-icon" aria-hidden="true">✦</span>
        <div><span>Profilo del personaggio</span><strong>Competenze e conoscenze</strong><small>Scegli una sezione per consultare rapidamente ciò che il personaggio sa usare.</small></div>
        <output><strong>${configuredCount}</strong><span>voci</span></output>
      </header>
      <div class="proficiency-tabs" data-proficiency-tabs>
        <div class="tab-bar proficiency-tab-bar" role="tablist" aria-label="Competenze extra">
          <button class="tab-bar__button is-active" type="button" role="tab" aria-selected="true" data-proficiency-tab="equipment">
            <i aria-hidden="true">⚔</i><span>Equipaggiamento</span><small>${equipped.length}</small>
          </button>
          ${weaponMasteryTab ? `<button class="tab-bar__button" type="button" role="tab" aria-selected="false" data-proficiency-tab="weapon-masteries">
            <i aria-hidden="true">◆</i><span>Maestrie armi</span><small>${weaponMasteries.length}</small>
          </button>` : ''}
          <button class="tab-bar__button" type="button" role="tab" aria-selected="false" data-proficiency-tab="tools">
            <i aria-hidden="true">⚒</i><span>Strumenti</span><small>${tools.length}</small>
          </button>
          <button class="tab-bar__button" type="button" role="tab" aria-selected="false" data-proficiency-tab="languages">
            <i aria-hidden="true">文</i><span>Lingue</span><small>${languages.length}</small>
          </button>
          <button class="tab-bar__button" type="button" role="tab" aria-selected="false" data-proficiency-tab="talents">
            <i aria-hidden="true">★</i><span>Talenti</span><small>${talents.length}</small>
          </button>
          <button class="tab-bar__button" type="button" role="tab" aria-selected="false" data-proficiency-tab="fighting-styles">
            <i aria-hidden="true">♜</i><span>Stili di combattimento</span><small>${fightingStyles.length}</small>
          </button>
        </div>
        <div class="detail-card detail-card--text tab-panel proficiency-panel is-active" role="tabpanel" data-proficiency-panel="equipment">
          ${equipped.length
    ? `<div class="tag-row proficiency-chip-list">${equipped.map((label) => `<span class="chip proficiency-chip">${label}</span>`).join('')}</div>`
    : '<p class="muted">Nessuna competenza equipaggiamento.</p>'}
        </div>
        ${weaponMasteryTab ? `<div class="detail-card detail-card--text tab-panel proficiency-panel" role="tabpanel" data-proficiency-panel="weapon-masteries">
          ${weaponMasteries.length
    ? `<div class="weapon-mastery-list">${weaponMasteries.map((key) => `<div class="weapon-mastery-card__body"><strong>${getWeaponMasteryLabel(key)}</strong><small>${getWeaponMasterySummary(key)}</small></div>`).join('')}</div>`
    : '<p class="muted">Nessuna maestria arma selezionata.</p>'}
        </div>` : ''}
        <div class="detail-card detail-card--text tab-panel proficiency-panel" role="tabpanel" data-proficiency-panel="tools">
          ${tools.length
    ? `<div class="tag-row proficiency-chip-list">${tools.map((label) => `<span class="chip proficiency-chip">${label}</span>`).join('')}</div>`
    : '<p class="muted">Aggiungi strumenti nel profilo.</p>'}
        </div>
        <div class="detail-card detail-card--text tab-panel proficiency-panel" role="tabpanel" data-proficiency-panel="languages">
          ${languages.length
    ? `<div class="tag-row proficiency-chip-list">${languages.map((label) => `<span class="chip proficiency-chip">${label}</span>`).join('')}</div>`
    : '<p class="muted">Aggiungi lingue conosciute nel profilo.</p>'}
        </div>
        <div class="detail-card detail-card--text tab-panel proficiency-panel" role="tabpanel" data-proficiency-panel="talents">
          ${talents.length
    ? `<div class="tag-row proficiency-chip-list">${talents.map((label) => `<span class="chip proficiency-chip proficiency-chip--talent">${label}</span>`).join('')}</div>`
    : '<p class="muted">Aggiungi talenti nel profilo.</p>'}
        </div>
        <div class="detail-card detail-card--text tab-panel proficiency-panel" role="tabpanel" data-proficiency-panel="fighting-styles">
          ${fightingStyles.length
    ? `<div class="tag-row proficiency-chip-list">${fightingStyles.map((label) => `<span class="chip proficiency-chip proficiency-chip--fighting-style">${escapeHtml(label)}</span>`).join('')}</div>`
    : '<p class="muted">Nessuno stile di combattimento configurato.</p>'}
        </div>
      </div>
    </div>
  `;
}
