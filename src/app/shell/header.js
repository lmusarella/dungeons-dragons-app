import { getState } from '../core/state/state.js';

export function buildAppHeader(baseUrl) {
  return `
    <header class="app-header" data-app-header>
      <div class="app-header-left">
        <div class="app-logo">
          <img src="${baseUrl}icons/logo_dd.png" alt="Dungeons & Dragons" class="app-logo-image" />
        </div>
        <div class="app-brand">
          <span class="app-brand__eyebrow">Dungeons &amp; Dragons</span>
          <strong>Gestionale schede personaggi</strong>
          <span class="app-brand__caption">Compendio digitale</span>
        </div>
      </div>
      <div class="app-header-right">
        <div class="header-meta" data-header-meta>
          <div class="header-meta-item" data-user-row>
            <div class="header-avatar" data-user-avatar></div>
            <div class="header-meta-text">
              <span class="header-meta-label">Utente</span>
              <strong data-user-name></strong>
            </div>
          </div>
          <a class="header-meta-item header-meta-item--character" href="#/home" data-character-row aria-label="Apri la scheda del personaggio">
            <div class="header-avatar" data-character-avatar></div>
            <div class="header-meta-text">
              <span class="header-meta-label">Personaggio</span>
              <strong data-character-name></strong>
            </div>
            <span class="header-character-chevron" aria-hidden="true">›</span>
          </a>
        </div>
        <div class="header-action-wrap">
          <button class="menu-button" type="button" data-menu-button aria-label="Apri menu" aria-expanded="false">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  `;
}

export function updateHeaderInfo() {
  const headerMeta = document.querySelector('[data-header-meta]');
  const menuButton = document.querySelector('[data-menu-button]');
  if (!headerMeta) return;
  const { user, characters, activeCharacterId } = getState();
  const activeCharacter = characters.find((character) => character.id === activeCharacterId);
  const userName = user?.user_metadata?.display_name || user?.email || 'Utente';

  const userRow = headerMeta.querySelector('[data-user-row]');
  const characterRow = headerMeta.querySelector('[data-character-row]');
  if (userRow) userRow.hidden = !user;
  if (characterRow) characterRow.hidden = !activeCharacter;

  const userNameElement = headerMeta.querySelector('[data-user-name]');
  const characterNameElement = headerMeta.querySelector('[data-character-name]');
  if (userNameElement) userNameElement.textContent = user ? userName : '';
  if (characterNameElement) characterNameElement.textContent = activeCharacter?.name ?? '';

  renderAvatar(headerMeta.querySelector('[data-user-avatar]'), userName, user?.user_metadata?.avatar_url);
  renderAvatar(headerMeta.querySelector('[data-character-avatar]'), activeCharacter?.name, activeCharacter?.data?.avatar_url);
  headerMeta.hidden = !user;
  if (menuButton) menuButton.hidden = !user;
}

export function buildAppMenu() {
  const { user, characters, activeCharacterId } = getState();
  const activeCharacter = characters.find((character) => character.id === activeCharacterId);
  const currentRoute = window.location.hash.replace('#/', '') || 'home';
  const userName = user?.user_metadata?.display_name || user?.email || 'Utente';
  const menuEntries = [
    { route: 'characters', icon: '♙', label: 'Personaggi', description: 'Seleziona o crea un personaggio' },
    { route: 'game-rooms', icon: '⌗', label: 'Stanze di gioco', description: 'Crea o raggiungi una sessione multiplayer' },
    { route: 'dnd-catalog', icon: '♜', label: 'Catalogo D&D', description: 'Classi, specie, capacità e bestiario' },
    { route: 'library', icon: '☷', label: 'Incantesimi e oggetti', description: 'Cataloghi condivisi già esistenti' }
  ];

  const wrapper = document.createElement('div');
  wrapper.className = 'menu-list menu-navigation';
  wrapper.innerHTML = `
    <header class="menu-navigation__header">
      <div class="menu-navigation__profile">
        <span class="menu-navigation__avatar" data-menu-avatar></span>
        <span class="menu-navigation__identity">
          <small>Profilo</small><strong data-menu-user></strong><span data-menu-character></span>
        </span>
      </div>
      <button class="menu-navigation__close" type="button" data-drawer-close aria-label="Chiudi menu">×</button>
    </header>
    <nav class="menu-navigation__section" aria-label="Menu account">
      <span class="menu-navigation__section-title">Gestione</span>
      ${menuEntries.map((entry) => `
        <a class="menu-item menu-navigation__item ${currentRoute === entry.route ? 'is-active' : ''}" href="#/${entry.route}" data-drawer-close ${currentRoute === entry.route ? 'aria-current="page"' : ''}>
          <span class="menu-navigation__item-icon" aria-hidden="true">${entry.icon}</span>
          <span class="menu-navigation__item-copy"><strong>${entry.label}</strong><small>${entry.description}</small></span>
          <span class="menu-navigation__chevron" aria-hidden="true">›</span>
        </a>
      `).join('')}
    </nav>
    <footer class="menu-navigation__footer">
      <button class="menu-item menu-item--danger menu-navigation__logout" type="button" data-logout data-drawer-close>
        <span class="menu-navigation__item-icon" aria-hidden="true">↪</span>
        <span class="menu-navigation__item-copy"><strong>Esci</strong><small>Termina la sessione corrente</small></span>
      </button>
    </footer>
  `;

  renderAvatar(wrapper.querySelector('[data-menu-avatar]'), userName, user?.user_metadata?.avatar_url);
  const userNameElement = wrapper.querySelector('[data-menu-user]');
  const characterNameElement = wrapper.querySelector('[data-menu-character]');
  if (userNameElement) userNameElement.textContent = userName;
  if (characterNameElement) characterNameElement.textContent = activeCharacter?.name
    ? `Personaggio: ${activeCharacter.name}`
    : 'Nessun personaggio attivo';
  return wrapper;
}

function renderAvatar(container, name, imageUrl) {
  if (!container) return;
  container.replaceChildren();
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = name ? `Avatar di ${name}` : 'Avatar';
    container.appendChild(image);
    return;
  }
  const fallback = document.createElement('span');
  fallback.textContent = getInitials(name);
  container.appendChild(fallback);
}

function getInitials(name = '') {
  const parts = name.split(' ').filter(Boolean);
  if (!parts.length) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
