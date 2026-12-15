import { STATUS_LABELS } from './constants.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';


export function characterOptions(characters, selectedId) {
  return characters.map((character) => `<label class="game-room-character-card"><input type="radio" name="character_id" value="${escapeHtml(character.id)}" ${String(character.id) === String(selectedId) ? 'checked' : ''} required><span>${character.data?.avatar_url ? `<img src="${escapeHtml(character.data.avatar_url)}" alt="">` : '<i aria-hidden="true">♙</i>'}<strong>${escapeHtml(character.name)}</strong></span></label>`).join('');
}


export function renderRoomList(container, rooms, { selectedId = null, activeId = null } = {}) {
  container.innerHTML = `<section class="game-rooms-page"><header class="game-rooms-hero"><div><span class="eyebrow">Multiplayer</span><h1>Stanze di gioco</h1><p>Crea una sessione come Dungeon Master oppure raggiungi il tuo gruppo con un codice d’invito.</p></div><div class="game-rooms-primary-actions"><button class="cb__ghost" type="button" data-join-room>Entra in una stanza</button><button class="cb__primary" type="button" data-create-room>+ Crea stanza</button></div></header><section class="game-room-collection"><header><div><h2>Le tue sessioni</h2><small>${rooms.length} ${rooms.length === 1 ? 'stanza disponibile' : 'stanze disponibili'}</small></div></header>${rooms.length ? `<div class="game-room-grid">${rooms.map((room) => `<article class="game-room-card ${String(room.id) === String(selectedId) ? 'is-selected' : ''}" data-select-room="${escapeHtml(room.id)}" tabindex="0" role="button" aria-pressed="${String(room.id) === String(selectedId)}"><header><span class="game-room-role">${room.isMaster ? 'Dungeon Master' : 'Giocatore'}</span><span class="game-room-status game-room-status--${room.status}">${STATUS_LABELS[room.status] || room.status}</span></header><h3>${escapeHtml(room.title)}</h3><p>${escapeHtml(room.description || 'Nessuna descrizione')}</p><dl><div><dt>Partecipanti</dt><dd>${room.participantCount}/${room.max_players}</dd></div><div><dt>Master</dt><dd>${room.isMaster ? 'Tu' : 'Dungeon Master'}</dd></div></dl><span class="game-room-card__pick">${String(room.id) === String(activeId) ? 'Dungeon attivo' : 'Tocca per selezionare'}</span></article>`).join('')}</div>` : '<div class="game-room-empty"><span aria-hidden="true">⌗</span><h3>Nessuna stanza disponibile</h3><p>Crea la tua prima sessione oppure usa il codice ricevuto dal Dungeon Master.</p></div>'}</section></section>`;
}


