import { GRID_COLORS } from './constants.js';
import '../../../styles/features/gameRooms.css';
import { getState } from '../../core/state/state.js';
import { setFooterRoomTools } from '../../core/shell/footer.controller.js';
import { pickTokens } from './tokenPicker.js';
import { attachNumberStepper, createToast, openConfirmModal, openFormModal, setGlobalLoading } from '../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { characterOptions, openTokenQuickDetail, renderLobby, renderRoomList } from './gameRooms.view.js';
import {
  createCharacterMapToken,
  createCreatureMapToken,
  createGameMap,
  createGameRoom,
  activateGameMap,
  configureGameMapPiece,
  deleteGameMap,
  deleteGameMapToken,
  addGameMapLight,
  updateGameMapLight,
  deleteGameMapLight,
  deleteGameRoom,
  findCharacterRoom,
  paintGameMapCells,
  fetchGameRoom,
  fetchGameRooms,
  fetchSharedGameCreatures,
  joinGameRoom,
  kickGameRoomMember,
  leaveGameRoom,
  moveGameMapToken,
  placeOwnGameMapToken,
  rotateGameRoomInvite,
  setGameMapCell,
  subscribeToGameRoom,
  setGameMapImage,
  transferGameMapToken,
  updateGameMapSettings
} from './gameRoomsApi.js';
import { bindMapTemplatePicker, buildMapTemplatePicker, createMapsFromTemplate, getMapTemplate, selectedTemplateMaps } from './mapTemplates.js';

function formatError(error) {
  const message = String(error?.message || error || 'Operazione non riuscita');
  if (/create_game_room/i.test(message)) return 'La funzione sicura di creazione stanza non è ancora installata. Applica la migrazione db/add_create_game_room_rpc.sql su Supabase.';
  if (/configure_game_map_piece|initialize_game_map_fog|is_player_visible|image_asset_path|puzzle_(?:x|y|rotation)|fog_initialized/i.test(message)) return 'La gestione puzzle delle mappe non è ancora installata. Applica la migrazione db/add_game_map_puzzle_visibility.sql su Supabase.';
  if (/game_rooms|schema cache|does not exist/i.test(message)) return 'Il modulo multiplayer non è ancora configurato su Supabase. Applica la migrazione db/dnd_stanze_battaglia.sql.';
  return message;
}

async function openCreateRoom() {
  const content = document.createElement('div');
  content.className = 'game-room-form game-room-form--create game-room-create-wizard';
  content.innerHTML = `<nav class="game-room-create-wizard__nav ui-wizard-nav" aria-label="Passaggi creazione stanza">
    <button type="button" class="ui-wizard-step" data-room-create-step="0"><span class="ui-wizard-step__index">1</span><span class="ui-wizard-step__copy"><strong class="ui-wizard-step__title">Dettagli</strong><small class="ui-wizard-step__description">Nome, giocatori e regole</small></span></button>
    <button type="button" class="ui-wizard-step" data-room-create-step="1"><span class="ui-wizard-step__index">2</span><span class="ui-wizard-step__copy"><strong class="ui-wizard-step__title">Template</strong><small class="ui-wizard-step__description">Mappa iniziale o dungeon</small></span></button>
    <button type="button" class="ui-wizard-step" data-room-create-step="2" hidden><span class="ui-wizard-step__index">3</span><span class="ui-wizard-step__copy"><strong class="ui-wizard-step__title">Dungeon</strong><small class="ui-wizard-step__description">Configura i pezzi modulari</small></span></button>
  </nav><div class="game-room-create-wizard__body">
    <section class="game-room-create-wizard__panel" data-room-create-panel="0"><div class="game-room-form__primary"><label class="ui-field"><span class="ui-field__label">Nome della stanza</span><input class="ui-control" name="title" maxlength="120" required placeholder="Es. Sessione del venerdì"></label><label class="field game-room-form__players"><span>Numero giocatori</span><input name="max_players" type="number" min="1" max="20" value="8" required></label></div><label class="field game-room-form__description"><span>Descrizione <small>facoltativa</small></span><textarea name="description" rows="2" maxlength="1000" placeholder="Tema, appuntamento o indicazioni per i giocatori"></textarea></label><fieldset class="game-room-rules-picker"><legend>Regole della sessione</legend><div><label><input type="radio" name="rules_version" value="2014" checked><span><strong>2014</strong><small>Regole classiche</small></span></label><label><input type="radio" name="rules_version" value="2024"><span><strong>2024</strong><small>Regole aggiornate</small></span></label></div></fieldset></section>
    <section class="game-room-create-wizard__panel" data-room-create-panel="1" hidden>${buildMapTemplatePicker({ emptyLabel: 'Stanza vuota' })}<label class="game-map-grid-toggle game-room-custom-dungeon"><input name="custom_modular" type="checkbox" value="true"><span><strong>Crea un dungeon modulare vuoto</strong><small>Prepara slot vuoti e carica le singole mappe in seguito.</small></span></label></section>
    <section class="game-room-create-wizard__panel" data-room-create-panel="2" hidden><div class="game-room-modular-config"><header><strong>Configurazione dungeon modulare</strong><small>I pezzi nasceranno nascosti e potranno essere disposti dal master nel tavolo Puzzle.</small></header><label class="field" data-custom-map-slots><span>Numero di mappe vuote</span><input name="empty_map_slots" type="number" min="2" max="12" step="1" value="3"></label><label class="game-map-grid-toggle"><input name="initial_fog_all" type="checkbox" value="true" checked><span><strong>Nebbia di guerra totale</strong><small>Copri interamente ogni mappa ai giocatori; potrai rivelarla cella per cella.</small></span></label><div class="game-room-modular-pieces" data-modular-piece-summary></div></div></section>
  </div><div class="game-room-create-wizard__actions ui-wizard-actions"><button type="button" class="cb__ghost ui-wizard-action ui-wizard-action--back" data-room-create-back>Indietro</button><span class="ui-wizard-actions__progress" data-room-create-progress aria-live="polite"></span><button type="button" class="cb__primary ui-wizard-action ui-wizard-action--next" data-room-create-next>Continua</button></div>`;
  const data = await openFormModal({
    title: 'Crea stanza di gioco', submitLabel: 'Crea stanza', cardClass: 'modal-card--game-room',
    content,
    onOpen: ({ modal, formEl, fieldsEl }) => {
      attachNumberStepper(fieldsEl.querySelector('[name="max_players"]'), { min: 1, max: 20, decrementLabel: 'Riduci numero giocatori', incrementLabel: 'Aumenta numero giocatori' });
      const customModular = fieldsEl.querySelector('[name="custom_modular"]');
      bindMapTemplatePicker(fieldsEl, { onChange: (template) => {
        customModular.disabled = Boolean(template);
        if (template) customModular.checked = false;
      } });
      attachNumberStepper(fieldsEl.querySelector('[name="empty_map_slots"]'), { min: 2, max: 12, decrementLabel: 'Riduci mappe', incrementLabel: 'Aumenta mappe' });
      const stepButtons = [...fieldsEl.querySelectorAll('[data-room-create-step]')];
      const panels = [...fieldsEl.querySelectorAll('[data-room-create-panel]')];
      const back = fieldsEl.querySelector('[data-room-create-back]');
      const next = fieldsEl.querySelector('[data-room-create-next]');
      const progress = fieldsEl.querySelector('[data-room-create-progress]');
      const actions = fieldsEl.querySelector('.game-room-create-wizard__actions');
      const submit = modal?.querySelector('[data-form-submit]') || formEl?.querySelector('button[type="submit"]');
      const modalActions = modal?.querySelector('.modal-footer .modal-actions');
      const centeredActions = document.createElement('div');
      centeredActions.className = 'modal-actions__center game-room-create-wizard__footer-center';
      if (modalActions && actions) {
        centeredActions.appendChild(actions);
        modalActions.classList.add('modal-actions--with-center');
        modalActions.insertBefore(centeredActions, modalActions.querySelector('.modal-actions__right'));
      }
      let activeStep = 0;
      let maxReachedStep = 0;
      const stepValid = (index) => [...panels[index].querySelectorAll('input,select,textarea')].filter((field) => field.required).every((field) => field.checkValidity());
      const modularMode = () => {
        const template = getMapTemplate(fieldsEl.querySelector('[name="map_template"]:checked')?.value);
        return template?.kind === 'dungeon' || (!template && customModular.checked);
      };
      const syncModularStep = () => {
        const enabled = modularMode();
        stepButtons[2].hidden = !enabled;
        fieldsEl.querySelector('[data-custom-map-slots]').hidden = Boolean(getMapTemplate(fieldsEl.querySelector('[name="map_template"]:checked')?.value));
        const template = getMapTemplate(fieldsEl.querySelector('[name="map_template"]:checked')?.value);
        const selectedIds = new Set([...fieldsEl.querySelectorAll('[name="map_template_piece"]:checked:not(:disabled)')].map((input) => String(input.value).split(':').pop()));
        const selected = template?.maps.filter((map) => selectedIds.has(map.id)) || [];
        const slots = Math.max(2, Math.min(12, Number(fieldsEl.querySelector('[name="empty_map_slots"]')?.value) || 3));
        fieldsEl.querySelector('[data-modular-piece-summary]').innerHTML = selected.length
          ? selected.map((map) => `<article><img src="${map.imageUrl}" alt=""><span><strong>${escapeHtml(map.title)}</strong><small>${escapeHtml(map.connectors.join(' · ') || 'Pezzo indipendente')}</small></span></article>`).join('')
          : Array.from({ length: slots }, (_, index) => `<article class="is-empty"><i aria-hidden="true">▧</i><span><strong>Mappa vuota ${index + 1}</strong><small>Immagine caricabile in seguito</small></span></article>`).join('');
      };
      const showStep = (index, validateForward = false) => {
        const nextStep = Math.max(0, Math.min(panels.length - 1, index));
        if (nextStep > maxReachedStep + 1) return;
        if (validateForward && nextStep > activeStep && !stepValid(activeStep)) {
          panels[activeStep].querySelector(':invalid')?.reportValidity();
          return;
        }
        if (validateForward && activeStep === 1) {
          const selectedTemplate = getMapTemplate(fieldsEl.querySelector('[name="map_template"]:checked')?.value);
          const selectedPieces = fieldsEl.querySelectorAll('[name="map_template_piece"]:checked:not(:disabled)').length;
          if (selectedTemplate?.kind === 'dungeon' && !selectedPieces) {
            createToast('Seleziona almeno un pezzo del dungeon.', 'error');
            return;
          }
        }
        activeStep = nextStep;
        maxReachedStep = Math.max(maxReachedStep, activeStep);
        panels.forEach((panel, panelIndex) => { panel.hidden = panelIndex !== activeStep; });
        stepButtons.forEach((button, buttonIndex) => {
          button.classList.toggle('is-active', buttonIndex === activeStep);
          button.classList.toggle('is-complete', buttonIndex < activeStep);
          button.disabled = buttonIndex > maxReachedStep + 1;
          button.setAttribute('aria-current', buttonIndex === activeStep ? 'step' : 'false');
        });
        back.disabled = activeStep === 0;
        syncModularStep();
        const finalStep = activeStep === 2 || (activeStep === 1 && !modularMode());
        next.disabled = finalStep;
        next.hidden = finalStep;
        if (submit) submit.hidden = !finalStep;
        progress.textContent = `Passaggio ${activeStep + 1} di ${modularMode() ? 3 : 2}`;
      };
      const move = (direction) => showStep(activeStep + direction, direction > 0);
      back.addEventListener('click', () => move(-1));
      next.addEventListener('click', () => move(1));
      stepButtons.forEach((button, index) => button.addEventListener('click', () => showStep(index, index > activeStep)));
      const guardSubmit = (event) => {
        const finalStep = activeStep === 2 || (activeStep === 1 && !modularMode());
        if (finalStep) {
          const selectedTemplate = getMapTemplate(fieldsEl.querySelector('[name="map_template"]:checked')?.value);
          const selectedPieces = fieldsEl.querySelectorAll('[name="map_template_piece"]:checked:not(:disabled)').length;
          if (selectedTemplate?.kind !== 'dungeon' || selectedPieces) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          createToast('Seleziona almeno un pezzo del dungeon.', 'error');
          return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        move(1);
      };
      formEl?.addEventListener('submit', guardSubmit, true);
      fieldsEl.addEventListener('change', (event) => {
        syncModularStep();
        if (event.target.matches('[name="map_template"], [name="custom_modular"], [name="map_template_piece"]')) showStep(activeStep);
      });
      fieldsEl.querySelector('[name="empty_map_slots"]')?.addEventListener('input', syncModularStep);
      showStep(0);
      return () => {
        formEl?.removeEventListener('submit', guardSubmit, true);
        if (submit) submit.hidden = false;
        centeredActions.remove();
        modalActions?.classList.remove('modal-actions--with-center');
        if (actions) content.appendChild(actions);
      };
    }
  });
  if (!data) return null;
  const template = getMapTemplate(data.get('map_template'));
  const templateMaps = selectedTemplateMaps(data);
  const customDungeon = !template && data.get('custom_modular') === 'true';
  const initialFog = data.get('initial_fog_all') === 'true';
  if (template?.kind === 'dungeon' && !templateMaps.length) throw new Error('Seleziona almeno un pezzo del dungeon.');
  const createModal = document.querySelector('[data-form-modal]');
  createModal?.classList.remove('open');
  if (createModal) createModal.hidden = true;
  setGlobalLoading(true, { page: true });
  const createController = new AbortController();
  const createTimeout = window.setTimeout(() => createController.abort(), 30000);
  try {
    let room;
    try {
      room = await createGameRoom({ title: data.get('title'), description: data.get('description'), maxPlayers: data.get('max_players'), rulesVersion: data.get('rules_version'), signal: createController.signal });
    } catch (error) {
      if (createController.signal.aborted) throw new Error('La creazione della stanza sta impiegando troppo tempo. Controlla la connessione e riprova.');
      throw error;
    }
    if (templateMaps.length) {
      try { await createMapsFromTemplate(room.id, templateMaps, createGameMap, { initialFog }); }
      catch (error) { console.error('Creazione template mappe non riuscita', error); createToast(`Stanza creata, ma il template non è stato completato: ${formatError(error)}`, 'error'); }
    }
    if (customDungeon) {
      const slots = Math.max(2, Math.min(12, Number(data.get('empty_map_slots')) || 3));
      await Promise.all(Array.from({ length: slots }, (_, index) => createGameMap({ roomId: room.id, title: `Mappa vuota ${index + 1}`, activate: index === 0, playerVisible: false, initialFog, puzzleX: index % 4, puzzleY: Math.floor(index / 4) })));
    }
    return room;
  } finally {
    window.clearTimeout(createTimeout);
    setGlobalLoading(false, { page: true });
  }
}

async function openJoinRoom(state) {
  if (!state.characters.length) {
    createToast('Crea prima un personaggio per partecipare a una stanza', 'error');
    return null;
  }
  const activeId = state.activeCharacterId || state.characters[0]?.id;
  const data = await openFormModal({
    title: 'Entra in una stanza', submitLabel: 'Entra nella lobby', cardClass: 'modal-card--game-room',
    content: `<div class="game-room-form"><label class="ui-field"><span class="ui-field__label">Codice di invito</span><input class="ui-control" name="invite_code" minlength="6" maxlength="16" inputmode="numeric" autocomplete="off" spellcheck="false" required placeholder="6 cifre"></label><fieldset class="game-room-character-picker"><legend>Scegli il personaggio</legend><div>${characterOptions(state.characters, activeId)}</div></fieldset><label class="ui-field"><span class="ui-field__label">Nome mostrato nella lobby</span><input class="ui-control" name="display_name" maxlength="60" value="${escapeHtml(state.user?.user_metadata?.display_name || state.user?.email?.split('@')[0] || 'Giocatore')}" required></label></div>`,
    onOpen: ({ fieldsEl }) => {
      const code = fieldsEl.querySelector('[name="invite_code"]');
      code?.addEventListener('input', () => { code.value = code.value.replace(/[^0-9a-f]/gi, '').toUpperCase(); });
    }
  });
  if (!data) return null;
  const busy = await findCharacterRoom(state.user.id, data.get('character_id')).catch(() => null);
  if (busy) {
    createToast(`Questo personaggio è già nel dungeon «${busy.title}»: un personaggio può stare in un solo dungeon alla volta.`, 'error');
    return null;
  }
  setGlobalLoading(true);
  try {
    return await joinGameRoom({ inviteCode: data.get('invite_code'), characterId: data.get('character_id'), displayName: data.get('display_name') });
  } finally {
    setGlobalLoading(false);
  }
}

function readMapDimensions(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.addEventListener('load', () => {
      URL.revokeObjectURL(url);
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    }, { once: true });
    image.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      reject(new Error('Il file selezionato non è un’immagine valida.'));
    }, { once: true });
    image.src = url;
  });
}

