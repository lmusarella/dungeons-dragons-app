import { createToast, openFormModal } from '../../../../shared/ui/components.js';
import { saveCharacterData } from '../../displayCharacter/characterPersistence.controller.js';
import { conditionList, damageTypeList, weaknessLevelList } from '../../../../shared/constants/character.js';
import { escapeHtml, sanitizeImageUrl } from '../../../../shared/utils/html.js';

export function openBackgroundModal(character) {
  if (!character) return;
  const data = character.data || {};
  const description = data.description || 'Nessuna storia del personaggio ancora disponibile.';
  const backgroundName = data.background || 'Background non specificato';
  const textItems = (value) => Array.isArray(value)
    ? value.map((entry) => typeof entry === 'string' ? entry : (entry?.name || entry?.label || '')).filter(Boolean)
    : String(value || '').split(/[,;\n]+/).map((entry) => entry.trim()).filter(Boolean);
  const skillLabels = Object.entries(data.skills || {}).filter(([, enabled]) => enabled).map(([key]) => key.replaceAll('_', ' '));
  const proficiencyItems = [...new Set([
    ...skillLabels,
    ...textItems(data.proficiency_notes),
    ...textItems(data.language_proficiencies)
  ])];
  const talentItems = [...new Set([
    ...textItems(data.feats),
    ...textItems(data.talents)
  ])];
  const fightingStyleItems = [...new Set(textItems(data.fighting_styles))];
  const content = document.createElement('div');
  content.className = 'background-modal';

  const hero = document.createElement('div');
  hero.className = 'background-modal-hero';
  hero.innerHTML = `
    <span class="background-modal-hero__eyebrow">Storia del personaggio</span>
    <strong>${escapeHtml(character.name || 'Background')}</strong>
    <span class="background-modal-hero__background">${escapeHtml(backgroundName)}</span>
  `;

  const chips = (items, empty) => items.length
    ? `<div class="background-shortcut__chips">${items.map((item) => `<span>${escapeHtml(item)}</span>`).join('')}</div>`
    : `<p class="background-shortcut__empty">${escapeHtml(empty)}</p>`;
  const details = document.createElement('div');
  details.className = 'background-shortcut';
  details.innerHTML = `
    <section class="background-shortcut__story">
      <header><span aria-hidden="true">❦</span><div><small>Storia</small><h3>Origini di ${escapeHtml(character.name || 'personaggio')}</h3></div></header>
      <p>${escapeHtml(description)}</p>
    </section>
    <div class="background-shortcut__grid">
      <section><header><span aria-hidden="true">◆</span><div><small>Background</small><h3>${escapeHtml(backgroundName)}</h3></div></header>${chips(textItems(data.background_traits), 'Nessun tratto del background indicato.')}</section>
      <section><header><span aria-hidden="true">✓</span><div><small>Competenze e lingue</small><h3>Preparazione</h3></div></header>${chips(proficiencyItems, 'Nessuna competenza extra indicata.')}</section>
      <section><header><span aria-hidden="true">✦</span><div><small>Talenti</small><h3>Capacità distintive</h3></div></header>${chips(talentItems, 'Nessun talento indicato.')}</section>
      ${fightingStyleItems.length ? `<section><header><span aria-hidden="true">⚔</span><div><small>Stili di combattimento</small><h3>Specializzazione marziale</h3></div></header>${chips(fightingStyleItems, '')}</section>` : ''}
    </div>`;

  content.appendChild(hero);
  content.appendChild(details);

  const dialog = document.createElement('dialog');
  dialog.className = 'modal-card modal-card--wide modal-card--scrollable modal-card--shortcut-size modal-card--background sheet-detail ui-modal ui-modal--lg';
  dialog.setAttribute('aria-label', `Storia di ${character.name || 'personaggio'}`);
  dialog.innerHTML = `
    <header class="modal-header ui-modal__header">
      <div class="sheet-modal-navigation"></div>
      <h2 class="modal-title ui-modal__title">${escapeHtml(`Storia di ${character.name || 'personaggio'}`)}</h2>
      <div class="sheet-modal-actions"></div>
      <button class="sheet-detail-x" type="button" data-close-background-shortcut aria-label="Chiudi la shortcut" title="Chiudi tutto">×</button>
    </header>
    <div class="modal-body ui-modal__body"></div>
    <footer class="modal-footer sheet-view-footer ui-modal__footer">
      <button class="cb__ghost sheet-detail-close ui-button" type="button" data-close-background-shortcut>Chiudi</button>
    </footer>`;
  dialog.querySelector('.modal-body')?.append(content);
  const close = () => dialog.open && dialog.close();
  dialog.querySelectorAll('[data-close-background-shortcut]').forEach((button) => button.addEventListener('click', close));
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

export async function openConditionsModal(character) {
  if (!character) return null;
  const data = character.data || {};
  const current = Array.isArray(data.conditions)
    ? data.conditions
    : (data.condition ? [data.condition] : []);
  const content = document.createElement('div');
  content.className = 'condition-modal';

  const list = document.createElement('div');
  list.className = 'condition-modal__list';
  conditionList.forEach((condition) => {
    const label = document.createElement('label');
    const isChecked = current.includes(condition.key);
    label.className = `condition-modal__item${isChecked ? ' is-selected' : ''}`;
    label.innerHTML = `
      <input class="condition-modal__input" type="checkbox" name="conditions" value="${condition.key}" ${isChecked ? 'checked' : ''} />
      <span class="condition-modal__icon" aria-hidden="true">◆</span>
      <span class="condition-modal__item-label"><strong>${condition.label}</strong><small>${condition.effect}</small></span>
      <span class="condition-modal__check" aria-hidden="true">✓</span>
    `;
    const checkbox = label.querySelector('input[type="checkbox"]');
    checkbox?.addEventListener('change', () => {
      label.classList.toggle('is-selected', checkbox.checked);
    });
    list.appendChild(label);
  });
  content.appendChild(list);

  return openFormModal({
    title: 'Condizioni',
    submitLabel: 'Applica',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--wide', 'modal-card--status-editor']
  });
}

export async function openWeaknessModal(character) {
  if (!character) return null;
  const current = Math.max(0, Math.min(6, Number(character.data?.hp?.weak_points) || 0));
  const content = document.createElement('div');
  content.className = 'weakness-modal';
  content.innerHTML = `
    <div class="weakness-modal__intro">
      <span aria-hidden="true">◒</span>
      <div><strong>Livello di indebolimento</strong><small>Seleziona il livello attuale. Gli effetti sono cumulativi.</small></div>
    </div>
    <div class="weakness-modal__list" role="radiogroup" aria-label="Livello di indebolimento">
      ${weaknessLevelList.map((level) => `
        <label class="weakness-modal__item ${current === level.value ? 'is-selected' : ''}">
          <input type="radio" name="weakness_level" value="${level.value}" ${current === level.value ? 'checked' : ''} />
          <span class="weakness-modal__level">${level.value || '—'}</span>
          <span class="weakness-modal__copy"><strong>${level.label}</strong><small>${level.effect}</small></span>
          <span class="weakness-modal__check" aria-hidden="true">✓</span>
        </label>
      `).join('')}
    </div>`;
  content.querySelectorAll('input[name="weakness_level"]').forEach((input) => {
    input.addEventListener('change', () => {
      content.querySelectorAll('.weakness-modal__item').forEach((item) => item.classList.toggle('is-selected', item.contains(input)));
    });
  });
  return openFormModal({
    title: `Indebolimento di ${character.name || 'personaggio'}`,
    submitLabel: 'Applica',
    cancelLabel: 'Annulla',
    content,
    cardClass: ['modal-card--wide', 'modal-card--status-editor']
  });
}

function readAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result || '')));
    reader.addEventListener('error', () => reject(new Error('Impossibile leggere il file selezionato.')));
    reader.readAsDataURL(file);
  });
}

function loadAvatarImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', () => reject(new Error('Il file selezionato non è un’immagine valida.')));
    image.src = source;
  });
}

async function prepareAvatarImage(file) {
  if (!/^image\/(?:png|jpe?g|gif|webp)$/i.test(file?.type || '')) {
    throw new Error('Scegli un’immagine PNG, JPG, GIF o WebP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('L’immagine non può superare 10 MB.');
  }
  const source = await readAvatarFile(file);
  const image = await loadAvatarImage(source);
  const longestSide = Math.max(image.naturalWidth, image.naturalHeight, 1);
  const scale = Math.min(1, 900 / longestSide);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Impossibile elaborare l’immagine su questo dispositivo.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.82);
}

async function openAvatarUploadModal(subject, onSave) {
  const currentAvatarValue = String(subject?.data?.avatar_url || '').trim();
  const currentAvatar = sanitizeImageUrl(currentAvatarValue) ? currentAvatarValue : '';
  let selectedAvatar = currentAvatar || null;
  const content = document.createElement('div');
  content.className = 'avatar-upload';
  const preview = document.createElement('div');
  preview.className = 'avatar-upload__preview';
  const renderPreview = () => {
    preview.innerHTML = '';
    if (selectedAvatar) {
      const image = document.createElement('img');
      image.src = selectedAvatar;
      image.alt = `Anteprima ritratto di ${subject?.name || 'personaggio'}`;
      preview.appendChild(image);
      return;
    }
    const empty = document.createElement('span');
    empty.className = 'avatar-upload__empty';
    empty.innerHTML = '<strong>+</strong><small>Nessun ritratto</small>';
    preview.appendChild(empty);
  };
  renderPreview();
  const controls = document.createElement('div');
  controls.className = 'avatar-upload__controls';
  controls.innerHTML = `
    <label class="avatar-upload__picker">
      <span>Scegli un’immagine dal dispositivo</span>
      <input type="file" name="avatar_image" accept="image/png,image/jpeg,image/gif,image/webp" />
      <small>PNG, JPG, GIF o WebP · massimo 10 MB. L’immagine viene ottimizzata prima del salvataggio.</small>
    </label>
    <button class="secondary avatar-upload__remove" type="button" data-remove-avatar ${currentAvatar ? '' : 'hidden'}>Rimuovi immagine</button>
  `;
  content.append(preview, controls);
  let processing = false;
  const formData = await openFormModal({
    title: 'Immagine del personaggio',
    content,
    submitLabel: 'Salva immagine',
    cardClass: 'modal-card--avatar-upload',
    onOpen: ({ modal }) => {
      const input = content.querySelector('input[type="file"]');
      const removeButton = content.querySelector('[data-remove-avatar]');
      const submitButton = modal.querySelector('[data-form-submit]');
      const handleSelection = async () => {
        const file = input.files?.[0];
        if (!file) return;
        processing = true;
        if (submitButton) submitButton.disabled = true;
        try {
          selectedAvatar = await prepareAvatarImage(file);
          removeButton.hidden = false;
          renderPreview();
        } catch (error) {
          input.value = '';
          createToast(error.message || 'Impossibile elaborare l’immagine', 'error');
        } finally {
          processing = false;
          if (submitButton) submitButton.disabled = false;
        }
      };
      const handleRemove = () => {
        selectedAvatar = null;
        input.value = '';
        removeButton.hidden = true;
        renderPreview();
      };
      input.addEventListener('change', handleSelection);
      removeButton.addEventListener('click', handleRemove);
      return () => {
        input.removeEventListener('change', handleSelection);
        removeButton.removeEventListener('click', handleRemove);
      };
    }
  });
  if (!formData || processing) return;
  await saveCharacterData(subject, {
    ...(subject.data || {}),
    avatar_url: selectedAvatar
  }, selectedAvatar ? 'Immagine del personaggio aggiornata' : 'Immagine del personaggio rimossa', onSave);
}

export function openAvatarModal(subject, onSave = null) {
  if (typeof onSave === 'function' && subject?.data) {
    return openAvatarUploadModal(subject, onSave);
  }
  const avatarUrl = subject?.data?.avatar_url || subject?.stat_block?.image_url;
  if (!avatarUrl) return;
  const subjectName = subject?.name || 'soggetto';
  const existing = document.querySelector('.avatar-preview');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'avatar-preview';
  overlay.tabIndex = 0;
  overlay.innerHTML = `
    <img class="avatar-preview__image" src="${avatarUrl}" alt="Foto di ${subjectName}" />
  `;
  const close = () => {
    overlay.remove();
  };
  overlay.addEventListener('click', close);
  overlay.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  document.body.appendChild(overlay);
  overlay.focus();
}

export function parseDamageDefensesForm(formData) {
  return {
    resistances: damageTypeList.filter((type) => formData.has(`damage_resistance_${type.key}`)).map((type) => type.key),
    immunities: damageTypeList.filter((type) => formData.has(`damage_immunity_${type.key}`)).map((type) => type.key)
  };
}
