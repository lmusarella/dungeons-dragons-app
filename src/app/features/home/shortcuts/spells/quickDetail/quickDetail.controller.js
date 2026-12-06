import {
  buildSelect, createToast, openFormModal
} from '../../../../../shared/ui/components.js';
import { consumeSpellSlot } from '../data.js';
import { openDiceOverlay } from '../../../../../shared/dice-roller/overlay/dice.js';
import { getCastableSpellSlotLevels } from '../../../../../shared/utils/character.js';
import { buildSpellDamageOverlayConfig, normalizeSpellSchool } from '../spells.model.js';
import { attachUnifiedDetailActions } from '../../../../../shared/modal/detailManagement.js';
import { hasUsableDetailImage } from '../../../../../shared/modal/modalForm.js';
import { escapeHtml, renderSimpleMarkup, sanitizeExternalUrl } from '../../../../../shared/utils/html.js';

function openSpellDamageOverlay(character, spell, castLevel = null) {
  const overlayConfig = buildSpellDamageOverlayConfig(spell, castLevel);
  if (!overlayConfig) return;
  openDiceOverlay({
    keepOpen: true,
    title: overlayConfig.title,
    mode: 'generic',
    notation: overlayConfig.notation,
    modifier: overlayConfig.modifier,
    rollType: 'DMG',
    characterId: character?.id,
    historyLabel: spell?.name || null
  });
}

function getCastSlotOptions(character, spell) {
  return getCastableSpellSlotLevels(character?.data?.spellcasting?.slots, spell?.level)
    .map((entry) => ({
      value: String(entry.level),
      label: `${entry.level}° livello (${entry.available} slot)`
    }));
}

async function chooseCastSlotLevel(character, spell) {
  const level = Math.max(1, Number(spell?.level) || 1);
  const castSlotOptions = getCastSlotOptions(character, spell);
  if (!castSlotOptions.length) {
    createToast('Slot incantesimo esauriti', 'error');
    return null;
  }
  const hasHigherLevelOption = castSlotOptions.some((option) => Number(option.value) > level);
  if (castSlotOptions.length === 1 && !hasHigherLevelOption) {
    return Math.max(level, Number(castSlotOptions[0].value) || level);
  }
  const field = document.createElement('label');
  field.className = 'field';
  field.innerHTML = '<span>Slot da consumare</span>';
  const castSlotSelect = buildSelect(castSlotOptions, castSlotOptions[0]?.value || String(level));
  castSlotSelect.name = 'cast_slot_level';
  field.appendChild(castSlotSelect);
  const content = document.createElement('div');
  content.className = 'modal-form-grid ui-form-grid';
  content.appendChild(field);
  const formData = await openFormModal({
    title: spell?.name ? `Lancia ${spell.name}` : 'Scegli slot incantesimo',
    submitLabel: 'Conferma',
    cancelLabel: 'Annulla',
    content,
    cardClass: 'modal-card--form'
  });
  if (!formData) return null;
  return Math.max(level, Number(formData.get('cast_slot_level')) || level);
}