function buildTacticalMap(activeMap, tokens = [], mapCells = [], { isMaster = false, userId = null, lights = [] } = {}) {
  if (!activeMap) return `<div class="game-map-empty"><span aria-hidden="true">▦</span><strong>Nessuna mappa attiva</strong><p>Il Dungeon Master può preparare e attivare una mappa per la sessione.</p></div>`;
  const width = Math.max(1, Number(activeMap.image_width_px) || (Number(activeMap.grid_columns) || 20) * (Number(activeMap.grid_cell_size_px) || 64));
  const height = Math.max(1, Number(activeMap.image_height_px) || (Number(activeMap.grid_rows) || 15) * (Number(activeMap.grid_cell_size_px) || 64));
  const cell = Math.max(1, Number(activeMap.grid_cell_size_px) || 64);
  const offsetX = Number(activeMap.grid_offset_x_px) || 0;
  const offsetY = Number(activeMap.grid_offset_y_px) || 0;
  const gridStyle = `--grid-color:${escapeHtml(activeMap.grid_color || '#000000')};--grid-opacity:${Number(activeMap.grid_opacity ?? .4)};--cell-x:${(cell / width) * 100}%;--cell-y:${(cell / height) * 100}%;--offset-x:${(offsetX / width) * 100}%;--offset-y:${(offsetY / height) * 100}%`;
  const fogged = new Set(mapCells.filter((entry) => entry.cell_type === 'fog').map((entry) => `${entry.grid_x},${entry.grid_y}`));
  const hiddenByFog = (token) => !isMaster && String(token.owner_user_id) !== String(userId) && fogged.has(`${token.grid_x},${token.grid_y}`);
  const tokenMarkup = tokens.filter((token) => !hiddenByFog(token)).map((token) => {
    const left = ((offsetX + Number(token.grid_x) * cell) / width) * 100;
    const top = ((offsetY + Number(token.grid_y) * cell) / height) * 100;
    const tokenWidth = ((Number(token.size_columns) || 1) * cell / width) * 100;
    const tokenHeight = ((Number(token.size_rows) || 1) * cell / height) * 100;
    const image = sanitizeImageUrl(token.image_url);
    return `<span class="game-map-token game-map-token--${escapeHtml(token.token_type)}" style="left:${left}%;top:${top}%;width:${tokenWidth}%;height:${tokenHeight}%" title="${escapeHtml(token.name)}">${image ? `<img src="${image}" alt="" draggable="false">` : `<b>${escapeHtml(String(token.name || '?').slice(0, 2).toUpperCase())}</b>`}<small>${escapeHtml(token.name)}</small></span>`;
  }).join('');
  const cellMarkup = mapCells.map((entry) => {
    const left = ((offsetX + Number(entry.grid_x) * cell) / width) * 100;
    const top = ((offsetY + Number(entry.grid_y) * cell) / height) * 100;
    return `<span class="game-map-cell game-map-cell--${escapeHtml(entry.cell_type)}${entry.cell_type === 'fog' && isMaster ? ' is-dm-view' : ''}" style="left:${left}%;top:${top}%;width:${(cell / width) * 100}%;height:${(cell / height) * 100}%" aria-hidden="true"></span>`;
  }).join('');
  const lightMarkup = lights.map((light) => {
    const centreX = ((offsetX + (Number(light.grid_x) + 0.5) * cell) / width) * 100;
    const centreY = ((offsetY + (Number(light.grid_y) + 0.5) * cell) / height) * 100;
    const radiusPx = (Number(light.radius_m) / 1.5) * cell;
    const glow = `<span class="game-map-light game-map-light--${escapeHtml(light.intensity)}" style="left:${centreX}%;top:${centreY}%;width:${(radiusPx * 2 / width) * 100}%;height:${(radiusPx * 2 / height) * 100}%" aria-hidden="true"></span>`;
    const core = isMaster ? `<button class="game-map-light__core" type="button" data-light-id="${escapeHtml(light.id)}" style="left:${centreX}%;top:${centreY}%" aria-label="Punto luce, ${escapeHtml(light.radius_m)} m"></button>` : '';
    return glow + core;
  }).join('');
  return `<div class="game-map-viewport" data-map-viewport><div class="game-map-stage" data-map-stage style="--map-stage-width:${width}px;--map-stage-height:${height}px"><div class="game-map-canvas" data-map-canvas data-native-width="${width}" data-native-height="${height}" style="width:${width}px;height:${height}px;${activeMap.imageUrl ? `background-image:url('${escapeHtml(activeMap.imageUrl)}')` : ''}">${activeMap.grid_visible ? `<span class="game-map-grid" style="${gridStyle}"></span>` : ''}<span class="game-map-light-layer">${lightMarkup}</span><span class="game-map-cell-layer">${cellMarkup}</span><span class="game-map-range-layer" data-map-range-layer></span><span class="game-map-tokens">${tokenMarkup}</span></div></div></div>`;
}


function tokenDetailMarkup(token) {
  const hp = token.token_data?.hp || {};
  const type = token.token_type === 'character' ? 'Personaggio' : token.token_type === 'creature' ? 'Creatura' : 'Pedina';
  return `<div class="game-token-quick-detail"><header>${token.image_url ? `<img src="${escapeHtml(sanitizeImageUrl(token.image_url))}" alt="">` : '<span aria-hidden="true">♟</span>'}<div><small>${type}</small><strong>${escapeHtml(token.name)}</strong></div><button type="button" data-token-detail-close aria-label="Chiudi">×</button></header><div class="game-token-quick-detail__stats"><span><small>PF</small><b>${escapeHtml(hp.current ?? '—')} / ${escapeHtml(hp.max ?? '—')}</b></span><span><small>Iniziativa</small><b>${escapeHtml(token.initiative ?? '—')}</b></span><span><small>Posizione</small><b>${Number(token.grid_x) + 1}, ${Number(token.grid_y) + 1}</b></span><span><small>Ingombro</small><b>${Number(token.size_columns) || 1}×${Number(token.size_rows) || 1}</b></span></div>${token.notes ? `<p>${escapeHtml(token.notes)}</p>` : ''}</div>`;
}


