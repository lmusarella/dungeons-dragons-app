import { getState } from '../../../../../core/state/state.js';
import {
  createToast, openConfirmModal, openFormModal
} from '../../../../../shared/ui/components.js';
import { saveCharacterData } from '../../../displayCharacter/characterPersistence.controller.js';
import { sortSpellsByLevel } from '../../../../../shared/utils/character.js';
import {
  assignSharedSpellToCharacter, fetchCharacterSpells, removeCharacterSpell,
  searchSharedSpells, updateCharacterSpellAssignment
} from '../../../services/spellbook.repository.js';
import {
  dedupeCharacterSpells, getCharacterMaxSpellLevel, getCharacterRulesVersion,
  getCharacterSpellLimits, inferCharacterCasterClasses, mapSharedSpellForPreparation, normalizeSpellPreparationState
} from '../preparation.js';
import { escapeHtml } from '../../../../../shared/utils/html.js';
import { showShortcutLoader } from '../../shared/shortcutUi.js';

import { openSpellDrawer } from '../drawer/drawer.controller.js';
import { openSpellQuickDetailModal } from '../quickDetail/quickDetail.controller.js';

export function openPreparedSpellsModal(character, onSave) {
  return openPreparedSpellsModalAsync(character, onSave);
}

async function openPreparedSpellsModalAsync(character, onSave) {
  if (!character) return;
  const data = character.data || {};
  const spellcasting = data.spellcasting || {};
  const { preparedLimit } = getCharacterSpellLimits(character);
  if (!data.is_spellcaster && !spellcasting.can_prepare) return;
  if (!spellcasting.can_prepare) {
    createToast('Questo personaggio non usa la preparazione degli incantesimi', 'info');
    return;
  }
  const characterSpells = dedupeCharacterSpells(Array.isArray(data.spells) ? data.spells : []);
  const casterClasses = inferCharacterCasterClasses(character);
  const maximumSpellLevel = getCharacterMaxSpellLevel(character);
  const rulesVersion = getCharacterRulesVersion(character);
  if (!casterClasses.length) {
    createToast('Configura almeno una lista di classe nella scheda del personaggio', 'info');
    return;
  }
  if (maximumSpellLevel < 1) {
    createToast('Configura gli slot incantesimo prima di preparare il grimorio', 'info');
    return;
  }
  const content = document.createElement('div');
  content.className = 'prepared-spells-modal';
  let modalActive = true;
  let loadingHost = null;
  let submitButton = null;
  let stopPreparationLoading = null;
  const preparationView = openFormModal({
    title: character.name ? `Prepara gli incantesimi di ${character.name}` : 'Prepara gli incantesimi',
    submitLabel: 'Salva preparazione',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--form', 'modal-card--prepared-spells'],
    onOpen: ({ modal, fieldsEl }) => {
      loadingHost = fieldsEl;
      submitButton = modal?.querySelector('[data-form-submit], .sheet-view-footer button[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      return () => {
        modalActive = false;
        stopPreparationLoading?.();
        stopPreparationLoading = null;
      };
    }
  });
  const nextPaint = window.requestAnimationFrame
    ? (callback) => window.requestAnimationFrame(callback)
    : (callback) => window.setTimeout(callback, 0);
  await new Promise((resolve) => nextPaint(() => nextPaint(resolve)));
  if (!modalActive) return;
  stopPreparationLoading = showShortcutLoader(loadingHost || content, 'Caricamento grimorio');
  let catalogSpells = [];

  try {
    const catalogRows = [];
    for (let level = 1; level <= maximumSpellLevel; level += 1) {
      let page = 1;
      let result;
      do {
        result = await searchSharedSpells({
          casterClasses,
          rulesVersion,
          level,
          page,
          pageSize: 50
        });
        catalogRows.push(...result.items);
        page += 1;
      } while (result.page * result.pageSize < result.total);
    }
    catalogSpells = catalogRows
      .filter((entry) => String(entry.rules_version || '2014') === rulesVersion)
      .map(mapSharedSpellForPreparation)
      .filter(Boolean);
  } catch (error) {
    stopPreparationLoading?.();
    stopPreparationLoading = null;
    content.innerHTML = '<div class="prepared-spells-modal__empty"><strong>Archivio non disponibile</strong><small>Chiudi la finestra e riprova tra qualche istante.</small></div>';
    createToast('Non riesco a caricare l’archivio centrale degli incantesimi', 'error');
    return;
  }
  if (!modalActive) return;

  const catalogSharedIds = new Set(catalogSpells.map((entry) => String(entry.shared_spell_id)));
  const associatedSharedSpells = characterSpells
    .filter((entry) => entry.shared_spell_id && (
      catalogSharedIds.has(String(entry.shared_spell_id)) || ['prepared', 'always'].includes(entry.prep_state)
    ))
    .map((entry) => ({ ...entry, preparation_origin: 'archive' }));
  const archiveSpells = dedupeCharacterSpells([
    ...associatedSharedSpells,
    ...catalogSpells.map((entry) => ({ ...entry, preparation_origin: 'archive' }))
  ]);
  const customPreparedSpells = dedupeCharacterSpells(characterSpells
    .filter((entry) => !entry.shared_spell_id && Number(entry.level) > 0 && ['prepared', 'always'].includes(entry.prep_state))
    .map((entry) => ({ ...entry, preparation_origin: 'custom' })));
  const spells = sortSpellsByLevel(dedupeCharacterSpells([...archiveSpells, ...customPreparedSpells]));
  const selectable = spells.filter((entry) => Number(entry.level) > 0 && entry.prep_state !== 'always');
  const prepareableIds = new Set(selectable.filter(() => spellcasting.can_prepare).map(entry => entry.id));

  const deletedIds = new Set();
  const preparedIds = new Set(
    selectable
      .filter((entry) => prepareableIds.has(entry.id) && entry.prep_state === 'prepared')
      .map((entry) => entry.id)
  );
  const levelOrder = Array.from(new Set(selectable.map((entry) => Math.max(0, Number(entry.level) || 0))))
    .sort((a, b) => a - b);
  let activeLevel = '';

  const getLevelLabel = (level) => `${level}° livello`;

  content.innerHTML = `
    <div class="prepared-spells-modal__workspace">
      <div class="prepared-spells-modal__sticky-filters">
      <div class="prepared-spells-modal__list-context">
        <span>Liste disponibili</span>
        <strong>${casterClasses.length ? casterClasses.map((entry) => entry.charAt(0).toUpperCase() + entry.slice(1)).join(' + ') : 'Solo incantesimi associati'}</strong>
        ${maximumSpellLevel ? `<small>Fino al ${maximumSpellLevel}° livello · Regole ${rulesVersion}</small>` : ''}
      </div>
      <aside class="prepared-spells-modal__level-rail" aria-label="Filtra per livello">
        <div class="prepared-spells-modal__rail-heading">
          <strong>Livelli</strong>
          <small>Scegli una sezione</small>
        </div>
        <div class="prepared-spells-modal__levels" role="tablist" aria-label="Livelli incantesimo">
          ${levelOrder.map((level) => {
    return `
              <button class="prepared-spells-modal__level" type="button" data-prepared-level="${level}" aria-pressed="false">
                <span><strong>${getLevelLabel(level)}</strong></span>
              </button>
            `;
  }).join('')}
        </div>
      </aside>
      <output class="prepared-spells-modal__visible-count" data-prepared-visible-count aria-live="polite">
        <span><strong data-prepared-visible-total>0</strong><small data-prepared-visible-label>visibili</small></span>
        <span class="is-prepared"><strong data-prepared-current-total>0</strong><small data-prepared-current-label>preparati</small></span>
        <span><strong data-prepared-pending-total>0</strong><small>da preparare</small></span>
      </output>
      </div>
      <section class="prepared-spells-modal__catalog" aria-label="Incantesimi preparabili">
        <div class="prepared-spells-modal__list" data-prepared-list>
          ${selectable.map((entry) => {
    const level = Math.max(0, Number(entry.level) || 0);
    const isPrepared = preparedIds.has(entry.id);
    const isLocked = !prepareableIds.has(entry.id);
    return `
              <article
                class="prepared-spells-modal__spell play-card play-card--spell ${isPrepared ? 'is-prepared' : ''}"
                data-prepared-item="${entry.id}"
                data-prepared-item-level="${level}"
                ${isLocked ? 'data-preparation-locked' : ''}
              >
                <button class="play-card__surface prepared-spells-modal__detail-surface" type="button" data-prepared-quick-detail="${entry.id}" aria-label="Apri la scheda di ${escapeHtml(entry.name)}">
                  <header class="play-card__header prepared-spells-modal__spell-heading">
                    <span class="play-card__eyebrow">${getLevelLabel(level)}${entry.concentration ? ' · Concentrazione' : ''}${entry.is_ritual ? ' · Rituale' : ''}</span>
                    <h3 class="play-card__title prepared-spells-modal__toggle-name">${escapeHtml(entry.name)}</h3>
                    <span class="prepared-spells-modal__origin prepared-spells-modal__origin--${entry.preparation_origin === 'custom' ? 'custom' : 'archive'}">${entry.preparation_origin === 'custom' ? 'Personalizzato' : 'Archivio'}</span>
                  </header>
                  <span class="prepared-spells-modal__open-arrow" aria-hidden="true">›</span>
                </button>
                <footer class="play-card__footer prepared-spells-modal__card-actions">
                  <button class="play-card__button prepared-spells-modal__toggle ${isPrepared ? 'is-active' : ''}" type="button" data-prepared-toggle="${entry.id}" ${isLocked ? 'disabled' : ''} aria-pressed="${isPrepared}">
                    <span class="prepared-spells-modal__check" aria-hidden="true">✓</span>
                    <span>${isPrepared ? 'Preparato' : 'Da preparare'}</span>
                  </button>
                  ${entry.catalog_only ? '' : `<button class="play-card__button icon-button icon-button--danger prepared-spells-modal__delete" type="button" data-prepared-delete="${entry.id}" aria-label="Elimina ${escapeHtml(entry.name)} dalla scheda" title="Elimina dalla scheda">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5"></path></svg>
                  </button>`}
                </footer>
              </article>
            `;
  }).join('')}
          <div class="prepared-spells-modal__empty" data-prepared-empty hidden>
            <span aria-hidden="true">✦</span>
            <strong>Nessun incantesimo per questo livello</strong>
            <small>Scegli un altro livello del grimorio.</small>
          </div>
        </div>
      </section>
    </div>
  `;

  const syncPreparedState = () => {
    const limitReached = preparedLimit !== null && preparedIds.size >= preparedLimit;
    content.querySelectorAll('[data-prepared-toggle]').forEach((button) => {
      const spellId = button.dataset.preparedToggle;
      if (!spellId) return;
      const isPrepared = preparedIds.has(spellId);
      button.classList.toggle('is-active', isPrepared);
      button.setAttribute('aria-pressed', String(isPrepared));
      const item = button.closest('[data-prepared-item]');
      const canPrepareEntry = prepareableIds.has(spellId);
      button.disabled = !canPrepareEntry || (!isPrepared && limitReached);
      button.classList.toggle('is-limit-locked', canPrepareEntry && !isPrepared && limitReached);
      item?.classList.toggle('is-prepared', isPrepared);
      const spellName = item?.querySelector('.prepared-spells-modal__toggle-name')?.textContent || 'incantesimo';
      if (canPrepareEntry) {
        button.setAttribute('aria-label', `${isPrepared ? 'Rimuovi dalla preparazione' : 'Prepara'} ${spellName}`);
        const label = button.querySelector('span:last-child');
        if (label) label.textContent = isPrepared ? 'Preparato' : 'Da preparare';
      }
    });
  };

  const applyFilters = () => {
    let visibleCount = 0;
    content.querySelectorAll('[data-prepared-item]').forEach((item) => {
      const spellId = item.dataset.preparedItem;
      const matchesLevel = !activeLevel || item.dataset.preparedItemLevel === activeLevel;
      const isVisible = !deletedIds.has(spellId) && matchesLevel;
      item.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    const emptyState = content.querySelector('[data-prepared-empty]');
    if (emptyState) emptyState.hidden = visibleCount > 0;
    const currentSpellIds = selectable
      .map((entry) => entry.id)
      .filter((spellId) => !deletedIds.has(spellId));
    const preparedCount = currentSpellIds.filter((spellId) => preparedIds.has(spellId)).length;
    const pendingCount = Math.max(0, currentSpellIds.length - preparedCount);
    const visibleTotal = content.querySelector('[data-prepared-visible-total]');
    const preparedTotal = content.querySelector('[data-prepared-current-total]');
    const pendingTotal = content.querySelector('[data-prepared-pending-total]');
    const visibleCounter = content.querySelector('[data-prepared-visible-count]');
    if (visibleTotal) visibleTotal.textContent = String(visibleCount);
    if (preparedTotal) preparedTotal.textContent = preparedLimit === null ? String(preparedCount) : `${preparedCount}/${preparedLimit}`;
    if (pendingTotal) pendingTotal.textContent = String(pendingCount);
    const visibleLabel = content.querySelector('[data-prepared-visible-label]');
    const preparedLabel = content.querySelector('[data-prepared-current-label]');
    if (visibleLabel) visibleLabel.textContent = visibleCount === 1 ? 'visibile' : 'visibili';
    if (preparedLabel) preparedLabel.textContent = preparedCount === 1 ? 'preparato' : 'preparati';
    visibleCounter?.setAttribute(
      'aria-label',
      `${visibleCount} ${visibleCount === 1 ? 'incantesimo visibile' : 'incantesimi visibili'}, ${preparedCount} ${preparedCount === 1 ? 'preparato' : 'preparati'}, ${pendingCount} da preparare`
    );
  };

  const markSpellForDeletion = async (spell) => {
    if (!spell) return;
    const spellId = spell.id;
    const shouldDelete = await openConfirmModal({
      title: 'Elimina incantesimo',
      message: `Vuoi rimuovere "${spell.name}" dalla scheda? L'eliminazione sarà applicata quando salverai la preparazione.`,
      confirmLabel: 'Elimina dalla scheda'
    });
    if (!shouldDelete) return;
    deletedIds.add(spellId);
    preparedIds.delete(spellId);
    syncPreparedState();
    applyFilters();
  };

  content.querySelectorAll('[data-prepared-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const spellId = button.dataset.preparedToggle;
      if (!spellId) return;
      if (preparedIds.has(spellId)) preparedIds.delete(spellId);
      else {
        if (preparedLimit !== null && preparedIds.size >= preparedLimit) {
          createToast(`Hai raggiunto il limite di ${preparedLimit} incantesimi preparabili`, 'error');
          return;
        }
        preparedIds.add(spellId);
      }
      syncPreparedState();
      applyFilters();
    });
  });

  content.querySelectorAll('[data-prepared-delete]').forEach((button) => {
    button.addEventListener('click', async () => {
      const spellId = button.dataset.preparedDelete;
      const spell = selectable.find((entry) => entry.id === spellId);
      await markSpellForDeletion(spell);
    });
  });

  content.querySelectorAll('[data-prepared-quick-detail]').forEach((button) => {
    button.addEventListener('click', () => {
      const spellId = button.dataset.preparedQuickDetail;
      if (!spellId) return;
      const spell = selectable.find((entry) => entry.id === spellId);
      if (spell) openSpellQuickDetailModal(null, spell, null, spell.catalog_only ? {} : {
        onEdit: () => openSpellDrawer(character, (updatedSpell) => {
          if (!updatedSpell) return;
          Object.assign(spell, updatedSpell);
          const item = content.querySelector(`[data-prepared-item="${spell.id}"]`);
          const name = item?.querySelector('.prepared-spells-modal__toggle-name');
          if (name) name.textContent = spell.name;
        }, spell),
        onDelete: () => markSpellForDeletion(spell)
      });
    });
  });

  content.querySelectorAll('[data-prepared-level]').forEach((button) => {
    button.addEventListener('click', () => {
      const selectedLevel = button.dataset.preparedLevel || '';
      activeLevel = activeLevel === selectedLevel ? '' : selectedLevel;
      content.querySelectorAll('[data-prepared-level]').forEach((entry) => {
        const isActive = entry.dataset.preparedLevel === activeLevel;
        entry.classList.toggle('is-active', isActive);
        entry.setAttribute('aria-pressed', String(isActive));
      });
      applyFilters();
    });
  });

  syncPreparedState();
  applyFilters();
  stopPreparationLoading?.();
  stopPreparationLoading = null;
  if (submitButton) submitButton.disabled = false;
  void preparationView.then(async (formData) => {
    if (!formData) return;
    if (preparedLimit !== null && preparedIds.size > preparedLimit) {
      createToast(`Riduci gli incantesimi preparati a ${preparedLimit} prima di salvare`, 'error');
      return;
    }
    let linkedRows = [];
    let associationReadError = null;
    try {
      linkedRows = await fetchCharacterSpells(character.id);
    } catch (error) {
      associationReadError = error;
      console.error('Associazioni incantesimo legacy non leggibili', error);
    }
    const retainedSpells = spells
      .filter((entry) => !deletedIds.has(entry.id))
      .filter((entry) => entry.shared_spell_id && (
        entry.prep_state === 'always' || preparedIds.has(entry.id)
      ));
    const retainedSharedIds = new Set(retainedSpells.map((entry) => String(entry.shared_spell_id)));
    const seenLinkedIds = new Set();
    const linksToRemove = linkedRows.filter((row) => {
      if (!row.shared_spell_id) return false;
      const sharedId = String(row.shared_spell_id);
      const duplicate = seenLinkedIds.has(sharedId);
      seenLinkedIds.add(sharedId);
      return duplicate || !retainedSharedIds.has(sharedId);
    });
    const existingSharedIds = new Set(linkedRows
      .filter((row) => row.shared_spell_id)
      .map((row) => String(row.shared_spell_id)));
    const associationUserId = character.user_id || getState().user?.id;
    const associationOperations = [
      ...linksToRemove.map((row) => removeCharacterSpell(row.id)),
      ...retainedSpells
        .filter((entry) => existingSharedIds.has(String(entry.shared_spell_id)))
        .map((entry) => updateCharacterSpellAssignment(character.id, entry.shared_spell_id, {
          prep_state: entry.prep_state === 'always' ? 'always_prepared' : 'prepared'
        })),
      ...retainedSpells
        .filter((entry) => associationUserId && !existingSharedIds.has(String(entry.shared_spell_id)))
        .map((entry) => assignSharedSpellToCharacter({
          user_id: associationUserId,
          character_id: character.id,
          shared_spell_id: entry.shared_spell_id,
          prep_state: entry.prep_state === 'always' ? 'always_prepared' : 'prepared'
        }))
    ];
    const associationResults = await Promise.allSettled(associationOperations);
    const associationFailures = associationResults.filter((result) => result.status === 'rejected');
    associationFailures.forEach((result) => console.error('Associazione incantesimo legacy non sincronizzata', result.reason));
    const hasAssociationWarnings = Boolean(associationReadError) || associationFailures.length > 0;

    const visibleCustomIds = new Set(customPreparedSpells.map((entry) => String(entry.id)));
    const nextCustomSpells = characterSpells
      .filter((entry) => !entry.shared_spell_id)
      .filter((entry) => !deletedIds.has(entry.id))
      .filter((entry) => !visibleCustomIds.has(String(entry.id)) || entry.prep_state === 'always' || preparedIds.has(entry.id))
      .map((entry) => ({ ...entry, prep_state: normalizeSpellPreparationState(entry.prep_state) }));
    const preservedCantrips = characterSpells.filter((entry) => entry.shared_spell_id && Number(entry.level) === 0);
    const nextSpells = dedupeCharacterSpells([...preservedCantrips, ...nextCustomSpells, ...retainedSpells
      .map((entry) => {
        const cleanEntry = { ...entry };
        delete cleanEntry.catalog_only;
        delete cleanEntry.preparation_origin;
        if (entry.prep_state === 'always') return cleanEntry;
        return {
          ...cleanEntry,
          prep_state: 'prepared'
        };
      })]);
    const nextData = {
      ...character.data,
      spells: nextSpells,
      spell_preparation_synced: true
    };
    const message = hasAssociationWarnings
      ? 'Preparazione salvata; alcune associazioni legacy saranno ignorate'
      : 'Preparazione sincronizzata con il personaggio';
    await saveCharacterData(character, nextData, message, onSave);
  });
}