async function openMapUpload(roomId) {
  const content = document.createElement('div');
  content.className = 'game-map-upload-form';
  content.innerHTML = `${buildMapTemplatePicker({ templateField: 'map_upload_template', pieceField: 'map_upload_template_piece', emptyLabel: 'Carica una nuova immagine' })}<div class="game-map-upload-custom" data-map-upload-custom><label class="game-map-dropzone"><span class="game-map-dropzone__icon" aria-hidden="true">▧</span><strong>Scegli l’immagine della mappa</strong><small>PNG, JPG o WebP · massimo 15 MB</small><input type="file" name="map_image" accept="image/png,image/jpeg,image/webp" required></label><label class="ui-field"><span class="ui-field__label">Nome della mappa</span><input class="ui-control" name="title" maxlength="120" required placeholder="Es. Cripta abbandonata"></label><div class="game-map-upload-grid"><label class="field"><span>Dimensione cella</span><input name="grid_cell_size" type="number" min="4" max="1000" step="1" value="64" required></label><label class="game-map-grid-toggle"><input name="grid_visible" type="checkbox" value="true" checked><span><strong>Mostra griglia</strong><small>Visualizza le celle sulla mappa</small></span></label><label class="game-map-grid-toggle"><input name="player_visible" type="checkbox" value="true"><span><strong>Visibile ai giocatori</strong><small>Puoi rivelarla in seguito dal puzzle</small></span></label><label class="game-map-grid-toggle"><input name="initial_fog" type="checkbox" value="true" checked><span><strong>Nebbia totale</strong><small>Copre tutte le caselle inizialmente</small></span></label></div></div>`;
  const data = await openFormModal({
    title: 'Aggiungi mappe',
    submitLabel: 'Aggiungi e usa',
    cardClass: 'modal-card--game-room-map',
    content,
    onOpen: ({ fieldsEl }) => {
      const fileInput = fieldsEl.querySelector('[name="map_image"]');
      const titleInput = fieldsEl.querySelector('[name="title"]');
      const custom = fieldsEl.querySelector('[data-map-upload-custom]');
      bindMapTemplatePicker(fieldsEl, { templateField: 'map_upload_template', onChange: (template) => {
        custom.hidden = Boolean(template);
        fileInput.required = !template;
        titleInput.required = !template;
      } });
      attachNumberStepper(fieldsEl.querySelector('[name="grid_cell_size"]'), { min: 4, max: 1000, decrementLabel: 'Riduci dimensione cella', incrementLabel: 'Aumenta dimensione cella' });
      fileInput?.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file && titleInput && !titleInput.value.trim()) titleInput.value = file.name.replace(/\.[^.]+$/, '');
      });
    }
  });
  if (!data) return false;
  const template = getMapTemplate(data.get('map_upload_template'));
  const templateMaps = selectedTemplateMaps(data, { templateField: 'map_upload_template', pieceField: 'map_upload_template_piece' });
  if (template) {
    if (!templateMaps.length) throw new Error('Seleziona almeno un pezzo del template.');
    await createMapsFromTemplate(roomId, templateMaps, createGameMap);
    return true;
  }
  const file = data.get('map_image');
  if (!(file instanceof File) || !file.size) throw new Error('Seleziona un’immagine per la mappa.');
  if (!/^image\/(?:png|jpe?g|webp)$/i.test(file.type)) throw new Error('Scegli un’immagine PNG, JPG o WebP.');
  if (file.size > 15 * 1024 * 1024) throw new Error('La mappa non può superare 15 MB.');
  const { width, height } = await readMapDimensions(file);
  if (!width || !height || width > 12000 || height > 12000) throw new Error('La mappa deve avere dimensioni comprese tra 1 e 12.000 pixel.');
  await createGameMap({
    roomId,
    title: data.get('title'),
    file,
    width,
    height,
    gridCellSize: Number(data.get('grid_cell_size')) || 64,
    gridVisible: data.get('grid_visible') === 'true',
    playerVisible: data.get('player_visible') === 'true',
    initialFog: data.get('initial_fog') === 'true'
  });
  return true;
}