export function openSpellQuickDetailModal(character, spell, onRender, { present = openFormModal, onEdit, onDelete, shortcutSize = false } = {}) {
  if (!spell) return;
  const level = Math.max(0, Number(spell.level) || 0);
  const upcastDescription = spell.upcast_description?.trim() || '';
  const rawDescription = spell.description?.trim() || '';
  const description = upcastDescription && rawDescription.endsWith(upcastDescription)
    ? rawDescription.slice(0, -upcastDescription.length).trim()
    : rawDescription;
  const effectDescription = description || 'Nessuna descrizione disponibile.';
  const isCastable = Boolean(character) && level > 0;
  const hasDisplayImage = hasUsableDetailImage(spell.image_url);
  const imageUrl = spell.image_url?.trim() || '';
  const levelLabel = level === 0 ? 'Trucchetto' : `${level}° livello`;
  const schoolLabel = normalizeSpellSchool(spell.school) || 'Scuola non indicata';
  const material = spell.material?.trim() || '';
  const isRitual = Boolean(spell.is_ritual ?? spell.ritual);
  const sourceLabel = spell.source?.trim() || '';
  const sourceUrl = sanitizeExternalUrl(spell.source_url || spell.linkSource || spell.detailUrl);
  const damageNotation = spell.damage_die
    ? `${spell.damage_die}${Number(spell.damage_modifier) ? ` ${Number(spell.damage_modifier) > 0 ? '+' : ''}${Number(spell.damage_modifier)}` : ''}`
    : '';
  const casterClasses = Array.isArray(spell.caster_classes) ? spell.caster_classes.filter(Boolean) : [];

  const content = document.createElement('div');
  content.className = 'spell-quick-detail';
  content.innerHTML = `
    <article class="spell-manual ${hasDisplayImage ? 'spell-manual--illustrated' : ''}">
      <header class="spell-manual__hero">
        ${hasDisplayImage ? `<img class="spell-manual__image" src="${escapeHtml(imageUrl)}" alt="Immagine di ${escapeHtml(spell.name || 'incantesimo')}" />` : '<span class="spell-manual__crest" aria-hidden="true">✦</span>'}
        <div class="spell-manual__heading">
          <span class="spell-manual__kicker">${escapeHtml(levelLabel)} · ${escapeHtml(schoolLabel)}</span>
          <h3>${escapeHtml(spell.name || 'Incantesimo')}</h3>
          ${(spell.concentration || isRitual) ? `<div class="spell-manual__traits">
            ${spell.concentration ? '<span>Concentrazione</span>' : ''}
            ${isRitual ? '<span>Rituale</span>' : ''}
          </div>` : ''}
        </div>
      </header>
      <dl class="spell-manual__facts" aria-label="Regole di lancio">
        <div><dt>Tempo di lancio</dt><dd>${escapeHtml(spell.cast_time?.trim() || '—')}</dd></div>
        <div><dt>Gittata</dt><dd>${escapeHtml(spell.range?.trim() || '—')}</dd></div>
        <div><dt>Componenti</dt><dd>${escapeHtml(spell.components?.trim() || '—')}</dd></div>
        <div><dt>Durata</dt><dd>${escapeHtml(spell.duration?.trim() || '—')}</dd></div>
      </dl>
      ${material ? `
        <aside class="spell-manual__material" aria-label="Componente materiale">
          <span class="spell-manual__material-mark" aria-hidden="true">M</span>
          <div><small>Componente materiale</small><p>${escapeHtml(material)}</p></div>
        </aside>
      ` : ''}
      ${damageNotation ? `
        <section class="spell-manual__damage" aria-label="Danni dell'incantesimo">
          <span class="spell-manual__damage-icon" aria-hidden="true">◆</span>
          <div><small>Danni</small><strong>${escapeHtml(damageNotation)}</strong></div>
          ${spell.upcast_damage_die && !upcastDescription ? `<p><strong>Slot superiori:</strong> +${escapeHtml(spell.upcast_damage_die)}${spell.upcast_start_level ? ` dal ${escapeHtml(spell.upcast_start_level)}° livello` : ''}.</p>` : ''}
        </section>
      ` : ''}
      <section class="spell-manual__body">
        <h4>Effetto</h4>
        <div class="detail-rich-text spell-manual__description">${renderSimpleMarkup(effectDescription)}</div>
      </section>
      ${upcastDescription ? `
        <section class="spell-manual__upcast">
          <span class="spell-manual__upcast-mark" aria-hidden="true">↑</span>
          <div>
            <h4>${level === 0 ? 'Potenziamento del trucchetto' : 'Ai livelli superiori'}</h4>
            <div class="detail-rich-text">${renderSimpleMarkup(upcastDescription)}</div>
          </div>
        </section>
      ` : ''}
      <footer class="spell-manual__reference">
        <span class="spell-manual__classes">${casterClasses.length ? `Classi: ${escapeHtml(casterClasses.join(', '))}` : 'Classi non specificate'}</span>
        <span class="spell-manual__reference-meta">
          ${spell.rules_version ? `<span>Regole ${escapeHtml(spell.rules_version)}</span>` : ''}
          ${sourceLabel ? `<span>${escapeHtml(sourceLabel)}</span>` : ''}
          ${sourceUrl ? `<a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">Apri fonte ↗</a>` : ''}
        </span>
      </footer>
    </article>
  `;

  present({
    title: 'Scheda incantesimo',
    submitLabel: isCastable ? 'Lancia' : 'Chiudi',
    cancelLabel: isCastable ? 'Chiudi' : null,
    content,
    cardClass: ['spell-quick-detail-modal', shortcutSize ? 'modal-card--shortcut-size' : ''],
    showFooter: isCastable,
    onOpen: ({ modal, formEl }) => attachUnifiedDetailActions(modal, formEl, { onEdit, onDelete })
  }).then(async (formData) => {
    if (!formData) return;
    const detailAction = formData.get('detail_action');
    if (detailAction === 'edit' && onEdit) {
      onEdit();
      return;
    }
    if (detailAction === 'delete' && onDelete) {
      await onDelete();
      return;
    }
    if (!isCastable) return;
    const selectedLevel = await chooseCastSlotLevel(character, spell);
    if (!selectedLevel) return;
    const consumed = await consumeSpellSlot(character, selectedLevel, onRender);
    if (!consumed) return;
    openSpellDamageOverlay(character, spell, selectedLevel);
  });
}
