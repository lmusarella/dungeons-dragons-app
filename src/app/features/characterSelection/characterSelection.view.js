import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';

export function buildCharacterSelectionView(characters, activeCharacter) {
  return `
    <section class="auth-screen character-select-view character-select-view--slider">
      ${characters.length ? `
        <div class="character-slider" data-character-slider>
          <button class="character-slider__nav character-slider__nav--prev" type="button" data-slider-prev aria-label="Personaggio precedente">‹</button>
          <div class="character-slider__track" data-slider-track role="listbox" aria-label="I tuoi personaggi" tabindex="0">
            ${characters.map((character) => buildCharacterSlide(character, String(character.id) === String(activeCharacter?.id))).join('')}
          </div>
          <button class="character-slider__nav character-slider__nav--next" type="button" data-slider-next aria-label="Personaggio successivo">›</button>
        </div>
        <div class="character-slider__footer">
          <div class="character-slider__dots" data-slider-dots>${characters.map((character) => `<button type="button" data-slider-dot="${escapeHtml(character.id)}" aria-label="Vai a ${escapeHtml(character.name)}"></button>`).join('')}</div>
          <p class="character-slider__status" data-slider-status aria-live="polite"></p>
        </div>` : `
        <div class="character-select-empty">
          <span aria-hidden="true">◇</span>
          <div><strong>Nessun personaggio</strong><small>Usa i tasti in basso per creare il tuo primo personaggio.</small></div>
        </div>`}
    </section>`;
}

function buildCharacterSlide(character, isActive) {
  const data = character.data || {};
  const name = escapeHtml(character.name);
  const avatarUrl = sanitizeImageUrl(data.avatar_url);
  const classLabel = data.class_name || data.class_archetype || data.archetype;
  const meta = [data.level ? `Livello ${data.level}` : null, classLabel, data.race].filter(Boolean);
  return `
    <article class="character-slide ${isActive ? 'is-active' : ''}" role="option" aria-selected="false" data-character-slide="${escapeHtml(character.id)}" data-character-name="${name}">
      <div class="character-slide__portrait">
        ${avatarUrl ? `<img src="${avatarUrl}" alt="Ritratto di ${name}" draggable="false" />` : `<span aria-hidden="true">${escapeHtml(getInitials(character.name))}</span>`}
        ${isActive ? '<em class="character-slide__badge">In uso</em>' : ''}
      </div>
      <div class="character-slide__info">
        <h2>${name}</h2>
        <div class="character-slide__tags">${meta.length ? meta.map((item) => `<span>${escapeHtml(item)}</span>`).join('') : '<span>Dettagli non specificati</span>'}</div>
      </div>
    </article>`;
}

function getInitials(name = '') {
  const parts = String(name ?? '').split(' ').filter(Boolean);
  if (!parts.length) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