export function openTokenQuickDetail(token) {
  document.querySelector('.game-token-detail-popover')?.remove();
  const host = document.createElement('div');
  host.className = 'game-token-detail-popover';
  host.innerHTML = `<div data-token-detail-close></div>${tokenDetailMarkup(token)}`;
  document.body.append(host);
  const close = () => host.remove();
  host.querySelectorAll('[data-token-detail-close]').forEach((element) => element.addEventListener('click', close));
}


function numberCreatureTokens(tokens = []) {
  const groupTotals = new Map();
  tokens.forEach((token) => {
    if (token.token_type !== 'creature') return;
    const key = String(token.shared_creature_id || token.name || '').toLowerCase();
    groupTotals.set(key, (groupTotals.get(key) || 0) + 1);
  });
  const groupIndexes = new Map();
  return tokens.map((token) => {
    if (token.token_type !== 'creature') return token;
    const key = String(token.shared_creature_id || token.name || '').toLowerCase();
    if ((groupTotals.get(key) || 0) < 2) return token;
    const index = (groupIndexes.get(key) || 0) + 1;
    groupIndexes.set(key, index);
    return { ...token, name: `${token.name} ${index}` };
  });
}


function healthBarMarkup(currentValue, maxValue, className) {
  const current = Number(currentValue);
  const max = Number(maxValue);
  if (!Number.isFinite(current) || !Number.isFinite(max) || max <= 0) return '';
  const percentage = Math.max(0, Math.min(100, (current / max) * 100));
  const color = percentage > 50 ? '#3f9564' : percentage > 25 ? '#d4872d' : '#c64d52';
  return `<span class="${className}" style="--hp:${percentage}%;--hp-color:${color}"><i></i><b>${current}/${max} PF</b></span>`;
}