async function openMapBoard(roomId, maps) {
  if (!maps.length) return false;
  const content = document.createElement('div');
  content.className = 'game-map-board-editor';
  content.innerHTML = `<section class="game-map-board-preview"><header><strong>Tavolo puzzle</strong><small>La posizione serve a ricomporre il dungeon. Solo i pezzi visibili vengono mostrati ai giocatori.</small><button class="cb__ghost game-map-board-add" type="submit" name="map_board_action" value="add">＋ Aggiungi mappa</button></header><div data-map-board-preview>${maps.map((map) => `<article data-puzzle-preview="${escapeHtml(map.id)}" style="left:${(Number(map.puzzle_x) || 0) * 16.666}%;top:${(Number(map.puzzle_y) || 0) * 25}%;--puzzle-rotation:${Number(map.puzzle_rotation) || 0}deg"><img src="${escapeHtml(map.imageUrl || '')}" alt=""><span>${escapeHtml(map.title)}</span></article>`).join('')}</div></section><section class="game-map-board-list">${maps.map((map) => `<article class="game-map-board-card"><img src="${escapeHtml(map.imageUrl || '')}" alt=""><div class="game-map-board-card__body"><div class="game-map-board-card__heading"><strong>${escapeHtml(map.title)}</strong><button type="submit" name="map_board_action" value="edit:${escapeHtml(map.id)}">Modifica</button></div><label class="game-map-board-visible"><input type="checkbox" name="map_visible_${escapeHtml(map.id)}" ${map.is_player_visible ? 'checked' : ''}><span><strong>Visibile ai giocatori</strong><small>${map.is_player_visible ? 'Il pezzo è rivelato' : 'Il pezzo resta segreto'}</small></span></label><label class="game-map-board-active"><input type="radio" name="active_map" value="${escapeHtml(map.id)}" ${map.is_active ? 'checked' : ''}><span>Apri sul tavolo DM</span></label><div class="game-map-board-position"><label class="field"><span>Colonna</span><input type="number" min="0" max="5" step="1" name="map_x_${escapeHtml(map.id)}" value="${Number(map.puzzle_x) || 0}" data-map-position="x" data-map-id="${escapeHtml(map.id)}"></label><label class="field"><span>Riga</span><input type="number" min="0" max="5" step="1" name="map_y_${escapeHtml(map.id)}" value="${Number(map.puzzle_y) || 0}" data-map-position="y" data-map-id="${escapeHtml(map.id)}"></label><label class="field"><span>Rotazione</span><select name="map_rotation_${escapeHtml(map.id)}" data-map-position="rotation" data-map-id="${escapeHtml(map.id)}"><option value="0" ${Number(map.puzzle_rotation) === 0 ? 'selected' : ''}>0°</option><option value="90" ${Number(map.puzzle_rotation) === 90 ? 'selected' : ''}>90°</option><option value="180" ${Number(map.puzzle_rotation) === 180 ? 'selected' : ''}>180°</option><option value="270" ${Number(map.puzzle_rotation) === 270 ? 'selected' : ''}>270°</option></select></label></div><small class="game-map-board-card__fog">☁ Nebbia totale iniziale ${map.fog_initialized ? 'applicata' : 'non inizializzata'}</small></div></article>`).join('')}</section>`;
  const data = await openFormModal({
    title: 'Gestisci mappe e visibilità',
    submitLabel: 'Salva disposizione',
    cardClass: ['modal-card--game-room-map', 'modal-card--shortcut-size'],
    showCloseButton: true,
    content,
    onOpen: ({ fieldsEl }) => {
      fieldsEl.querySelectorAll('input[type="number"]').forEach((input) => attachNumberStepper(input, { min: 0, max: 5, decrementLabel: 'Sposta indietro', incrementLabel: 'Sposta avanti' }));
      const refreshPreview = (control) => {
        const preview = fieldsEl.querySelector(`[data-puzzle-preview="${control.dataset.mapId}"]`);
        if (!preview) return;
        const value = Number(control.value) || 0;
        if (control.dataset.mapPosition === 'rotation') preview.style.setProperty('--puzzle-rotation', `${value}deg`);
        else if (control.dataset.mapPosition === 'x') preview.style.left = `${value * 16.666}%`;
        else preview.style.top = `${value * 25}%`;
      };
      fieldsEl.querySelectorAll('[data-map-position]').forEach((control) => {
        control.addEventListener('input', () => refreshPreview(control));
        control.addEventListener('change', () => refreshPreview(control));
      });
      fieldsEl.querySelectorAll('.game-map-board-visible input').forEach((input) => input.addEventListener('change', () => {
        const copy = input.nextElementSibling?.querySelector('small');
        if (copy) copy.textContent = input.checked ? 'Il pezzo è rivelato' : 'Il pezzo resta segreto';
      }));
    }
  });
  if (!data) return null;
  const requestedAction = String(data.get('map_board_action') || 'save');
  if (requestedAction === 'add') return { action: 'add' };
  if (requestedAction.startsWith('edit:')) return { action: 'edit', mapId: requestedAction.slice(5) };
  setGlobalLoading(true);
  try {
    await Promise.all(maps.map((map) => configureGameMapPiece(roomId, map.id, {
      visible: data.get(`map_visible_${map.id}`) === 'on',
      puzzleX: data.get(`map_x_${map.id}`),
      puzzleY: data.get(`map_y_${map.id}`),
      rotation: data.get(`map_rotation_${map.id}`)
    })));
    const activeMapId = data.get('active_map');
    if (activeMapId) await activateGameMap(roomId, activeMapId);
    return { action: 'saved' };
  } finally {
    setGlobalLoading(false);
  }
}


async function openMapSettings(roomId, map, participants = [], overview = {}) {
  const width = Number(map.image_width_px) || 1;
  const height = Number(map.image_height_px) || 1;
  const cell = Number(map.grid_cell_size_px) || 64;
  const fact = (label, value, id = '') => `<div class="game-map-overview__fact"><small>${label}</small><strong ${id ? `data-overview="${id}"` : ''}>${value}</strong></div>`;
  const data = await openFormModal({
    title: `Modifica mappa · ${map.title}`,
    submitLabel: 'Salva modifiche',
    cardClass: ['modal-card--game-room-map', 'modal-card--shortcut-size'],
    content: `<div class="game-map-editor">
      <aside class="game-map-overview">
        <div class="game-map-overview__preview" style="--preview-ratio:${width} / ${height}">${map.imageUrl ? `<img src="${escapeHtml(map.imageUrl)}" alt="Anteprima della mappa">` : '<span aria-hidden="true">▦</span>'}<i class="game-map-overview__grid" data-overview-grid style="--cell-w:${(cell / width) * 100}%;--cell-h:${(cell / height) * 100}%;--grid-line:${escapeHtml(map.grid_color || '#000000')}"></i></div>
        <strong class="game-map-overview__title">${escapeHtml(map.title)}</strong>
        <div class="game-map-overview__facts">
          ${fact('Immagine', `${width} × ${height} px`)}
          ${fact('Griglia', `${Math.ceil(width / cell)} × ${Math.ceil(height / cell)} caselle`, 'grid')}
          ${fact('Pedine sulla mappa', overview.tokens ?? 0)}
          ${fact('Terreno (difficile / ostacoli)', overview.terrain ?? 0)}
          ${fact('Nebbia di guerra', `${overview.fog ?? 0} caselle`)}
        </div>
      </aside>
      <div class="game-map-editor__main">
        <section class="game-map-settings__section"><div class="game-map-settings__heading"><strong>Griglia</strong><small>Dimensione e aspetto delle caselle</small></div>
          <label class="field"><span>Dimensione delle celle (px)</span><input name="grid_cell_size" type="number" min="4" max="1000" step="1" value="${cell}" required></label>
          <fieldset class="game-map-color-picker"><legend>Colore</legend><div>${GRID_COLORS.map((color) => `<label><input type="radio" name="grid_color" value="${color.value}" ${String(map.grid_color).toUpperCase() === color.value ? 'checked' : ''}><span><i style="--grid-swatch:${color.value}"></i>${color.label}</span></label>`).join('')}</div></fieldset>
          <label class="game-map-grid-toggle"><input name="grid_visible" type="checkbox" value="true" ${map.grid_visible ? 'checked' : ''}><span><strong>Mostra griglia</strong><small>Nascondila senza perdere le impostazioni.</small></span></label>
        </section>
        <section class="game-map-settings__section game-map-new-map"><div class="game-map-settings__heading"><strong>Nuove mappe</strong><small>Usa un template pronto oppure carica una nuova immagine.</small></div>
          ${buildMapTemplatePicker({ templateField: 'new_map_template', pieceField: 'new_map_template_piece', emptyLabel: 'Carica un’immagine' })}
          <div class="game-map-new-map__custom" data-new-map-custom>
            <label class="game-map-dropzone"><strong>Scegli l’immagine</strong><small>PNG, JPG o WebP · massimo 15 MB</small><input type="file" name="new_map_image" accept="image/png,image/jpeg,image/webp"></label>
            <div class="game-map-new-map__fields"><label class="ui-field"><span class="ui-field__label">Nome nuova mappa</span><input class="ui-control" name="new_map_title" maxlength="120" placeholder="Es. Segrete del castello"></label><label class="field"><span>Dimensione celle (px)</span><input name="new_grid_cell_size" type="number" min="4" max="1000" step="1" value="64"></label></div>
          </div>
        </section>
      </div>
    </div>`,
    onOpen: ({ fieldsEl }) => {
      const size = fieldsEl.querySelector('[name="grid_cell_size"]');
      const colors = fieldsEl.querySelectorAll('[name="grid_color"]');
      const grid = fieldsEl.querySelector('[data-overview-grid]');
      const label = fieldsEl.querySelector('[data-overview="grid"]');
      const refresh = () => {
        const value = Math.max(4, Number(size.value) || cell);
        grid.style.setProperty('--cell-w', `${(value / width) * 100}%`);
        grid.style.setProperty('--cell-h', `${(value / height) * 100}%`);
        const checked = fieldsEl.querySelector('[name="grid_color"]:checked');
        if (checked) grid.style.setProperty('--grid-line', checked.value);
        label.textContent = `${Math.ceil(width / value)} × ${Math.ceil(height / value)} caselle`;
      };
      size.addEventListener('input', refresh);
      colors.forEach((input) => input.addEventListener('change', refresh));
      attachNumberStepper(size, { min: 4, max: 1000, decrementLabel: 'Riduci dimensione cella', incrementLabel: 'Aumenta dimensione cella' });
      attachNumberStepper(fieldsEl.querySelector('[name="new_grid_cell_size"]'), { min: 4, max: 1000, decrementLabel: 'Riduci dimensione cella', incrementLabel: 'Aumenta dimensione cella' });
      const customUpload = fieldsEl.querySelector('[data-new-map-custom]');
      bindMapTemplatePicker(fieldsEl, {
        templateField: 'new_map_template',
        onChange: (template) => { customUpload.hidden = Boolean(template); }
      });
      refresh();
    }
  });
  if (!data) return null;
  const template = getMapTemplate(data.get('new_map_template'));
  const templateMaps = selectedTemplateMaps(data, { templateField: 'new_map_template', pieceField: 'new_map_template_piece' });
  if (template) {
    if (!templateMaps.length) throw new Error('Seleziona almeno un pezzo del template.');
    await createMapsFromTemplate(roomId, templateMaps, createGameMap);
    return { mapChanged: true, participant: null };
  }
  const newFile = data.get('new_map_image');
  if (newFile instanceof File && newFile.size) {
    if (!/^image\/(?:png|jpe?g|webp)$/i.test(newFile.type)) throw new Error('Scegli un’immagine PNG, JPG o WebP.');
    if (newFile.size > 15 * 1024 * 1024) throw new Error('La mappa non può superare 15 MB.');
    const title = String(data.get('new_map_title') || '').trim();
    if (!title) throw new Error('Inserisci il nome della nuova mappa.');
    const { width, height } = await readMapDimensions(newFile);
    if (!width || !height || width > 12000 || height > 12000) throw new Error('La mappa deve avere dimensioni comprese tra 1 e 12.000 pixel.');
    if (!map.image_storage_path && !map.image_asset_path) await setGameMapImage({ roomId, mapId: map.id, file: newFile, width, height, gridCellSize: Number(data.get('new_grid_cell_size')) || 64 });
    else await createGameMap({ roomId, title, file: newFile, width, height, gridCellSize: Number(data.get('new_grid_cell_size')) || 64, gridVisible: true });
    return { mapChanged: true, participant: null };
  }
  const settings = {
    gridCellSize: Number(data.get('grid_cell_size')) || 64,
    gridColor: data.get('grid_color') || '#000000',
    gridVisible: data.get('grid_visible') === 'true',
    imageWidth: Number(map.image_width_px) || 1,
    imageHeight: Number(map.image_height_px) || 1
  };
  await updateGameMapSettings(roomId, map.id, settings);
  const participantIndex = data.get('token_participant');
  return {
    mapChanged: false,
    settings,
    participant: participantIndex === null ? null : participants[Number(participantIndex)] || null
  };
}

function roomTokenParticipants(lobby, state) {
  const activeCharacter = state.characters.find((character) => String(character.id) === String(state.activeCharacterId)) || state.characters[0] || null;
  const isMaster = String(lobby.room.master_user_id) === String(state.user.id);
  return [
    isMaster && activeCharacter ? { userId: state.user.id, characterId: activeCharacter.id, name: activeCharacter.name || 'Dungeon Master', imageUrl: sanitizeImageUrl(activeCharacter.data?.avatar_url || ''), hpCurrent: activeCharacter.data?.hp?.current, hpMax: activeCharacter.data?.hp?.max, speed: activeCharacter.data?.speed, isMaster: true } : null,
    ...lobby.members.map((member) => member.character ? ({ userId: member.user_id, characterId: member.character.id, name: member.character.name || member.display_name, imageUrl: sanitizeImageUrl(member.character.data?.avatar_url || ''), hpCurrent: member.character.data?.hp?.current, hpMax: member.character.data?.hp?.max, speed: member.character.data?.speed, isMaster: false }) : null)
  ].filter(Boolean);
}

