import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';

export function buildCharacterSelectionView(characters, activeCharacter, canCreateCharacter) {
  return `
    <section class="auth-screen character-select-view">
      <div class="character-select-experience">
        <header class="character-select-hero">
          <div class="character-select-hero__copy">
            <span class="character-select-header__eyebrow">Sala degli eroi</span>
            <h1>Scegli il tuo personaggio</h1>
            <p>Riprendi l’avventura da dove l’avevi lasciata.</p>
          </div>
          <div class="character-select-hero__actions">
            <span class="character-select-header__count"><strong>${characters.length}</strong> ${characters.length === 1 ? 'personaggio' : 'personaggi'}</span>
            ${canCreateCharacter ? '<button class="character-select-add" type="button" data-create-character><span aria-hidden="true">＋</span> Nuovo personaggio</button><button class="character-select-add" type="button" data-guided-character><span aria-hidden="true">✦</span> Creazione guidata</button>' : ''}
          </div>
        </header>
        <div class="card character-select-card character-select-card--refined">
          <div class="character-card-grid">
          ${characters.length
    ? characters.map((character) => buildCharacterCard(character, character.id === activeCharacter?.id)).join('')
    : '<div class="character-select-empty"><span aria-hidden="true">◇</span><div><strong>Nessun personaggio</strong><small>Crea il tuo primo personaggio per iniziare l’avventura.</small></div></div>'}
          </div>
        </div>
      </div>
    </section>
  `;
}

function buildCharacterCard(character, isActive) {
  const data = character.data || {};
  const safeName = escapeHtml(character.name);
  const safeAvatarUrl = sanitizeImageUrl(data.avatar_url);
  const avatar = safeAvatarUrl
    ? `<img src="${safeAvatarUrl}" alt="Ritratto di ${safeName}" />`
    : `<span>${escapeHtml(getInitials(character.name))}</span>`;
  const levelLabel = data.level ? `Livello ${data.level}` : null;
  const classLabel = data.class_name || data.class_archetype || data.archetype;
  const primaryMeta = [levelLabel, classLabel].filter(Boolean);
  const tagMeta = [...primaryMeta, data.race].filter(Boolean);
  return `
    <button class="character-card ${isActive ? 'is-active' : ''}" type="button" data-character-card="${escapeHtml(character.id)}">
      <div class="character-card-avatar">
        ${avatar}
      </div>
      <div class="character-card-info">
        <span class="character-card-status">${isActive ? 'In uso' : 'Apri scheda'}</span>
        <h3>${safeName}</h3>
        ${tagMeta.length
    ? `<div class="character-card-tags">
            ${tagMeta.map((item) => `<span class="character-tag">${escapeHtml(item)}</span>`).join('')}
          </div>`
    : '<p class="character-card-meta muted">Dettagli base non specificati</p>'}
      </div>
      <span class="character-card-enter" aria-hidden="true">›</span>
    </button>
  `;
}

function getInitials(name = '') {
  const parts = String(name ?? '').split(' ').filter(Boolean);
  if (!parts.length) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