export function renderLobby(container, data, userId, onlineUsers = new Set(), masterCharacter = null, tokenSelections = new Map(), options = {}) {
  const { room, members, maps, tokens = [], mapCells = [] } = data;
  const { creaturePaletteOpen = false, stagedTokens = [], selectedStagedId = null, sharedCreatures = [], dmCharacters = [], selectedLobbyUserId = null, selectedCreatureId = null, selectedDmCharacterId = null, creatureSearch = '', tacticalMode = null, terrainMode = null, lightMode = false, weaponOptions = [] } = options;
  const roomRulesVersion = String(room.rules_version || '2014').includes('2024') ? '2024' : '2014';
  const normalizedCreatureSearch = creatureSearch.trim().toLocaleLowerCase('it');
  const visibleCreatures = sharedCreatures.filter((creature) => creature.rules === roomRulesVersion && (!normalizedCreatureSearch || creature.name.toLocaleLowerCase('it').includes(normalizedCreatureSearch)));
  const visibleDmCharacters = dmCharacters.filter((character) => !normalizedCreatureSearch || character.name.toLocaleLowerCase('it').includes(normalizedCreatureSearch));
  const isMaster = String(room.master_user_id) === String(userId);
  const activeMap = maps.find((map) => map.is_active);
  const activeMapIndex = Math.max(0, maps.findIndex((map) => map.is_active));
  const players = members;
  const displayTokens = numberCreatureTokens(tokens);
  const placedMapTokens = displayTokens.filter((token) => !activeMap || String(token.map_id) === String(activeMap.id));
  const selectedToken = displayTokens.find((token) => String(token.id) === String(options.selectedMapTokenId));
  const canControlSelected = selectedToken && (isMaster || String(selectedToken.owner_user_id) === String(userId));
  const controlledWeapons = selectedToken && String(selectedToken.owner_user_id) === String(userId) ? weaponOptions : [];
  const tacticalActions = canControlSelected && selectedToken.token_type === 'character' ? `<div class="game-map-tactical-actions" data-tactical-actions><button type="button" data-tactical-mode="attack" class="${tacticalMode === 'attack' ? 'is-active' : ''}"><span>⚔</span>Attacco</button><button type="button" data-tactical-mode="movement" class="${tacticalMode === 'movement' ? 'is-active' : ''}"><span>➜</span>Movimento</button>${tacticalMode === 'attack' ? `<label><span>Arma</span><select data-tactical-weapon>${controlledWeapons.length ? controlledWeapons.map((weapon) => `<option value="${escapeHtml(weapon.id)}" ${String(options.selectedWeaponId) === String(weapon.id) ? 'selected' : ''}>${escapeHtml(weapon.name)}</option>`).join('') : '<option value="melee">Attacco in mischia</option>'}</select></label>` : ''}</div>` : '';
  const terrainActions = isMaster && activeMap && !tacticalActions ? `<div class="game-map-terrain-actions"><small>Strumenti DM</small><button type="button" data-terrain-mode="difficult" class="${terrainMode === 'difficult' ? 'is-active' : ''}">Terreno difficile</button><button type="button" data-terrain-mode="obstacle" class="${terrainMode === 'obstacle' ? 'is-active' : ''}">Ostacolo</button><button type="button" data-terrain-mode="fog" class="${terrainMode === 'fog' ? 'is-active' : ''}"><span aria-hidden="true">☁</span>Nebbia</button><button type="button" data-light-mode class="${lightMode ? 'is-active' : ''}"><span aria-hidden="true">◉</span>Luce</button><button type="button" data-terrain-mode="erase" class="${terrainMode === 'erase' ? 'is-active' : ''}">Cancella</button></div>` : '';
  const mapSwitchbar = isMaster && activeMap ? `<footer class="game-room-map-switchbar"><button type="button" data-map-slide="-1" aria-label="Mappa precedente" ${maps.length < 2 ? 'disabled' : ''}>‹</button><div class="game-room-map-switchbar__current"><small>Mappa ${activeMapIndex + 1} di ${maps.length} · ${activeMap.is_player_visible ? 'visibile ai giocatori' : 'nascosta ai giocatori'}</small><strong>${escapeHtml(activeMap.title)}</strong></div><button type="button" data-map-slide="1" aria-label="Mappa successiva" ${maps.length < 2 ? 'disabled' : ''}>›</button><span class="game-room-map-switchbar__actions"><button type="button" data-map-board><span aria-hidden="true">▦</span> Tutte le mappe</button><button type="button" data-manage-maps><span aria-hidden="true">＋</span> Aggiungi</button><button type="button" data-map-settings><span aria-hidden="true">✎</span> Modifica</button></span></footer>` : '';
  container.innerHTML = `<section class="game-room-lobby"><div class="game-room-workspace"><main class="game-room-map-panel"><header class="game-room-maphead"><div class="game-room-maphead__identity"><small>${[...new Set([room.title, activeMap?.title].filter(Boolean))].map(escapeHtml).join(' · ')}</small></div><div class="game-map-toolbar"><button type="button" data-map-zoom-out aria-label="Riduci zoom">−</button><output data-map-zoom>100%</output><button type="button" data-map-zoom-in aria-label="Aumenta zoom">+</button><button type="button" data-map-fit>Adatta</button></div><div class="game-room-map-actions"></div><div class="game-room-sessionbar__actions">${isMaster ? '<button class="cb__ghost game-room-delete" type="button" data-delete-room title="Elimina sessione" aria-label="Elimina sessione">Elimina</button>' : '<button class="cb__ghost game-room-danger" type="button" data-leave-room>Esci</button>'}</div></header>${buildTacticalMap(activeMap, displayTokens, mapCells, { isMaster, userId, lights: data.mapLights || [] })}${mapSwitchbar}${terrainActions}${tacticalActions}</main><aside class="game-room-sidebar"><section class="game-room-panel game-room-members"><header><span><strong>PARTECIPANTI</strong></span><small>${players.length}/${room.max_players}</small></header><div>${players.length ? players.map((member) => { const online = onlineUsers.has(String(member.user_id)) || String(member.user_id) === String(userId); return `<article><span class="game-room-presence ${online ? 'is-online' : ''}" title="${online ? 'Online' : 'Offline'}"></span><span><strong>${escapeHtml(member.display_name || 'Giocatore')}${String(member.user_id) === String(userId) ? '<em class="game-room-member-self">Tu</em>' : ''}</strong></span>${isMaster ? `<button class="icon-button" type="button" data-kick-member="${escapeHtml(member.user_id)}" aria-label="Espelli ${escapeHtml(member.display_name)}">×</button>` : ''}</article>`; }).join('') : '<p class="game-room-members-empty">Nessun partecipante collegato.</p>'}</div></section>${isMaster ? `<section class="game-room-panel game-room-invite"><header><div><span class="eyebrow">Invito</span><h2>Codice stanza</h2></div><div class="game-room-invite__actions"><button class="game-room-icon-action" type="button" data-copy-invite aria-label="Copia codice" title="Copia codice">⧉</button><button class="game-room-icon-action" type="button" data-rotate-invite aria-label="Genera un nuovo codice" title="Nuovo codice">↻</button></div></header><code>${escapeHtml(room.invite_code)}</code></section>` : ''}<section class="game-room-panel game-room-legend"><span class="eyebrow">Legenda</span><p><i aria-hidden="true"></i><strong>1 casella</strong><span>= 1,5 m</span></p></section></aside></div></section>`;
  container.querySelectorAll('.game-room-icon-action').forEach((button) => button.classList.add('icon-button'));
  const legend = container.querySelector('.game-room-legend');
  if (legend) {
    legend.innerHTML = `<details class="game-room-legend__details"><summary class="eyebrow">Legenda</summary><div class="game-room-legend__items"><p><i class="game-room-legend__cell" aria-hidden="true"></i><strong>1 casella</strong><span>= 1,5 m</span></p><p><i class="game-room-legend__difficult" aria-hidden="true"></i><strong>Terreno difficile</strong><span>Costo ×2</span></p><p><i class="game-room-legend__obstacle" aria-hidden="true"></i><strong>Ostacolo</strong><span>Non attraversabile</span></p><p><i class="game-room-legend__attack" aria-hidden="true"></i><strong>Portata in mischia</strong><span>Area di attacco</span></p><p><i class="game-room-legend__movement" aria-hidden="true"></i><strong>Movimento</strong><span>Area raggiungibile</span></p><p><i class="game-room-legend__fog" aria-hidden="true"></i><strong>Nebbia di guerra</strong><span>Nascosta ai giocatori</span></p></div></details>`;
  }
  const invite = container.querySelector('.game-room-invite');
  const sessionbar = container.querySelector('.game-room-maphead');
  const sessionActions = container.querySelector('.game-room-sessionbar__actions');
  invite?.classList.add('game-room-invite--inline');
  if (sessionbar) {
    const end = document.createElement('div');
    end.className = 'game-room-maphead__end';
    const menuItems = isMaster
      ? [...(activeMap ? [['[data-map-board]', 'Gestisci tutte le mappe', ''], ['[data-map-settings]', 'Modifica mappa corrente', ''], ['[data-manage-maps]', 'Aggiungi una mappa', ''], ['[data-delete-map]', 'Elimina mappa corrente', ' is-danger']] : [['[data-manage-maps]', 'Aggiungi una mappa', '']]), ['[data-delete-room]', 'Elimina stanza', ' is-danger']]
      : [['[data-leave-room]', 'Esci dalla stanza', ' is-danger']];
    const menu = document.createElement('div');
    menu.className = 'game-room-menu';
    menu.innerHTML = `<button type="button" class="game-room-menu__trigger" data-room-menu aria-haspopup="menu" aria-expanded="false" aria-label="Opzioni della stanza" title="Opzioni">⋮</button><div class="game-room-menu__list" role="menu" hidden>${menuItems.map(([target, label, modifier]) => `<button type="button" role="menuitem" class="game-room-menu__item${modifier}" data-room-menu-target="${target}">${label}</button>`).join('')}</div>`;
    [container.querySelector('.game-room-map-actions'), invite, sessionActions, menu].filter(Boolean).forEach((node) => end.append(node));
    sessionbar.append(end);
  }
  const workspace = container.querySelector('.game-room-workspace');
  if (isMaster && workspace) {
    workspace.classList.add('has-creature-palette');
    workspace.insertAdjacentHTML('afterbegin', `<aside class="game-room-creature-palette"><header><span><strong>Pedine</strong></span><button class="concept-section-link concept-health-edit" type="button" data-open-token-picker><span>Aggiungi</span><b aria-hidden="true">›</b></button></header><details class="game-room-staged-tokens" ${stagedTokens.length ? 'open' : ''}><summary><strong>Da posizionare</strong><small>${stagedTokens.length}</small></summary><div>${stagedTokens.length ? stagedTokens.map((token) => `<div class="game-room-staged-card"><button class="game-room-creature-card ${String(token.stageId) === String(selectedStagedId) ? 'is-selected' : ''}" type="button" data-staged-id="${escapeHtml(token.stageId)}">${token.imageUrl ? `<img src="${escapeHtml(sanitizeImageUrl(token.imageUrl))}" alt="" draggable="false">` : `<i aria-hidden="true">${token.tokenType === 'character' ? '♙' : '♞'}</i>`}<strong>${escapeHtml(token.name)}</strong></button><button class="icon-button" type="button" data-remove-staged="${escapeHtml(token.stageId)}" aria-label="Rimuovi ${escapeHtml(token.name)}">×</button></div>`).join('') : '<p class="game-room-creature-empty">Nessuna pedina in attesa: usa «Pedine» nel footer, poi trascinale sulla mappa.</p>'}</div></details><section class="game-room-placed-creatures"><header><strong>Già posizionate</strong><small>${placedMapTokens.length}</small></header><div>${placedMapTokens.length ? placedMapTokens.map((token) => { const source = sharedCreatures.find((creature) => String(creature.id) === String(token.shared_creature_id)); const hp = token.token_data?.hp || { current: source?.hpCurrent, max: source?.hpMax }; return `<button type="button" class="game-room-placed-creature ${String(token.id) === String(options.selectedMapTokenId) ? 'is-selected' : ''}" data-placed-token-id="${escapeHtml(token.id)}">${token.image_url ? `<img src="${escapeHtml(sanitizeImageUrl(token.image_url))}" alt="" draggable="false">` : `<i aria-hidden="true">${token.token_type === 'character' ? '♙' : '♞'}</i>`}<span><strong>${escapeHtml(token.name)}</strong>${healthBarMarkup(hp.current, hp.max, 'game-room-creature-hp')}</span></button>`; }).join('') : '<p>Nessuna pedina inserita.</p>'}</div></section></aside>`);
  }
  const addTokensLabel = container.querySelector('[data-open-token-picker] > span');
  if (addTokensLabel) addTokensLabel.textContent = 'Aggiungi pedine';
  container.querySelectorAll('.game-room-members article').forEach((article, index) => {
    const player = players[index];
    if (String(player?.user_id) === String(room.master_user_id)) article.querySelector('[data-kick-member]')?.remove();
    const info = article.children[1];
    info?.classList.add('game-room-member-info');
    const avatarUrl = sanitizeImageUrl(player?.character?.data?.avatar_url || '');
    const avatar = document.createElement(avatarUrl ? 'img' : 'span');
    avatar.className = 'game-room-member-avatar';
    if (avatarUrl) {
      avatar.src = avatarUrl;
      avatar.alt = '';
      avatar.draggable = false;
    } else {
      avatar.textContent = String(player?.display_name || '?').slice(0, 1).toUpperCase();
      avatar.setAttribute('aria-hidden', 'true');
    }
    article.insertBefore(avatar, info);
    info?.querySelector(':scope > small')?.remove();
    const hpCurrent = Number(player?.character?.data?.hp?.current);
    const hpMax = Number(player?.character?.data?.hp?.max);
    info?.insertAdjacentHTML('beforeend', healthBarMarkup(hpCurrent, hpMax, 'game-room-member-hp'));
    if (player?.character) {
      article.dataset.lobbyUserId = String(player.user_id);
      if (isMaster) article.classList.add('is-master-selectable');
      if (String(player.user_id) === String(selectedLobbyUserId)) article.classList.add('is-lobby-selected');
    }
    if (player?.character && String(player.user_id) === String(userId)) {
      article.classList.add('is-own-character', 'is-lobby-selectable');
    }
  });
  container.querySelectorAll('.game-map-token').forEach((tokenElement, index) => {
    const token = displayTokens[index];
    if (!token) return;
    tokenElement.dataset.mapTokenId = token.id;
    if (isMaster || String(token.owner_user_id) === String(userId)) {
      tokenElement.classList.add('is-draggable');
      tokenElement.setAttribute('aria-label', `Sposta ${token.name}`);
    }
    const selectedBy = tokenSelections.get(String(token.id)) || [];
    if (selectedBy.length) {
      tokenElement.classList.add('is-selected');
      tokenElement.dataset.selectedBy = selectedBy.join(', ');
      tokenElement.insertAdjacentHTML('beforeend', `<em class="game-map-token__selection">${escapeHtml(selectedBy.join(', '))}</em>`);
      if (String(options.selectedMapTokenId) === String(token.id)) {
        tokenElement.insertAdjacentHTML('beforeend', '<span class="game-map-token__detail-action"><button type="button" data-token-details>Dettagli</button></span>');
        if (isMaster) tokenElement.insertAdjacentHTML('beforeend', '<span class="game-map-token__selected-actions"><button type="button" data-remove-map-token>Rimuovi dalla griglia</button></span>');
      }
    }
  });
  const mapActions = container.querySelector('.game-room-map-actions');
  if (isMaster && mapActions) {
    mapActions.innerHTML = activeMap ? '' : '<button class="game-map-action game-map-action--primary" type="button" data-manage-maps>Carica mappa</button>';
    if (activeMap) mapActions.insertAdjacentHTML('beforeend', `<button type="button" data-delete-map hidden aria-label="Elimina ${escapeHtml(activeMap.title)}"></button>`);
  }
}