function mapGridPosition(event, canvas, map) {
  const rect = canvas.getBoundingClientRect();
  const nativeWidth = Number(map.image_width_px) || 1;
  const nativeHeight = Number(map.image_height_px) || 1;
  const cell = Number(map.grid_cell_size_px) || 64;
  const pixelX = ((event.clientX - rect.left) / rect.width) * nativeWidth;
  const pixelY = ((event.clientY - rect.top) / rect.height) * nativeHeight;
  const gridX = Math.floor((pixelX - (Number(map.grid_offset_x_px) || 0)) / cell);
  const gridY = Math.floor((pixelY - (Number(map.grid_offset_y_px) || 0)) / cell);
  const columns = Math.max(Number(map.grid_columns) || 0, Math.ceil((nativeWidth - (Number(map.grid_offset_x_px) || 0)) / cell));
  const rows = Math.max(Number(map.grid_rows) || 0, Math.ceil((nativeHeight - (Number(map.grid_offset_y_px) || 0)) / cell));
  const valid = gridX >= 0 && gridY >= 0 && gridX < columns && gridY < rows;
  return { gridX, gridY, valid, nativeWidth, nativeHeight, cell };
}

export function tacticalRangeCells(map, token, radius, mapCells = [], movement = false) {
  const columns = Math.max(Number(map.grid_columns) || 0, Math.ceil(Number(map.image_width_px || 1) / Number(map.grid_cell_size_px || 64)));
  const rows = Math.max(Number(map.grid_rows) || 0, Math.ceil(Number(map.image_height_px || 1) / Number(map.grid_cell_size_px || 64)));
  const obstacles = new Set(mapCells.filter((cell) => cell.cell_type === 'obstacle').map((cell) => `${cell.grid_x}:${cell.grid_y}`));
  const difficult = new Set(mapCells.filter((cell) => cell.cell_type === 'difficult').map((cell) => `${cell.grid_x}:${cell.grid_y}`));
  const start = { x: Number(token.grid_x), y: Number(token.grid_y), cost: 0, diagonalParity: 0 };
  const queue = [start];
  const best = new Map([[`${start.x}:${start.y}:0`, 0]]);
  const reached = new Set();
  const result = [];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift();
    const currentStateKey = `${current.x}:${current.y}:${current.diagonalParity}`;
    if (best.get(currentStateKey) !== current.cost) continue;
    const positionKey = `${current.x}:${current.y}`;
    if (current.cost > 0 && !reached.has(positionKey)) {
      reached.add(positionKey);
      result.push({ gridX: current.x, gridY: current.y });
    }
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const x = current.x + dx; const y = current.y + dy; const key = `${x}:${y}`;
      if (x < 0 || y < 0 || x >= columns || y >= rows || obstacles.has(key)) continue;
      const isDiagonal = dx !== 0 && dy !== 0;
      const diagonalStepCost = isDiagonal && movement ? (current.diagonalParity === 0 ? 1 : 2) : 1;
      const terrainMultiplier = movement && difficult.has(key) ? 2 : 1;
      const cost = current.cost + diagonalStepCost * terrainMultiplier;
      const diagonalParity = isDiagonal && movement ? 1 - current.diagonalParity : current.diagonalParity;
      const stateKey = `${x}:${y}:${diagonalParity}`;
      if (cost > radius || (best.has(stateKey) && best.get(stateKey) <= cost)) continue;
      best.set(stateKey, cost); queue.push({ x, y, cost, diagonalParity });
    }
  }
  return result;
}

function renderTacticalRange(canvas, map, token, cells, kind) {
  const layer = canvas?.querySelector('[data-map-range-layer]');
  if (!layer || !token || !cells.length) return;
  const width = Number(map.image_width_px) || 1; const height = Number(map.image_height_px) || 1;
  const cell = Number(map.grid_cell_size_px) || 64; const offsetX = Number(map.grid_offset_x_px) || 0; const offsetY = Number(map.grid_offset_y_px) || 0;
  layer.innerHTML = cells.map((entry) => `<span class="game-map-range-cell game-map-range-cell--${kind}" style="left:${((offsetX + entry.gridX * cell) / width) * 100}%;top:${((offsetY + entry.gridY * cell) / height) * 100}%;width:${(cell / width) * 100}%;height:${(cell / height) * 100}%"></span>`).join('');
}

