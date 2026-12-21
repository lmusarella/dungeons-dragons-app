export function buildAppHeader(baseUrl) {
  return `
    <header class="app-header fantasy-header" data-app-header>
      <div class="app-header-left">
        <div class="app-logo"><img src="${baseUrl}icons/logo_dd.png" alt="Dungeons & Dragons" class="app-logo-image" /></div>
        <button class="app-header-refresh" type="button" data-force-app-refresh aria-label="Ricarica completamente l’applicazione" title="Ricarica applicazione"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M6.1 9a7 7 0 0 1 11.6-2.6L20 9"/><path d="M17.9 15a7 7 0 0 1-11.6 2.6L4 15"/></svg></button>
        <div class="app-brand">
          <span class="app-brand__eyebrow">Dungeons &amp; Dragons</span>
          <strong>Gestionale schede personaggi</strong>
          <span class="app-brand__caption">Compendio digitale</span>
        </div>
      </div>
      <div class="app-header-right">
        <div class="header-meta" data-header-meta>
          <a class="header-meta-item header-meta-item--character" href="#/home" data-character-row aria-label="Apri la scheda del personaggio">
            <div class="header-avatar" data-character-avatar></div>
            <div class="header-meta-text"><span class="header-meta-label">Personaggio</span><strong data-character-name></strong></div>
            <span class="header-character-chevron" aria-hidden="true">›</span>
          </a>
          <button class="header-meta-item header-meta-item--compendium header-meta-item--journal" type="button" data-journal-row data-game-action data-journal-view="show" aria-label="Apri il diario">
            <div class="header-avatar header-avatar--dungeon header-avatar--journal" aria-hidden="true"><img src="${baseUrl}img/compendio_button.png" alt="" /></div>
            <div class="header-meta-text"><span class="header-meta-label">Diario</span><strong>Appunti</strong></div>
            <span class="header-character-chevron" aria-hidden="true">›</span>
          </button>
          <button class="header-meta-item header-meta-item--dungeon" type="button" data-dungeon-row data-game-action data-open-shortcut="Cerca Dungeon" aria-label="Dungeon" hidden>
            <div class="header-avatar header-avatar--dungeon" aria-hidden="true"><img src="${baseUrl}img/cerca_dungeon.png" alt="" /></div>
            <div class="header-meta-text"><span class="header-meta-label">Dungeon</span><strong data-dungeon-name></strong></div>
            <span class="header-character-chevron" aria-hidden="true">›</span>
          </button>
          <button class="header-meta-item header-meta-item--compendium" type="button" data-compendium-row data-game-action data-compendium-view="show" aria-label="Apri il compendio">
            <div class="header-avatar header-avatar--dungeon" aria-hidden="true"><img src="${baseUrl}img/incantesimi_button.png" alt="" /></div>
            <div class="header-meta-text"><span class="header-meta-label">Compendio</span><strong>Consulta</strong></div>
            <span class="header-character-chevron" aria-hidden="true">›</span>
          </button>
        </div>
        <div class="header-action-wrap">
          <button class="menu-button menu-button--notifications" type="button" data-notifications-button aria-label="Apri notifiche" title="Notifiche" hidden><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><span class="header-notification-badge" data-notifications-count hidden>0</span></button>
          <button class="menu-button menu-button--immersive" type="button" data-immersive-toggle aria-pressed="false" aria-label="Modalità immersiva" title="Modalità immersiva" hidden><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg></button>
          <button class="menu-button menu-button--logout" type="button" data-logout aria-label="Esci" title="Esci"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg></button>
        </div>
      </div>
    </header>`;
}

export function buildAppMenuView({ currentRoute, entries, userName, characterName, avatarUrl }) {
  const wrapper = document.createElement('div');
  wrapper.className = 'menu-list menu-navigation';
  wrapper.innerHTML = `
    <header class="menu-navigation__header">
      <div class="menu-navigation__profile">
        <span class="menu-navigation__avatar" data-menu-avatar></span>
        <span class="menu-navigation__identity"><small>Profilo</small><strong data-menu-user></strong><span data-menu-character></span></span>
      </div>
      <button class="menu-navigation__close" type="button" data-drawer-close aria-label="Chiudi menu">×</button>
    </header>
    <nav class="menu-navigation__section" aria-label="Menu account">
      <span class="menu-navigation__section-title">Gestione</span>
      ${entries.map((entry) => `
        <a class="menu-item menu-navigation__item ${currentRoute === entry.route ? 'is-active' : ''}" href="#/${entry.route}" data-drawer-close ${currentRoute === entry.route ? 'aria-current="page"' : ''}>
          <span class="menu-navigation__item-icon" aria-hidden="true">${entry.icon}</span>
          <span class="menu-navigation__item-copy"><strong>${entry.label}</strong><small>${entry.description}</small></span>
          <span class="menu-navigation__chevron" aria-hidden="true">›</span>
        </a>`).join('')}
    </nav>
    <footer class="menu-navigation__footer">
      <button class="menu-item menu-item--danger menu-navigation__logout" type="button" data-logout data-drawer-close>
        <span class="menu-navigation__item-icon" aria-hidden="true">↪</span>
        <span class="menu-navigation__item-copy"><strong>Esci</strong><small>Termina la sessione corrente</small></span>
      </button>
    </footer>`;
  renderAvatar(wrapper.querySelector('[data-menu-avatar]'), userName, avatarUrl);
  wrapper.querySelector('[data-menu-user]').textContent = userName;
  wrapper.querySelector('[data-menu-character]').textContent = characterName
    ? `Personaggio: ${characterName}`
    : 'Nessun personaggio attivo';
  return wrapper;
}

export function renderAvatar(container, name, imageUrl) {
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
  const parts = String(name || '').split(' ').filter(Boolean);
  fallback.textContent = !parts.length
    ? '??'
    : (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts[1][0]}`).toUpperCase();
  container.appendChild(fallback);
}