export async function renderGameRooms(container, options = {}) {
  const state = getState();
  if (!state.user) return () => {};
  const embedded = Boolean(options.roomId);
  if (!container.roomMenuBound) {
    container.roomMenuBound = true;
    container.addEventListener('click', (event) => {
      const list = container.querySelector('.game-room-menu__list');
      const trigger = event.target.closest('[data-room-menu]');
      const item = event.target.closest('[data-room-menu-target]');
      const setOpen = (open) => { if (list) list.hidden = !open; container.querySelector('[data-room-menu]')?.setAttribute('aria-expanded', String(open)); };
      if (trigger) { setOpen(list?.hidden); return; }
      if (item) { setOpen(false); container.querySelector(item.dataset.roomMenuTarget)?.click(); return; }
      if (list && !list.hidden && !event.target.closest('.game-room-menu')) setOpen(false);
    });
  }
  container.dataset.embeddedLobby = String(embedded);
  let selectedRoomId = null;
  let cleanupRealtime = null;
  let realtimeRefreshTimer = null;
  const showList = async () => {
    clearTimeout(realtimeRefreshTimer);
    realtimeRefreshTimer = null;
    cleanupRealtime?.(); cleanupRealtime = null;
    try {
      const rooms = await fetchGameRooms(state.user.id);
      renderRoomList(container, rooms, { selectedId: selectedRoomId, activeId: options.activeRoomId });
      const enterRoom = async (roomId, extra = {}) => {
        const known = rooms.find((entry) => String(entry.id) === String(roomId));
        return options.onEnterRoom ? options.onEnterRoom({ id: roomId, title: known?.title, isMaster: known?.isMaster, ...extra }) : showLobby(roomId);
      };
      container.querySelector('[data-create-room]')?.addEventListener('click', async () => {
        try { const room = await openCreateRoom(); if (room) await enterRoom(room.id, { isMaster: true, title: room.title }); }
        catch (error) { createToast(formatError(error), 'error'); }
      });
      container.querySelector('[data-join-room]')?.addEventListener('click', async () => {
        try { const roomId = await openJoinRoom(state); if (roomId) await enterRoom(roomId); }
        catch (error) { createToast(formatError(error), 'error'); }
      });
      container.querySelectorAll('[data-select-room]').forEach((card) => card.addEventListener('click', () => {
        selectedRoomId = String(card.dataset.selectRoom) === String(selectedRoomId) ? null : String(card.dataset.selectRoom);
        container.querySelectorAll('[data-select-room]').forEach((entry) => {
          const selected = String(entry.dataset.selectRoom) === String(selectedRoomId);
          entry.classList.toggle('is-selected', selected);
          entry.setAttribute('aria-pressed', String(selected));
        });
        options.onSelectionChange?.(rooms.find((entry) => String(entry.id) === selectedRoomId) || null);
      }));
      container.querySelectorAll('[data-select-room]').forEach((card) => card.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        card.click();
      }));
      options.onSelectionChange?.(null);
    } catch (error) {
      container.innerHTML = `<section class="game-rooms-page"><div class="game-room-error"><h1>Stanze di gioco</h1><p>${escapeHtml(formatError(error))}</p><button class="cb__ghost" type="button" data-room-retry>Riprova</button></div></section>`;
      container.querySelector('[data-room-retry]')?.addEventListener('click', () => { void showList(); });
    }
  };
  const leaveLobby = () => (embedded ? options.onExit?.() : showList());
  const showLobby = async (roomId) => {
    setGlobalLoading(true, { page: true });
    cleanupRealtime?.();
    try {
      let lobby = await fetchGameRoom(roomId);
      options.onLobbyLoaded?.(lobby.room);
      let sharedCreatures = [];
      if (String(lobby.room.master_user_id) === String(state.user.id)) {
        try { sharedCreatures = await fetchSharedGameCreatures(); }
        catch (error) { createToast(`Bestiario non disponibile: ${formatError(error)}`, 'error'); }
      }
      const online = new Set();
      const tokenSelections = new Map();
      let localSelectedTokenId = null;
      let mapZoom = 1;
      let pendingToken = null;
      let stagedTokens = [];
      let selectedStagedId = null;
      let creaturePaletteOpen = true;
      let selectedLobbyUserId = null;
      let selectedCreatureId = null;
      let selectedDmCharacterId = null;
      let creatureSearch = '';
      let focusTokenId = null;
      let tacticalMode = null;
      let selectedWeaponId = null;
      let terrainMode = null;
      let lightMode = false;
      const dragState = { active: false, pending: false };
      const LIGHT_DEFAULT_RADIUS = { dim: 9, normal: 6, bright: 3 };
      const openLightForm = async (light = null) => {
        const intensity = light?.intensity || 'normal';
        const radius = light ? Number(light.radius_m) : LIGHT_DEFAULT_RADIUS.normal;
        const option = (value, label, hint) => `<label class="ui-choice-card"><input class="ui-choice-card__input" type="radio" name="intensity" value="${value}" ${intensity === value ? 'checked' : ''}><span class="ui-choice-card__check" aria-hidden="true">✓</span><span class="ui-choice-card__text"><strong>${label}</strong><small>${hint}</small></span></label>`;
        const data = await openFormModal({
          title: light ? 'Modifica punto luce' : 'Nuovo punto luce',
          submitLabel: light ? 'Salva' : 'Aggiungi luce',
          content: `<div class="game-light-form"><fieldset class="game-light-form__types"><legend>Intensità</legend>${option('dim', 'Fioca', 'Penombra')}${option('normal', 'Luce', 'Illuminazione normale')}${option('bright', 'Intensa', 'Luce piena')}</fieldset><label class="field"><span>Raggio (metri)</span><input name="radius" type="number" min="1.5" max="150" step="1.5" value="${radius}" required></label>${light ? '<label class="game-map-grid-toggle"><input name="remove" type="checkbox" value="1"><span><strong>Rimuovi questo punto luce</strong></span></label>' : ''}</div>`,
          onOpen: ({ fieldsEl }) => {
            const size = fieldsEl.querySelector('[name="radius"]');
            if (!light) fieldsEl.querySelectorAll('[name="intensity"]').forEach((input) => input.addEventListener('change', () => { size.value = LIGHT_DEFAULT_RADIUS[input.value]; }));
          }
        });
        if (!data) return null;
        return { remove: data.get('remove') === '1', intensity: data.get('intensity') || 'normal', radiusMeters: Math.min(150, Math.max(1.5, Number(data.get('radius')) || LIGHT_DEFAULT_RADIUS.normal)) };
      };
      const editLight = async (lightId) => {
        const light = (lobby.mapLights || []).find((entry) => String(entry.id) === String(lightId));
        if (!light) return;
        try {
          const result = await openLightForm(light);
          if (!result) return;
          if (result.remove) {
            await deleteGameMapLight(roomId, light.id);
            lobby.mapLights = lobby.mapLights.filter((entry) => entry !== light);
            pushHistory({ type: 'light-remove', mapId: light.map_id, light });
          } else {
            const previous = { intensity: light.intensity, radiusMeters: Number(light.radius_m) };
            await updateGameMapLight(roomId, light.id, result);
            light.intensity = result.intensity;
            light.radius_m = result.radiusMeters;
            pushHistory({ type: 'light-edit', mapId: light.map_id, lightId: light.id, previous });
          }
          paint();
        } catch (error) { createToast(formatError(error), 'error'); }
      };
      const placeParticipant = async (participant, currentMap, gridX, gridY) => {
        const tokenIdsBefore = new Set(lobby.tokens.map((token) => String(token.id)));
        const previousToken = participant.tokenType === 'creature' ? null : lobby.tokens.find((token) => String(token.character_id) === String(participant.characterId));
        const previousPosition = previousToken ? { gridX: previousToken.grid_x, gridY: previousToken.grid_y } : null;
        try {
          if (participant.tokenType === 'creature') {
            await createCreatureMapToken({ roomId, mapId: currentMap.id, creature: participant, gridX, gridY });
          } else {
            const existingToken = lobby.tokens.find((token) => String(token.character_id) === String(participant.characterId));
            const isMaster = String(lobby.room.master_user_id) === String(state.user.id);
            if (isMaster && existingToken) await moveGameMapToken(roomId, currentMap.id, existingToken.id, gridX, gridY);
            else if (isMaster) await createCharacterMapToken({ roomId, mapId: currentMap.id, participant, gridX, gridY });
            else await placeOwnGameMapToken(roomId, currentMap.id, gridX, gridY);
          }
          if (participant.stageId) { stagedTokens = stagedTokens.filter((token) => token.stageId !== participant.stageId); selectedStagedId = null; }
          lobby = await fetchGameRoom(roomId);
          if (String(lobby.room.master_user_id) === String(state.user.id)) {
            const createdToken = lobby.tokens.find((token) => !tokenIdsBefore.has(String(token.id)));
            if (createdToken) pushHistory({ type: 'place', mapId: currentMap.id, tokenId: createdToken.id, staged: participant.stageId ? participant : null });
            else if (previousToken && previousPosition) pushHistory({ type: 'move', mapId: currentMap.id, tokenId: previousToken.id, from: previousPosition });
          }
          const placedToken = participant.tokenType === 'creature'
            ? null
            : lobby.tokens.find((token) => String(token.character_id) === String(participant.characterId));
          if (placedToken) {
            localSelectedTokenId = String(placedToken.id);
            tokenSelections.clear();
            tokenSelections.set(String(placedToken.id), [participant.name]);
            focusTokenId = String(placedToken.id);
          }
          paint();
          createToast(`Pedina di ${participant.name} posizionata`);
        } catch (error) { createToast(formatError(error), 'error'); }
      };
      const characterParticipant = (character) => ({ userId: state.user.id, characterId: character.id, id: character.id, name: character.name || 'Personaggio', imageUrl: sanitizeImageUrl(character.data?.avatar_url || ''), hpCurrent: character.data?.hp?.current, hpMax: character.data?.hp?.max, speed: character.data?.speed, isMaster: true, tokenType: 'character', paletteSource: 'dm-character' });
      const creatureParticipant = (creature) => ({ ...creature, sharedCreatureId: creature.id, tokenType: 'creature', paletteSource: 'creature' });
      const openTokenPicker = async () => {
        const rulesVersion = String(lobby.room.rules_version || '2014').includes('2024') ? '2024' : '2014';
        const picked = await pickTokens({
          characters: state.characters.map((character) => ({ id: character.id, name: character.name || 'Personaggio', imageUrl: character.data?.avatar_url || '' })),
          creatures: sharedCreatures,
          rulesVersion
        });
        if (!picked) return;
        const stamp = () => (globalThis.crypto?.randomUUID?.() || `stage-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
        picked.characters.forEach((id) => { const character = state.characters.find((entry) => String(entry.id) === String(id)); if (character) stagedTokens.push({ ...characterParticipant(character), stageId: stamp() }); });
        picked.creatures.forEach(({ id, qty }) => { const creature = sharedCreatures.find((entry) => String(entry.id) === String(id)); if (creature) for (let copy = 0; copy < qty; copy += 1) stagedTokens.push({ ...creatureParticipant(creature), stageId: stamp() }); });
        creaturePaletteOpen = true;
        paint();
        createToast(`${picked.characters.length + picked.creatures.reduce((sum, entry) => sum + entry.qty, 0)} pedine pronte da posizionare`);
      };
      const participantFromCard = (card) => {
        if (card.dataset.stagedId) return stagedTokens.find((token) => String(token.stageId) === String(card.dataset.stagedId)) || null;
        if (card.dataset.creatureId) {
          const creature = sharedCreatures.find((entry) => String(entry.id) === String(card.dataset.creatureId));
          return creature ? { ...creature, sharedCreatureId: creature.id, tokenType: 'creature', paletteSource: 'creature' } : null;
        }
        const character = state.characters.find((entry) => String(entry.id) === String(card.dataset.dmCharacterId));
        return character ? { userId: state.user.id, characterId: character.id, id: character.id, name: character.name || 'Personaggio', imageUrl: sanitizeImageUrl(character.data?.avatar_url || ''), hpCurrent: character.data?.hp?.current, hpMax: character.data?.hp?.max, speed: character.data?.speed, isMaster: true, tokenType: 'character', paletteSource: 'dm-character' } : null;
      };
      // Drag a palette card onto the map to place it in one gesture.
      const bindPaletteDrag = () => {
        container.querySelectorAll('[data-staged-id]').forEach((card) => card.addEventListener('pointerdown', (event) => {
          if (event.button !== 0) return;
          const participant = participantFromCard(card);
          if (!participant) return;
          const startX = event.clientX;
          const startY = event.clientY;
          let ghost = null;
          const move = (moveEvent) => {
            if (!ghost && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 8) {
              dragState.active = true;
              ghost = document.createElement('div');
              ghost.className = 'game-map-drag-ghost';
              ghost.textContent = String(participant.name).slice(0, 2).toUpperCase();
              const image = sanitizeImageUrl(participant.imageUrl || '');
              if (image) ghost.style.backgroundImage = `url("${image}")`;
              document.body.append(ghost);
              container.querySelector('[data-map-canvas]')?.classList.add('is-drop-target');
            }
            if (ghost) { ghost.style.left = `${moveEvent.clientX}px`; ghost.style.top = `${moveEvent.clientY}px`; }
          };
          const up = async (upEvent) => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            if (!ghost) return;
            ghost.remove();
            container.querySelector('[data-map-canvas]')?.classList.remove('is-drop-target');
            card.dataset.suppressCreatureClick = 'true';
            const canvas = container.querySelector('[data-map-canvas]');
            const currentMap = lobby.maps.find((map) => map.is_active);
            const overMap = canvas && document.elementFromPoint(upEvent.clientX, upEvent.clientY)?.closest('[data-map-canvas]');
            dragState.active = false;
            if (overMap && currentMap) {
              const position = mapGridPosition(upEvent, canvas, currentMap);
              if (position.valid) { dragState.pending = false; await placeParticipant(participant, currentMap, position.gridX, position.gridY); return; }
              createToast('Rilascia la pedina su una casella della griglia', 'error');
            }
            if (dragState.pending) { dragState.pending = false; paint(); }
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }));
      };
      // Last DM edits (terrain, fog, token moves) that can be reverted from the footer.
      const history = [];
      const pushHistory = (entry) => { history.push(entry); if (history.length > 30) history.shift(); };
      const undoLast = async () => {
        const entry = history.pop();
        if (!entry) return;
        try {
          if (entry.type === 'cells') {
            const groups = new Map();
            entry.cells.forEach((cell) => groups.set(cell.previousType || '', [...(groups.get(cell.previousType || '') || []), cell]));
            for (const [type, cells] of groups) await paintGameMapCells({ roomId, mapId: entry.mapId, cells, cellType: type || null });
            const touched = new Set(entry.cells.map((cell) => `${cell.gridX},${cell.gridY}`));
            lobby.mapCells = (lobby.mapCells || []).filter((cell) => !touched.has(`${cell.grid_x},${cell.grid_y}`));
            entry.cells.filter((cell) => cell.previousType).forEach((cell) => lobby.mapCells.push({ id: `pending-cell-${cell.gridX}-${cell.gridY}`, room_id: roomId, map_id: entry.mapId, grid_x: cell.gridX, grid_y: cell.gridY, cell_type: cell.previousType }));
          } else if (entry.type === 'light-add') {
            await deleteGameMapLight(roomId, entry.lightId);
            lobby.mapLights = (lobby.mapLights || []).filter((light) => String(light.id) !== String(entry.lightId));
          } else if (entry.type === 'light-remove') {
            const restored = await addGameMapLight({ roomId, mapId: entry.mapId, gridX: entry.light.grid_x, gridY: entry.light.grid_y, intensity: entry.light.intensity, radiusMeters: Number(entry.light.radius_m) });
            lobby.mapLights = [...(lobby.mapLights || []), restored];
          } else if (entry.type === 'light-edit') {
            await updateGameMapLight(roomId, entry.lightId, entry.previous);
            const light = (lobby.mapLights || []).find((candidate) => String(candidate.id) === String(entry.lightId));
            if (light) { light.intensity = entry.previous.intensity; light.radius_m = entry.previous.radiusMeters; }
          } else if (entry.type === 'place') {
            await deleteGameMapToken(roomId, entry.mapId, entry.tokenId);
            lobby.tokens = lobby.tokens.filter((token) => String(token.id) !== String(entry.tokenId));
            if (entry.staged) stagedTokens.push(entry.staged);
          } else if (entry.type === 'transfer') {
            await transferGameMapToken(roomId, entry.tokenId, entry.fromMapId, entry.from.gridX, entry.from.gridY);
            await activateGameMap(roomId, entry.fromMapId);
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            localSelectedTokenId = String(entry.tokenId);
            tokenSelections.clear();
            tokenSelections.set(String(entry.tokenId), ['Dungeon Master']);
            focusTokenId = String(entry.tokenId);
          } else {
            await moveGameMapToken(roomId, entry.mapId, entry.tokenId, entry.from.gridX, entry.from.gridY);
            const token = lobby.tokens.find((candidate) => String(candidate.id) === String(entry.tokenId));
            if (token) { token.grid_x = entry.from.gridX; token.grid_y = entry.from.gridY; }
          }
          paint();
        } catch (error) {
          history.push(entry);
          createToast(formatError(error), 'error');
        }
      };
      const finishDrag = () => {
        dragState.active = false;
        if (dragState.pending) { dragState.pending = false; paint(); }
      };
      const publishFooterTools = () => {
        const seen = new Set();
        const tools = [];
        container.querySelectorAll('[data-terrain-mode], [data-light-mode], [data-tactical-mode]').forEach((button) => {
          const glyph = button.querySelector('span')?.textContent.trim() || '';
          const label = button.matches('[data-delete-map]') ? 'Elimina mappa' : (button.textContent.replace(glyph, '').replace(/\s+/g, ' ').trim() || button.getAttribute('aria-label') || '');
          if (!label || seen.has(label)) return;
          seen.add(label);
          tools.push({ key: button.dataset.terrainMode || button.dataset.tacticalMode || (button.matches('[data-light-mode]') ? 'light' : '') || (button.matches('[data-position-token]') ? 'tokens' : ''), side: button.matches('[data-position-token]') ? 'start' : '', label, glyph: glyph || (button.matches('[data-delete-map]') ? '×' : button.matches('[data-terrain-mode]') ? '▦' : '•'), active: button.classList.contains('is-active'), danger: button.matches('[data-delete-map]'), onClick: () => button.click() });
        });
        if (String(lobby.room.master_user_id) === String(state.user.id)) tools.push({ key: 'undo', side: 'end', disabled: !history.length, label: history.length ? `Annulla (${history.length})` : 'Annulla', glyph: '↶', onClick: () => { void undoLast(); } });
        setFooterRoomTools(tools);
      };
      const paint = () => {
        if (dragState.active) { dragState.pending = true; return; }
        const previousViewport = container.querySelector('[data-map-viewport]');
        const previousScroll = previousViewport ? { left: previousViewport.scrollLeft, top: previousViewport.scrollTop } : null;
        const activeCharacter = state.characters.find((character) => String(character.id) === String(state.activeCharacterId)) || state.characters[0] || null;
        const masterCharacter = String(lobby.room.master_user_id) === String(state.user.id) ? activeCharacter : null;
        const dmCharacters = String(lobby.room.master_user_id) === String(state.user.id) ? state.characters.map((character) => ({ userId: state.user.id, characterId: character.id, id: character.id, name: character.name || 'Personaggio', imageUrl: sanitizeImageUrl(character.data?.avatar_url || ''), hpCurrent: character.data?.hp?.current, hpMax: character.data?.hp?.max, speed: character.data?.speed, isMaster: true, tokenType: 'character' })) : [];
        const equippedWeapons = (state.cache?.items || []).filter((item) => item.category === 'weapon' && item.equipable && ((Array.isArray(item.equip_slots) && item.equip_slots.length) || item.equip_slot));
        if (!selectedWeaponId && equippedWeapons.length) selectedWeaponId = String(equippedWeapons[0].id);
        renderLobby(container, lobby, state.user.id, online, masterCharacter, tokenSelections, { creaturePaletteOpen, stagedTokens, selectedStagedId, sharedCreatures, dmCharacters, selectedLobbyUserId, selectedCreatureId, selectedDmCharacterId, selectedMapTokenId: localSelectedTokenId, creatureSearch, tacticalMode, selectedWeaponId, weaponOptions: equippedWeapons, terrainMode, lightMode });
        const syncMapZoom = () => {
          const canvas = container.querySelector('[data-map-canvas]');
          const viewport = container.querySelector('[data-map-viewport]');
          const output = container.querySelector('[data-map-zoom]');
          if (canvas && viewport) {
            const nativeWidth = Number(canvas.dataset.nativeWidth) || 1;
            const nativeHeight = Number(canvas.dataset.nativeHeight) || 1;
            // Il 100% riempie l'intero pannello: la dimensione eccedente resta scrollabile.
            const fitScale = Math.max(.01, viewport.clientWidth / nativeWidth, viewport.clientHeight / nativeHeight);
            const scaledWidth = nativeWidth * fitScale * mapZoom;
            const scaledHeight = nativeHeight * fitScale * mapZoom;
            canvas.style.width = `${scaledWidth}px`;
            canvas.style.height = `${scaledHeight}px`;
            canvas.style.transform = 'none';
            const stage = container.querySelector('[data-map-stage]');
            if (stage) {
              stage.style.setProperty('--map-stage-width', `${scaledWidth}px`);
              stage.style.setProperty('--map-stage-height', `${scaledHeight}px`);
            }
          }
          if (output) output.textContent = `${Math.round(mapZoom * 100)}%`;
        };
        container.querySelector('[data-map-zoom-in]')?.addEventListener('click', () => { mapZoom = Math.min(2.5, mapZoom + .25); syncMapZoom(); });
        container.querySelector('[data-map-zoom-out]')?.addEventListener('click', () => { mapZoom = Math.max(.5, mapZoom - .25); syncMapZoom(); });
        container.querySelector('[data-map-fit]')?.addEventListener('click', () => {
          const viewport = container.querySelector('[data-map-viewport]');
          mapZoom = 1;
          viewport?.scrollTo({ top: 0, left: 0 }); syncMapZoom();
        });
        const mapCanvas = container.querySelector('[data-map-canvas]');
        if (pendingToken && mapCanvas) {
          mapCanvas.classList.add('is-placing-token');
          container.querySelector('.game-room-map-panel')?.insertAdjacentHTML('beforeend', `<div class="game-map-placement-overlay" role="status"><span aria-hidden="true">⌖</span><div><strong>Posiziona ${escapeHtml(pendingToken.name)}</strong><small>Seleziona una casella libera sulla mappa</small></div></div>`);
          mapCanvas.addEventListener('click', async (event) => {
            if (event.target.closest('.game-map-token')) return;
            const currentMap = lobby.maps.find((map) => map.is_active);
            if (!currentMap || !pendingToken) return;
            const { gridX, gridY, valid } = mapGridPosition(event, mapCanvas, currentMap);
            if (!valid) {
              createToast('Seleziona una casella valida della griglia', 'error');
              return;
            }
            const participant = pendingToken;
            pendingToken = null;
            await placeParticipant(participant, currentMap, gridX, gridY);
          });
        }
        const currentMapForDrag = lobby.maps.find((map) => map.is_active);
        if (mapCanvas && currentMapForDrag) {
          const selectedMapToken = lobby.tokens.find((token) => String(token.id) === String(localSelectedTokenId));
          if (selectedMapToken && tacticalMode) {
            const selectedCharacter = state.characters.find((character) => String(character.id) === String(selectedMapToken.character_id));
            if (tacticalMode === 'movement') {
              const speedMeters = Math.max(1.5, Number(selectedCharacter?.data?.speed ?? selectedMapToken.token_data?.speed_m ?? 9));
              const cells = tacticalRangeCells(currentMapForDrag, selectedMapToken, Math.floor(speedMeters / 1.5), lobby.mapCells || [], true);
              renderTacticalRange(mapCanvas, currentMapForDrag, selectedMapToken, cells, 'movement');
            } else if (tacticalMode === 'attack') {
              const weapon = String(selectedMapToken.owner_user_id) === String(state.user.id)
                ? (state.cache?.items || []).find((item) => String(item.id) === String(selectedWeaponId))
                : null;
              const rangeMeters = weapon?.weapon_range === 'ranged' || weapon?.range_normal
                ? Number(weapon.range_normal) || 1.5
                : Number(weapon?.melee_range) || 1.5;
              const cells = tacticalRangeCells(currentMapForDrag, selectedMapToken, Math.max(1, Math.ceil(rangeMeters / 1.5)), lobby.mapCells || [], false);
              renderTacticalRange(mapCanvas, currentMapForDrag, selectedMapToken, cells, 'attack');
            }
          }
          if (String(lobby.room.master_user_id) === String(state.user.id) && lightMode) {
            mapCanvas.classList.add('is-placing-light');
            mapCanvas.addEventListener('click', async (event) => {
              if (event.target.closest('.game-map-token, [data-light-id]')) return;
              const position = mapGridPosition(event, mapCanvas, currentMapForDrag);
              if (!position.valid) return;
              try {
                const result = await openLightForm();
                if (!result) return;
                const created = await addGameMapLight({ roomId, mapId: currentMapForDrag.id, gridX: position.gridX, gridY: position.gridY, intensity: result.intensity, radiusMeters: result.radiusMeters });
                lobby.mapLights = [...(lobby.mapLights || []), created];
                pushHistory({ type: 'light-add', mapId: currentMapForDrag.id, lightId: created.id });
                paint();
              } catch (error) { createToast(formatError(error), 'error'); }
            });
          }
          if (String(lobby.room.master_user_id) === String(state.user.id) && terrainMode) {
            mapCanvas.classList.add('is-editing-terrain');
            let painting = null;
            const placePreview = (element, position) => {
              const offsetX = Number(currentMapForDrag.grid_offset_x_px) || 0;
              const offsetY = Number(currentMapForDrag.grid_offset_y_px) || 0;
              element.style.left = `${((offsetX + position.gridX * position.cell) / position.nativeWidth) * 100}%`;
              element.style.top = `${((offsetY + position.gridY * position.cell) / position.nativeHeight) * 100}%`;
              element.style.width = `${(position.cell / position.nativeWidth) * 100}%`;
              element.style.height = `${(position.cell / position.nativeHeight) * 100}%`;
            };
            const addCell = (event) => {
              const position = mapGridPosition(event, mapCanvas, currentMapForDrag);
              const key = `${position.gridX},${position.gridY}`;
              if (!position.valid || painting.has(key)) return;
              const preview = document.createElement('span');
              preview.className = `game-map-paint-preview game-map-paint-preview--${terrainMode}`;
              placePreview(preview, position);
              mapCanvas.append(preview);
              painting.set(key, { gridX: position.gridX, gridY: position.gridY, preview });
            };
            mapCanvas.addEventListener('pointerdown', (event) => {
              if (event.button !== 0 || event.target.closest('.game-map-token')) return;
              event.preventDefault(); event.stopPropagation();
              dragState.active = true;
              painting = new Map();
              mapCanvas.setPointerCapture(event.pointerId);
              addCell(event);
            }, { capture: true });
            mapCanvas.addEventListener('pointermove', (event) => { if (painting) addCell(event); });
            const commit = async () => {
              if (!painting) return;
              const painted = [...painting.values()];
              painting = null;
              painted.forEach((cell) => cell.preview.remove());
              const cellType = terrainMode === 'erase' ? null : terrainMode;
              const previousCells = painted.map((cell) => ({ gridX: cell.gridX, gridY: cell.gridY, previousType: (lobby.mapCells || []).find((entry) => Number(entry.grid_x) === cell.gridX && Number(entry.grid_y) === cell.gridY)?.cell_type || null }));
              try {
                await paintGameMapCells({ roomId, mapId: currentMapForDrag.id, cells: painted, cellType });
                pushHistory({ type: 'cells', mapId: currentMapForDrag.id, cells: previousCells });
                const touched = new Set(painted.map((cell) => `${cell.gridX},${cell.gridY}`));
                lobby.mapCells = (lobby.mapCells || []).filter((cell) => !touched.has(`${cell.grid_x},${cell.grid_y}`));
                if (cellType) painted.forEach((cell) => lobby.mapCells.push({ id: `pending-cell-${cell.gridX}-${cell.gridY}`, room_id: roomId, map_id: currentMapForDrag.id, grid_x: cell.gridX, grid_y: cell.gridY, cell_type: cellType }));
              } catch (error) { createToast(formatError(error), 'error'); }
              dragState.active = false;
              dragState.pending = false;
              paint();
            };
            mapCanvas.addEventListener('pointerup', () => { void commit(); });
            mapCanvas.addEventListener('pointercancel', () => { void commit(); });
          }
          const ownRoomMember = lobby.members.find((member) => String(member.user_id) === String(state.user.id));
          const currentPresenceName = ownRoomMember?.display_name || (String(lobby.room.master_user_id) === String(state.user.id) ? 'Dungeon Master' : 'Giocatore');
          const selectToken = (tokenId) => {
            const nextTokenId = localSelectedTokenId === String(tokenId) ? null : String(tokenId);
            tacticalMode = null;
            localSelectedTokenId = nextTokenId;
            tokenSelections.clear();
            if (nextTokenId) tokenSelections.set(nextTokenId, [currentPresenceName]);
            void cleanupRealtime?.updatePresence?.({ selectedTokenId: nextTokenId, selectedAt: Date.now() });
            paint();
          };
          const clearSelectionForDrag = () => {
            tacticalMode = null;
            localSelectedTokenId = null;
            tokenSelections.clear();
            container.querySelectorAll('.game-map-token.is-selected').forEach((token) => {
              token.classList.remove('is-selected');
              token.querySelector('.game-map-token__selection')?.remove();
              token.querySelector('.game-map-token__detail-action')?.remove();
              token.querySelector('.game-map-token__selected-actions')?.remove();
            });
            container.querySelector('[data-map-range-layer]')?.replaceChildren();
            container.querySelector('[data-tactical-actions]')?.remove();
            void cleanupRealtime?.updatePresence?.({ selectedTokenId: null, selectedAt: Date.now() });
          };
          container.querySelectorAll('.game-map-token').forEach((tokenElement) => {
            tokenElement.addEventListener('contextmenu', (event) => event.preventDefault());
            tokenElement.addEventListener('click', (event) => {
              event.stopPropagation();
              if (tokenElement.dataset.suppressClick === 'true') {
                delete tokenElement.dataset.suppressClick;
                return;
              }
              selectToken(tokenElement.dataset.mapTokenId);
            });
          });
          if (!pendingToken) mapCanvas.addEventListener('click', (event) => {
            if (event.target.closest('.game-map-token')) return;
            tokenSelections.clear();
            localSelectedTokenId = null;
            tacticalMode = null;
            void cleanupRealtime?.updatePresence?.({ selectedTokenId: null, selectedAt: Date.now() });
            paint();
          });
          container.querySelectorAll('[data-remove-map-token]').forEach((button) => button.addEventListener('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const tokenElement = button.closest('[data-map-token-id]');
            const token = lobby.tokens.find((entry) => String(entry.id) === String(tokenElement?.dataset.mapTokenId));
            if (!token || !await openConfirmModal({ title: `Rimuovere ${token.name}?`, message: 'La pedina verrà rimossa dalla griglia.', confirmLabel: 'Rimuovi pedina' })) return;
            try {
              await deleteGameMapToken(roomId, currentMapForDrag.id, token.id);
              lobby.tokens = lobby.tokens.filter((entry) => String(entry.id) !== String(token.id));
              tokenSelections.clear();
              localSelectedTokenId = null;
              void cleanupRealtime?.updatePresence?.({ selectedTokenId: null, selectedAt: Date.now() });
              paint();
              createToast('Pedina rimossa dalla griglia');
            } catch (error) { createToast(formatError(error), 'error'); }
          }));
          container.querySelectorAll('[data-token-details]').forEach((button) => button.addEventListener('click', async (event) => {
            event.preventDefault(); event.stopPropagation();
            const tokenElement = button.closest('[data-map-token-id]');
            const token = lobby.tokens.find((entry) => String(entry.id) === String(tokenElement?.dataset.mapTokenId));
            if (!token) return;
            if (String(lobby.room.master_user_id) !== String(state.user.id) || lobby.maps.length < 2) { openTokenQuickDetail(token); return; }
            const data = await openFormModal({ title: `Gestisci ${token.name}`, submitLabel: 'Sposta pedina', showCloseButton: true, content: `<div class="game-token-map-transfer">${token.image_url ? `<img src="${escapeHtml(sanitizeImageUrl(token.image_url))}" alt="">` : '<i>♟</i>'}<label class="field"><span>Mappa di destinazione</span><select name="target_map">${lobby.maps.map((map) => `<option value="${escapeHtml(map.id)}" ${String(map.id) === String(token.map_id) ? 'selected' : ''}>${escapeHtml(map.title)}</option>`).join('')}</select></label><small>La pedina verrà posizionata nella prima casella della nuova mappa.</small></div>` });
            const targetMapId = data?.get('target_map');
            if (!targetMapId || String(targetMapId) === String(token.map_id)) return;
            const transferOrigin = { mapId: token.map_id, gridX: token.grid_x, gridY: token.grid_y };
            try {
              await transferGameMapToken(roomId, token.id, targetMapId);
              await activateGameMap(roomId, targetMapId);
              pushHistory({ type: 'transfer', tokenId: token.id, fromMapId: transferOrigin.mapId, toMapId: targetMapId, from: { gridX: transferOrigin.gridX, gridY: transferOrigin.gridY } });
              lobby = await fetchGameRoom(roomId);
              mapZoom = 1;
              localSelectedTokenId = String(token.id);
              tokenSelections.clear();
              tokenSelections.set(String(token.id), ['Dungeon Master']);
              focusTokenId = String(token.id);
              paint();
              createToast('Pedina spostata: ora stai visualizzando la mappa di destinazione');
            }
            catch (error) { createToast(formatError(error), 'error'); }
          }));
          container.querySelectorAll('.game-map-token.is-draggable').forEach((tokenElement) => {
            let dragPosition = null;
            let hasMoved = false;
            const originalLeft = tokenElement.style.left;
            const originalTop = tokenElement.style.top;
            const dropTarget = document.createElement('span');
            dropTarget.className = 'game-map-drop-target';
            const updateDropTarget = (position) => {
              const offsetX = Number(currentMapForDrag.grid_offset_x_px) || 0;
              const offsetY = Number(currentMapForDrag.grid_offset_y_px) || 0;
              dropTarget.style.left = `${((offsetX + position.gridX * position.cell) / position.nativeWidth) * 100}%`;
              dropTarget.style.top = `${((offsetY + position.gridY * position.cell) / position.nativeHeight) * 100}%`;
              dropTarget.style.width = `${(position.cell / position.nativeWidth) * 100}%`;
              dropTarget.style.height = `${(position.cell / position.nativeHeight) * 100}%`;
            };
            tokenElement.addEventListener('pointerdown', (event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.stopPropagation();
              hasMoved = false;
              dragState.active = true;
              dragPosition = mapGridPosition(event, mapCanvas, currentMapForDrag);
              if (dragPosition.valid) {
                updateDropTarget(dragPosition);
                mapCanvas.append(dropTarget);
              }
              tokenElement.setPointerCapture(event.pointerId);
              tokenElement.classList.add('is-dragging');
            });
            tokenElement.addEventListener('pointermove', (event) => {
              if (!tokenElement.hasPointerCapture(event.pointerId)) return;
              const next = mapGridPosition(event, mapCanvas, currentMapForDrag);
              if (!next.valid) return;
              if (!hasMoved) clearSelectionForDrag();
              hasMoved = true;
              dragPosition = next;
              updateDropTarget(next);
              const offsetX = Number(currentMapForDrag.grid_offset_x_px) || 0;
              const offsetY = Number(currentMapForDrag.grid_offset_y_px) || 0;
              tokenElement.style.left = `${((offsetX + next.gridX * next.cell) / next.nativeWidth) * 100}%`;
              tokenElement.style.top = `${((offsetY + next.gridY * next.cell) / next.nativeHeight) * 100}%`;
            });
            tokenElement.addEventListener('pointerup', async (event) => {
              if (!tokenElement.hasPointerCapture(event.pointerId)) { finishDrag(); return; }
              tokenElement.releasePointerCapture(event.pointerId);
              tokenElement.classList.remove('is-dragging');
              dropTarget.remove();
              if (hasMoved) tokenElement.dataset.suppressClick = 'true';
              if (!hasMoved || !dragPosition?.valid) { finishDrag(); return; }
              const token = lobby.tokens.find((entry) => String(entry.id) === String(tokenElement.dataset.mapTokenId));
              if (!token || (Number(token.grid_x) === dragPosition.gridX && Number(token.grid_y) === dragPosition.gridY)) { finishDrag(); return; }
              const previous = { gridX: token.grid_x, gridY: token.grid_y };
              token.grid_x = dragPosition.gridX;
              token.grid_y = dragPosition.gridY;
              try {
                await moveGameMapToken(roomId, currentMapForDrag.id, token.id, dragPosition.gridX, dragPosition.gridY);
                if (String(lobby.room.master_user_id) === String(state.user.id)) { pushHistory({ type: 'move', mapId: currentMapForDrag.id, tokenId: token.id, from: previous }); publishFooterTools(); }
              } catch (error) {
                token.grid_x = previous.gridX;
                token.grid_y = previous.gridY;
                tokenElement.style.left = originalLeft;
                tokenElement.style.top = originalTop;
                createToast(formatError(error), 'error');
              }
              finishDrag();
            });
            tokenElement.addEventListener('pointercancel', () => {
              finishDrag();
              tokenElement.classList.remove('is-dragging');
              dropTarget.remove();
              tokenElement.style.left = originalLeft;
              tokenElement.style.top = originalTop;
            });
          });
        }
        syncMapZoom();
        publishFooterTools();
        bindPaletteDrag();
        if (previousScroll || focusTokenId) requestAnimationFrame(() => {
          const nextViewport = container.querySelector('[data-map-viewport]');
          const focusedToken = focusTokenId ? container.querySelector(`[data-map-token-id="${CSS.escape(focusTokenId)}"]`) : null;
          if (nextViewport && focusedToken) {
            const viewportRect = nextViewport.getBoundingClientRect();
            const tokenRect = focusedToken.getBoundingClientRect();
            nextViewport.scrollBy({ left: tokenRect.left + tokenRect.width / 2 - viewportRect.left - viewportRect.width / 2, top: tokenRect.top + tokenRect.height / 2 - viewportRect.top - viewportRect.height / 2, behavior: 'smooth' });
            focusTokenId = null;
          } else if (nextViewport && previousScroll) nextViewport.scrollTo({ left: previousScroll.left, top: previousScroll.top, behavior: 'auto' });
        });
        container.querySelector('[data-room-list]')?.addEventListener('click', () => { void leaveLobby(); });
        container.querySelector('[data-copy-invite]')?.addEventListener('click', async () => { await navigator.clipboard.writeText(lobby.room.invite_code); createToast('Codice copiato'); });
        container.querySelector('[data-rotate-invite]')?.addEventListener('click', async () => { try { lobby.room.invite_code = await rotateGameRoomInvite(roomId); paint(); createToast('Codice rigenerato'); } catch (error) { createToast(formatError(error), 'error'); } });
        container.querySelector('[data-delete-room]')?.addEventListener('click', async () => {
          if (!await openConfirmModal({ title: 'Eliminare la sessione?', message: 'La stanza, le mappe e tutte le pedine verranno eliminate definitivamente.', confirmLabel: 'Elimina sessione' })) return;
          try { cleanupRealtime?.(); cleanupRealtime = null; await deleteGameRoom(roomId); createToast('Sessione eliminata'); await leaveLobby(); }
          catch (error) { createToast(formatError(error), 'error'); }
        });
        container.querySelector('[data-leave-room]')?.addEventListener('click', async () => { if (!await openConfirmModal({ title: 'Uscire dalla stanza?', message: 'Potrai rientrare soltanto usando nuovamente il codice.', confirmLabel: 'Esci' })) return; await leaveGameRoom(roomId); await leaveLobby(); });
        container.querySelectorAll('[data-kick-member]').forEach((button) => button.addEventListener('click', async () => { if (!await openConfirmModal({ title: 'Espelli giocatore?', message: 'Il giocatore non potrà rientrare con lo stesso codice.', confirmLabel: 'Espelli' })) return; await kickGameRoomMember(roomId, button.dataset.kickMember); lobby = await fetchGameRoom(roomId); paint(); }));
        container.querySelector('[data-position-token]')?.addEventListener('click', () => { void openTokenPicker(); });
        container.querySelector('[data-open-token-picker]')?.addEventListener('click', () => { void openTokenPicker(); });
        container.querySelectorAll('[data-staged-id]').forEach((button) => button.addEventListener('click', () => {
          if (button.dataset.suppressCreatureClick === 'true') { delete button.dataset.suppressCreatureClick; return; }
          const token = stagedTokens.find((entry) => String(entry.stageId) === String(button.dataset.stagedId));
          if (!token) return;
          const same = String(selectedStagedId) === String(token.stageId);
          selectedStagedId = same ? null : token.stageId;
          pendingToken = same ? null : token;
          paint();
          if (!same) createToast(`Tocca una casella per posizionare ${token.name}`);
        }));
        container.querySelectorAll('[data-remove-staged]').forEach((button) => button.addEventListener('click', () => {
          stagedTokens = stagedTokens.filter((entry) => String(entry.stageId) !== String(button.dataset.removeStaged));
          if (pendingToken?.stageId === button.dataset.removeStaged) { pendingToken = null; selectedStagedId = null; }
          paint();
        }));
        container.querySelector('[data-close-creature-palette]')?.addEventListener('click', () => {
          creaturePaletteOpen = false;
          selectedCreatureId = null;
          selectedDmCharacterId = null;
          if (pendingToken?.paletteSource) pendingToken = null;
          paint();
        });
        container.querySelector('[data-creature-search]')?.addEventListener('input', (event) => {
          creatureSearch = event.currentTarget.value;
          const query = creatureSearch.trim().toLocaleLowerCase('it');
          container.querySelectorAll('.game-room-creature-card').forEach((card) => {
            card.hidden = Boolean(query) && !card.textContent.toLocaleLowerCase('it').includes(query);
          });
        });
        container.querySelectorAll('[data-placed-token-id]').forEach((button) => button.addEventListener('click', () => {
          const tokenId = String(button.dataset.placedTokenId);
          const nextTokenId = localSelectedTokenId === tokenId ? null : tokenId;
          localSelectedTokenId = nextTokenId;
          tokenSelections.clear();
          if (nextTokenId) {
            tokenSelections.set(nextTokenId, ['Dungeon Master']);
            focusTokenId = nextTokenId;
          }
          void cleanupRealtime?.updatePresence?.({ selectedTokenId: nextTokenId, selectedAt: Date.now() });
          paint();
        }));
        container.querySelectorAll('[data-creature-id]').forEach((button) => button.addEventListener('click', () => {
          if (button.dataset.suppressCreatureClick === 'true') { delete button.dataset.suppressCreatureClick; return; }
          const creature = sharedCreatures.find((entry) => String(entry.id) === String(button.dataset.creatureId));
          if (!creature) return;
          const isSameCreature = String(selectedCreatureId) === String(creature.id);
          selectedCreatureId = isSameCreature ? null : String(creature.id);
          selectedDmCharacterId = null;
          selectedLobbyUserId = null;
          pendingToken = isSameCreature ? null : { ...creature, sharedCreatureId: creature.id, tokenType: 'creature', paletteSource: 'creature' };
          paint();
          if (!isSameCreature) createToast(`Tocca una casella per posizionare ${creature.name}`);
        }));
        container.querySelectorAll('[data-dm-character-id]').forEach((button) => button.addEventListener('click', () => {
          const character = state.characters.find((entry) => String(entry.id) === String(button.dataset.dmCharacterId));
          if (!character) return;
          const isSameCharacter = String(selectedDmCharacterId) === String(character.id);
          selectedDmCharacterId = isSameCharacter ? null : String(character.id);
          selectedCreatureId = null;
          selectedLobbyUserId = null;
          pendingToken = isSameCharacter ? null : { userId: state.user.id, characterId: character.id, id: character.id, name: character.name || 'Personaggio', imageUrl: sanitizeImageUrl(character.data?.avatar_url || ''), hpCurrent: character.data?.hp?.current, hpMax: character.data?.hp?.max, speed: character.data?.speed, isMaster: true, tokenType: 'character', paletteSource: 'dm-character' };
          paint();
          if (!isSameCharacter) createToast(`Seleziona una casella per posizionare ${character.name}`);
        }));
        container.querySelectorAll('[data-tactical-mode]').forEach((button) => button.addEventListener('click', () => {
          const nextMode = button.dataset.tacticalMode;
          tacticalMode = tacticalMode === nextMode ? null : nextMode;
          terrainMode = null;
          paint();
        }));
        container.querySelector('[data-tactical-weapon]')?.addEventListener('change', (event) => {
          selectedWeaponId = event.currentTarget.value;
          tacticalMode = 'attack';
          paint();
        });
        container.querySelectorAll('[data-light-mode]').forEach((button) => button.addEventListener('click', () => {
          lightMode = !lightMode;
          terrainMode = null;
          tacticalMode = null;
          pendingToken = null;
          paint();
          if (lightMode) createToast('Tocca una casella per aggiungere un punto luce');
        }));
        container.querySelectorAll('[data-light-id]').forEach((marker) => marker.addEventListener('click', async (event) => {
          event.preventDefault(); event.stopPropagation();
          await editLight(marker.dataset.lightId);
        }));
        container.querySelectorAll('[data-terrain-mode]').forEach((button) => button.addEventListener('click', () => {
          const nextMode = button.dataset.terrainMode;
          terrainMode = terrainMode === nextMode ? null : nextMode;
          lightMode = false;
          tacticalMode = null;
          pendingToken = null;
          paint();
        }));
        container.querySelectorAll('.game-room-members article.is-master-selectable, .game-room-members article.is-lobby-selectable').forEach((article) => article.addEventListener('click', (event) => {
          if (event.target.closest('button')) return;
          const userId = article.dataset.lobbyUserId;
          const canSelectParticipant = String(lobby.room.master_user_id) === String(state.user.id) || String(userId) === String(state.user.id);
          if (!canSelectParticipant) return;
          const participant = roomTokenParticipants(lobby, state).find((entry) => String(entry.userId) === String(userId));
          if (!participant) return;
          const isSame = String(selectedLobbyUserId) === String(userId);
          selectedLobbyUserId = isSame ? null : userId;
          selectedCreatureId = null;
          const characterToken = lobby.tokens.find((token) => String(token.character_id) === String(participant.characterId));
          if (isSame) {
            pendingToken = null;
            localSelectedTokenId = null;
            tokenSelections.clear();
            void cleanupRealtime?.updatePresence?.({ selectedTokenId: null, selectedAt: Date.now() });
          } else if (characterToken) {
            pendingToken = null;
            tacticalMode = null;
            localSelectedTokenId = String(characterToken.id);
            tokenSelections.clear();
            tokenSelections.set(String(characterToken.id), ['Dungeon Master']);
            focusTokenId = String(characterToken.id);
            void cleanupRealtime?.updatePresence?.({ selectedTokenId: characterToken.id, selectedAt: Date.now() });
          } else {
            pendingToken = participant;
            tacticalMode = null;
            createToast(`Seleziona una casella in cui posizionare ${participant.name}`);
          }
          paint();
        }));
        container.querySelector('[data-map-settings]')?.addEventListener('click', async () => {
          try {
            const currentMap = lobby.maps.find((map) => map.is_active);
            const overview = { tokens: lobby.tokens.filter((token) => String(token.map_id) === String(currentMap?.id)).length, terrain: (lobby.mapCells || []).filter((cell) => cell.cell_type !== 'fog').length, fog: (lobby.mapCells || []).filter((cell) => cell.cell_type === 'fog').length };
            const result = currentMap && await openMapSettings(roomId, currentMap, [], overview);
            if (!result) return;
            pendingToken = result.participant;
            if (result.mapChanged) {
              lobby = await fetchGameRoom(roomId);
            } else if (result.settings) {
              currentMap.grid_cell_size_px = result.settings.gridCellSize;
              currentMap.grid_color = result.settings.gridColor;
              currentMap.grid_visible = result.settings.gridVisible;
            }
            paint();
            createToast(result.mapChanged ? 'Nuova mappa attivata' : pendingToken ? 'Tocca una casella per posizionare la pedina' : 'Mappa aggiornata');
          } catch (error) { createToast(formatError(error), 'error'); }
        });
        container.querySelectorAll('[data-map-slide]').forEach((button) => button.addEventListener('click', async () => {
          const currentIndex = Math.max(0, lobby.maps.findIndex((map) => map.is_active));
          const nextIndex = (currentIndex + Number(button.dataset.mapSlide) + lobby.maps.length) % lobby.maps.length;
          const mapId = lobby.maps[nextIndex]?.id;
          if (!mapId || lobby.maps.find((map) => String(map.id) === String(mapId))?.is_active) return;
          button.disabled = true;
          try {
            await activateGameMap(roomId, mapId);
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            terrainMode = null;
            lightMode = false;
            tacticalMode = null;
            pendingToken = null;
            paint();
            createToast('Mappa attivata');
          } catch (error) {
            button.disabled = false;
            createToast(formatError(error), 'error');
          }
        }));
        container.querySelector('[data-delete-map]')?.addEventListener('click', async () => {
          const currentMap = lobby.maps.find((map) => map.is_active);
          if (!currentMap || !await openConfirmModal({
            title: `Eliminare ${currentMap.title}?`,
            message: 'La mappa e tutte le pedine posizionate verranno eliminate definitivamente. Il tavolo tornerà vuoto.',
            confirmLabel: 'Elimina mappa'
          })) return;
          try {
            await deleteGameMap(roomId, currentMap.id);
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            paint();
            createToast('Mappa eliminata');
          } catch (error) { createToast(formatError(error), 'error'); }
        });
        container.querySelector('[data-map-board]')?.addEventListener('click', async () => {
          let refreshing = false;
          try {
            const boardResult = await openMapBoard(roomId, lobby.maps);
            if (!boardResult) return;
            if (boardResult.action === 'add') {
              if (!await openMapUpload(roomId)) return;
            } else if (boardResult.action === 'edit') {
              const selectedMap = lobby.maps.find((map) => String(map.id) === String(boardResult.mapId));
              if (!selectedMap) throw new Error('La mappa selezionata non è più disponibile.');
              const overview = { tokens: lobby.tokens.filter((token) => String(token.map_id) === String(selectedMap.id)).length, terrain: (lobby.mapCells || []).filter((cell) => String(cell.map_id) === String(selectedMap.id) && cell.cell_type !== 'fog').length, fog: (lobby.mapCells || []).filter((cell) => String(cell.map_id) === String(selectedMap.id) && cell.cell_type === 'fog').length };
              if (!await openMapSettings(roomId, selectedMap, [], overview)) return;
            }
            refreshing = true;
            setGlobalLoading(true);
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            paint();
            createToast(boardResult.action === 'saved' ? 'Disposizione e visibilità aggiornate' : boardResult.action === 'add' ? 'Mappa aggiunta al dungeon' : 'Mappa aggiornata');
          } catch (error) {
            createToast(formatError(error), 'error');
          } finally {
            if (refreshing) setGlobalLoading(false);
          }
        });
        container.querySelector('[data-manage-maps]')?.addEventListener('click', async () => {
          try {
            if (!await openMapUpload(roomId)) return;
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            paint();
            createToast('Mappa caricata e attivata');
          } catch (error) {
            createToast(formatError(error), 'error');
          }
        });
      };
      paint();
      const ownRoomMember = lobby.members.find((member) => String(member.user_id) === String(state.user.id));
      const presenceDisplayName = ownRoomMember?.display_name || (String(lobby.room.master_user_id) === String(state.user.id) ? 'Dungeon Master' : 'Giocatore');
      cleanupRealtime = subscribeToGameRoom(roomId, {
        userId: state.user.id,
        displayName: presenceDisplayName,
        onPersistentChange: () => {
          clearTimeout(realtimeRefreshTimer);
          realtimeRefreshTimer = setTimeout(async () => {
            lobby = await fetchGameRoom(roomId);
            paint();
          }, 120);
        },
        onPresence: (presence) => {
          online.clear();
          tokenSelections.clear();
          const entries = Object.values(presence).flat();
          let newestSelection = null;
          entries.forEach((entry) => {
            online.add(String(entry.userId));
            if (entry.selectedTokenId && (!newestSelection || Number(entry.selectedAt || 0) > Number(newestSelection.selectedAt || 0))) newestSelection = entry;
          });
          const ownSelections = entries.filter((entry) => String(entry.userId) === String(state.user.id)).sort((a, b) => Number(b.selectedAt || 0) - Number(a.selectedAt || 0));
          localSelectedTokenId = ownSelections[0]?.selectedTokenId ? String(ownSelections[0].selectedTokenId) : null;
          if (newestSelection) tokenSelections.set(String(newestSelection.selectedTokenId), [newestSelection.displayName || 'Giocatore']);
          paint();
        }
      });
    } catch (error) { createToast(formatError(error), 'error'); await leaveLobby(); }
    finally { setGlobalLoading(false, { page: true }); }
  };
  if (embedded) await showLobby(options.roomId);
  else await showList();
  const dispose = () => {
    setFooterRoomTools([]);
    clearTimeout(realtimeRefreshTimer);
    cleanupRealtime?.();
    cleanupRealtime = null;
  };
  if (!embedded) window.addEventListener('hashchange', dispose, { once: true });
  return dispose;
}
