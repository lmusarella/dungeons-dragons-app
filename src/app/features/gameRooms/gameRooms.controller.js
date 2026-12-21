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
  recordGameRoomEvent,
  setGameMapCell,
  subscribeToGameRoom,
  transferGameMapToken,
  updateGameMapSettings
} from './gameRoomsApi.js';
import { bindMapTemplatePicker, buildMapTemplatePicker, createMapsFromTemplate, getMapTemplate, selectedTemplateMaps } from './mapTemplates.js';

function formatError(error) {
  const message = String(error?.message || error || 'Operazione non riuscita');
  if (/record_game_room_event|game_room_events/i.test(message)) return 'Il registro realtime non è ancora installato. Applica la migrazione db/add_game_room_events.sql su Supabase.';
  if (/create_game_room/i.test(message)) return 'La funzione sicura di creazione stanza non è ancora installata. Applica la migrazione db/add_create_game_room_rpc.sql su Supabase.';
  if (/background_color|\bvoid\b/i.test(message)) return 'Le mappe vuote non sono ancora installate. Applica la migrazione db/add_game_map_blank_canvas.sql su Supabase.';
  if (/ambient_darkness|game_map_cells_cell_type_check/i.test(message)) return 'La gestione di oscurità e campo visivo non è ancora installata. Applica la migrazione db/add_game_map_darkness_visibility.sql su Supabase.';
  if (/configure_game_map_piece|initialize_game_map_fog|is_player_visible|image_asset_path|puzzle_(?:x|y|rotation)|fog_initialized/i.test(message)) return 'Le impostazioni avanzate delle mappe non sono ancora installate. Applica la migrazione db/add_game_map_puzzle_visibility.sql su Supabase.';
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
    <section class="game-room-create-wizard__panel" data-room-create-panel="1" hidden>${buildMapTemplatePicker({ emptyLabel: 'Stanza vuota' })}<div class="game-room-empty-map-options"><label class="game-map-grid-toggle"><input name="create_blank_map" type="checkbox" value="true"><span><strong>Crea una mappa da zero</strong><small>Genera una griglia a colore pieno, senza immagini.</small></span></label><div class="game-room-blank-map-fields" data-room-blank-map-fields hidden><label class="field"><span>Colonne</span><input name="blank_columns" type="number" min="4" max="100" value="24"></label><label class="field"><span>Righe</span><input name="blank_rows" type="number" min="4" max="100" value="18"></label><label class="field"><span>Colore sfondo</span><input name="blank_background" type="color" value="#465443"></label><label class="game-map-grid-toggle game-room-blank-map-fields__fog"><input name="blank_initial_fog" type="checkbox" value="true"><span><strong>Nebbia totale iniziale</strong><small>Copri la griglia ai giocatori finché il DM non la rivela.</small></span></label></div><label class="game-map-grid-toggle game-room-custom-dungeon"><input name="custom_modular" type="checkbox" value="true"><span><strong>Crea un dungeon modulare vuoto</strong><small>Prepara slot vuoti e carica le singole mappe in seguito.</small></span></label></div></section>
    <section class="game-room-create-wizard__panel" data-room-create-panel="2" hidden><div class="game-room-modular-config"><header><strong>Configurazione dungeon modulare</strong><small>Ogni ambiente sarà una mappa separata che il master potrà aprire dallo slider della stanza.</small></header><label class="field" data-custom-map-slots><span>Numero di mappe vuote</span><input name="empty_map_slots" type="number" min="2" max="12" step="1" value="3"></label><label class="game-map-grid-toggle"><input name="initial_fog_all" type="checkbox" value="true" checked><span><strong>Nebbia di guerra totale</strong><small>Copri interamente ogni mappa ai giocatori; potrai rivelarla cella per cella.</small></span></label><div class="game-room-modular-pieces" data-modular-piece-summary></div></div></section>
  </div><div class="game-room-create-wizard__actions ui-wizard-actions"><button type="button" class="cb__ghost ui-wizard-action ui-wizard-action--back" data-room-create-back>Indietro</button><span class="ui-wizard-actions__progress" data-room-create-progress aria-live="polite"></span><button type="button" class="cb__primary ui-wizard-action ui-wizard-action--next" data-room-create-next>Continua</button></div>`;
  const data = await openFormModal({
    title: 'Crea stanza di gioco', submitLabel: 'Crea stanza', cardClass: 'modal-card--game-room',
    content,
    onOpen: ({ modal, formEl, fieldsEl }) => {
      attachNumberStepper(fieldsEl.querySelector('[name="max_players"]'), { min: 1, max: 20, decrementLabel: 'Riduci numero giocatori', incrementLabel: 'Aumenta numero giocatori' });
      const customModular = fieldsEl.querySelector('[name="custom_modular"]');
      const createBlankMap = fieldsEl.querySelector('[name="create_blank_map"]');
      const blankFields = fieldsEl.querySelector('[data-room-blank-map-fields]');
      bindMapTemplatePicker(fieldsEl, { onChange: (template) => {
        customModular.disabled = Boolean(template);
        if (template) customModular.checked = false;
        createBlankMap.disabled = Boolean(template);
        if (template) createBlankMap.checked = false;
        blankFields.hidden = !createBlankMap.checked;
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
        if (event.target === createBlankMap) {
          blankFields.hidden = !createBlankMap.checked;
          if (createBlankMap.checked) customModular.checked = false;
        }
        if (event.target === customModular && customModular.checked) {
          createBlankMap.checked = false;
          blankFields.hidden = true;
        }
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
  const createBlankMap = !template && !customDungeon && data.get('create_blank_map') === 'true';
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
    if (createBlankMap) {
      const columns = Math.max(4, Math.min(100, Number(data.get('blank_columns')) || 24));
      const rows = Math.max(4, Math.min(100, Number(data.get('blank_rows')) || 18));
      const gridCellSize = 64;
      await createGameMap({ roomId: room.id, title: 'Mappa iniziale', width: columns * gridCellSize, height: rows * gridCellSize, gridCellSize, gridVisible: true, activate: true, playerVisible: false, initialFog: data.get('blank_initial_fog') === 'true', backgroundColor: data.get('blank_background') || '#465443' });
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
  content.className = 'game-map-upload-form game-map-upload-flow';
  content.innerHTML = `<fieldset class="game-map-creation-choice"><legend>Come vuoi creare la mappa?</legend><label><input type="radio" name="map_creation_mode" value="template" required><span><i aria-hidden="true">▧</i><strong>Usa un template</strong><small>Scegli una mappa pronta o un dungeon modulare.</small></span></label><label><input type="radio" name="map_creation_mode" value="custom" required><span><i aria-hidden="true">＋</i><strong>Crea da zero</strong><small>Parti da un’immagine oppure da una griglia vuota.</small></span></label></fieldset>
    <section class="game-map-upload-step" data-map-template-step hidden>${buildMapTemplatePicker({ templateField: 'map_upload_template', pieceField: 'map_upload_template_piece', includeEmpty: false })}</section>
    <section class="game-map-upload-step game-map-upload-custom" data-map-upload-custom hidden><fieldset class="game-map-source-picker"><legend>Scegli la base</legend><label><input type="radio" name="map_source" value="image" checked><span><strong>Immagine</strong><small>Carica PNG, JPG o WebP</small></span></label><label><input type="radio" name="map_source" value="blank"><span><strong>Griglia vuota</strong><small>Sfondo colorato senza immagine</small></span></label></fieldset><label class="game-map-dropzone" data-map-image-fields><span class="game-map-dropzone__icon" aria-hidden="true">▧</span><strong>Scegli l’immagine della mappa</strong><small>PNG, JPG o WebP · massimo 15 MB</small><input type="file" name="map_image" accept="image/png,image/jpeg,image/webp"></label><div class="game-map-blank-config" data-map-blank-fields hidden><label class="field"><span>Colonne</span><input name="blank_columns" type="number" min="4" max="100" value="24"></label><label class="field"><span>Righe</span><input name="blank_rows" type="number" min="4" max="100" value="18"></label><label class="field"><span>Colore sfondo</span><input name="background_color" type="color" value="#465443"></label></div><label class="ui-field"><span class="ui-field__label">Nome della mappa</span><input class="ui-control" name="title" maxlength="120" placeholder="Es. Cripta abbandonata"></label><div class="game-map-upload-grid"><label class="field"><span>Dimensione cella</span><input name="grid_cell_size" type="number" min="4" max="1000" step="1" value="64" required></label><label class="game-map-grid-toggle"><input name="grid_visible" type="checkbox" value="true" checked><span><strong>Mostra griglia</strong><small>Visualizza le celle sulla mappa</small></span></label><label class="game-map-grid-toggle"><input name="player_visible" type="checkbox" value="true"><span><strong>Visibile ai giocatori</strong><small>Puoi rivelarla in seguito.</small></span></label><label class="game-map-grid-toggle"><input name="initial_fog" type="checkbox" value="true" checked><span><strong>Nebbia totale</strong><small>Copre tutte le caselle inizialmente</small></span></label></div></section>`;
  const data = await openFormModal({
    title: 'Aggiungi mappe',
    submitLabel: 'Aggiungi e usa',
    cancelLabel: 'Indietro',
    cardClass: ['modal-card--game-room-map', 'modal-card--shortcut-size'],
    showCloseButton: true,
    content,
    onOpen: ({ fieldsEl, modal }) => {
      const fileInput = fieldsEl.querySelector('[name="map_image"]');
      const titleInput = fieldsEl.querySelector('[name="title"]');
      const submitButton = modal?.querySelector('[data-form-submit]');
      const custom = fieldsEl.querySelector('[data-map-upload-custom]');
      const templateStep = fieldsEl.querySelector('[data-map-template-step]');
      const imageFields = fieldsEl.querySelector('[data-map-image-fields]');
      const blankFields = fieldsEl.querySelector('[data-map-blank-fields]');
      const syncSource = () => {
        const blank = fieldsEl.querySelector('[name="map_source"]:checked')?.value === 'blank';
        imageFields.hidden = blank;
        blankFields.hidden = !blank;
        fileInput.required = !blank && !custom.hidden;
        titleInput.required = !custom.hidden;
        if (blank && !titleInput.value.trim()) titleInput.value = 'Mappa vuota';
      };
      bindMapTemplatePicker(fieldsEl, { templateField: 'map_upload_template' });
      const syncMode = () => {
        const mode = fieldsEl.querySelector('[name="map_creation_mode"]:checked')?.value;
        if (submitButton) submitButton.disabled = !mode;
        templateStep.hidden = mode !== 'template';
        custom.hidden = mode !== 'custom';
        templateStep.querySelectorAll('input').forEach((input) => { input.disabled = mode !== 'template'; });
        const selectedTemplate = templateStep.querySelector('[name="map_upload_template"]:checked')?.value;
        templateStep.querySelectorAll('[data-template-pieces]').forEach((fieldset) => {
          const active = mode === 'template' && fieldset.dataset.templatePieces === selectedTemplate;
          fieldset.disabled = !active;
          fieldset.querySelectorAll('input').forEach((input) => { input.disabled = !active; });
        });
        custom.querySelectorAll('input,select,textarea').forEach((input) => { input.disabled = mode !== 'custom'; });
        syncSource();
      };
      fieldsEl.querySelectorAll('[name="map_creation_mode"]').forEach((input) => input.addEventListener('change', syncMode));
      fieldsEl.querySelectorAll('[name="map_source"]').forEach((input) => input.addEventListener('change', syncSource));
      attachNumberStepper(fieldsEl.querySelector('[name="grid_cell_size"]'), { min: 4, max: 1000, decrementLabel: 'Riduci dimensione cella', incrementLabel: 'Aumenta dimensione cella' });
      fileInput?.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file && titleInput && !titleInput.value.trim()) titleInput.value = file.name.replace(/\.[^.]+$/, '');
      });
      syncMode();
    }
  });
  if (!data) return false;
  const creationMode = data.get('map_creation_mode');
  const template = creationMode === 'template' ? getMapTemplate(data.get('map_upload_template')) : null;
  const templateMaps = selectedTemplateMaps(data, { templateField: 'map_upload_template', pieceField: 'map_upload_template_piece' });
  if (template) {
    if (!templateMaps.length) throw new Error('Seleziona almeno un pezzo del template.');
    await createMapsFromTemplate(roomId, templateMaps, createGameMap);
    return true;
  }
  const blankMap = data.get('map_source') === 'blank';
  if (blankMap) {
    const cell = Number(data.get('grid_cell_size')) || 64;
    const columns = Math.max(4, Math.min(100, Number(data.get('blank_columns')) || 24));
    const rows = Math.max(4, Math.min(100, Number(data.get('blank_rows')) || 18));
    await createGameMap({ roomId, title: data.get('title'), width: columns * cell, height: rows * cell, gridCellSize: cell, gridVisible: data.get('grid_visible') === 'true', playerVisible: data.get('player_visible') === 'true', initialFog: data.get('initial_fog') === 'true', backgroundColor: data.get('background_color') || '#465443' });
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

async function openMapManagement(maps = [], tokens = []) {
  const initialId = maps.find((map) => map.is_active)?.id || maps[0]?.id || '__add__';
  const content = document.createElement('div');
  content.className = 'game-map-management';
  const mapCard = (map) => {
    const image = sanitizeImageUrl(map.imageUrl);
    const occupants = tokens.filter((token) => String(token.map_id) === String(map.id) && token.token_type === 'character');
    const avatars = occupants.slice(0, 4).map((token) => { const avatar = sanitizeImageUrl(token.image_url); return `<span class="game-map-management__occupant">${avatar ? `<img src="${escapeHtml(avatar)}" alt="">` : `<b>${escapeHtml(String(token.name || '?').slice(0, 1).toUpperCase())}</b>`}<small>${escapeHtml(token.name || 'Giocatore')}</small></span>`; }).join('');
    return `<label class="game-map-management__slide"><input type="radio" name="map_choice" value="${escapeHtml(map.id)}" ${String(map.id) === String(initialId) ? 'checked' : ''}><span>${image ? `<img class="game-map-management__cover" src="${escapeHtml(image)}" alt="Anteprima di ${escapeHtml(map.title)}">` : '<i aria-hidden="true">▦</i>'}<small>${map.is_active ? 'Mappa attiva' : map.is_player_visible ? 'Visibile ai giocatori' : 'Nascosta ai giocatori'}</small><strong>${escapeHtml(map.title)}</strong><span class="game-map-management__occupants" aria-label="${occupants.length} giocatori presenti">${avatars}${occupants.length > 4 ? `<em>+${occupants.length - 4}</em>` : ''}${occupants.length ? '' : '<small>Nessun giocatore presente</small>'}</span></span></label>`;
  };
  content.innerHTML = `<header><small>Gestione mappe</small><h3>Scegli la mappa da gestire</h3><p>Un click apre direttamente il dettaglio. Puoi anche aggiungere una nuova mappa.</p></header><div class="game-map-management__slider"><button type="button" data-map-management-slide="-1" aria-label="Mappa precedente">‹</button><div class="game-map-management__track" data-map-management-track><label class="game-map-management__slide game-map-management__slide--add"><input type="radio" name="map_choice" value="__add__"><span><i aria-hidden="true">＋</i><small>Nuova mappa</small><strong>Aggiungi alla stanza</strong></span></label>${maps.map(mapCard).join('')}</div><button type="button" data-map-management-slide="1" aria-label="Mappa successiva">›</button></div>`;
  const data = await openFormModal({
    title: 'Gestione mappe',
    showFooter: true,
    cancelLabel: 'Chiudi',
    cardClass: ['modal-card--game-room-map', 'modal-card--shortcut-size', 'modal-card--map-management'],
    showCloseButton: true,
    content,
    onOpen: ({ formEl }) => {
      const track = content.querySelector('[data-map-management-track]');
      let submitting = false;
      const submitSelection = () => {
        if (submitting) return;
        submitting = true;
        requestAnimationFrame(() => formEl?.requestSubmit());
      };
      const onClick = (event) => {
        const nav = event.target.closest('[data-map-management-slide]');
        if (nav) {
          track?.scrollBy({ left: Number(nav.dataset.mapManagementSlide) * Math.max(track.clientWidth * .72, 280), behavior: 'smooth' });
          return;
        }
        const slide = event.target.closest('.game-map-management__slide');
        const input = slide?.querySelector('[name="map_choice"]');
        if (input?.checked) submitSelection();
      };
      const onChange = (event) => { if (event.target.matches('[name="map_choice"]')) submitSelection(); };
      content.addEventListener('click', onClick);
      content.addEventListener('change', onChange);
      requestAnimationFrame(() => content.querySelector('[name="map_choice"]:checked')?.closest('.game-map-management__slide')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
      return () => { content.removeEventListener('click', onClick); content.removeEventListener('change', onChange); };
    }
  });
  if (!data) return null;
  const mapId = String(data.get('map_choice') || '');
  return { action: mapId === '__add__' ? 'add' : 'edit', mapId: mapId === '__add__' ? null : mapId };
}

async function openMapSettings(roomId, map, overview = {}) {
  const width = Number(map.image_width_px) || 1;
  const height = Number(map.image_height_px) || 1;
  const cell = Number(map.grid_cell_size_px) || 64;
  const fact = (label, value, id = '') => `<div class="game-map-overview__fact"><small>${label}</small><strong ${id ? `data-overview="${id}"` : ''}>${value}</strong></div>`;
  const data = await openFormModal({
    title: `Modifica mappa · ${map.title}`,
    submitLabel: 'Salva modifiche',
    cancelLabel: 'Indietro',
    cardClass: ['modal-card--game-room-map', 'modal-card--shortcut-size'],
    showCloseButton: true,
    content: `<input type="hidden" name="map_settings_action" value="save"><input type="hidden" name="open_on_table" value="false"><div class="game-map-editor">
      <aside class="game-map-overview">
        <div class="game-map-overview__preview" style="--preview-ratio:${width} / ${height}">${map.imageUrl ? `<img data-map-preview-image src="${escapeHtml(map.imageUrl)}" alt="Anteprima della mappa" style="transform:rotate(${Number(map.puzzle_rotation) || 0}deg)">` : '<span aria-hidden="true">▦</span>'}<i class="game-map-overview__grid" data-overview-grid style="--cell-w:${(cell / width) * 100}%;--cell-h:${(cell / height) * 100}%;--grid-line:${escapeHtml(map.grid_color || '#000000')}"></i></div>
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
        <section class="game-map-settings__section game-map-settings__section--grid"><div class="game-map-settings__heading"><strong>Griglia</strong><small>Dimensione e aspetto delle caselle</small></div>
          <div class="game-map-settings__inline"><label class="field"><span>Dimensione celle (px)</span><input name="grid_cell_size" type="number" min="4" max="1000" step="1" value="${cell}" required></label><label class="game-map-grid-toggle"><input name="grid_visible" type="checkbox" value="true" ${map.grid_visible ? 'checked' : ''}><span><strong>Mostra griglia</strong><small>Puoi nasconderla senza perdere i dati.</small></span></label></div>
          <div class="game-map-settings__colors"><fieldset class="game-map-color-picker"><legend>Colore griglia</legend><div>${GRID_COLORS.map((color) => `<label><input type="radio" name="grid_color" value="${color.value}" ${String(map.grid_color).toUpperCase() === color.value ? 'checked' : ''}><span><i style="--grid-swatch:${color.value}"></i>${color.label}</span></label>`).join('')}</div></fieldset><label class="field game-map-background-color"><span>Colore sfondo</span><input name="background_color" type="color" value="${escapeHtml(map.background_color || '#465443')}"></label></div>
        </section>
        <section class="game-map-settings__section"><div class="game-map-settings__heading"><strong>Visualizzazione</strong><small>Decidi come la mappa viene aperta e mostrata nella stanza.</small></div>
          <div class="game-map-settings__flags"><label class="game-map-grid-toggle"><input name="player_visible" type="checkbox" value="true" ${map.is_player_visible ? 'checked' : ''}><span><strong>Visibile ai giocatori</strong><small>Consenti la visualizzazione.</small></span></label><label class="game-map-grid-toggle"><input name="fog_enabled" type="checkbox" value="true" ${map.initial_fog_enabled ? 'checked' : ''}><span><strong>Nebbia totale</strong><small>Copre tutte le caselle.</small></span></label><label class="game-map-grid-toggle"><input name="ambient_darkness" type="checkbox" value="true" ${map.ambient_darkness ? 'checked' : ''}><span><strong>Oscurità</strong><small>Usa luci e scurovisione.</small></span></label><label class="ui-field game-map-rotation"><span class="ui-field__label">Rotazione</span><select class="ui-control ui-select" name="map_rotation"><option value="0" ${Number(map.puzzle_rotation) === 0 ? 'selected' : ''}>0°</option><option value="90" ${Number(map.puzzle_rotation) === 90 ? 'selected' : ''}>90°</option><option value="180" ${Number(map.puzzle_rotation) === 180 ? 'selected' : ''}>180°</option><option value="270" ${Number(map.puzzle_rotation) === 270 ? 'selected' : ''}>270°</option></select></label></div>
        </section>
      </div>
    </div>`,
    onOpen: ({ fieldsEl, modal, formEl }) => {
      const headerTop = modal?.querySelector('.modal-header__top');
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'game-map-editor__delete';
      deleteButton.setAttribute('aria-label', 'Elimina mappa');
      deleteButton.title = 'Elimina mappa';
      deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5"></path></svg>';
      deleteButton.addEventListener('click', () => {
        fieldsEl.querySelector('[name="map_settings_action"]').value = 'delete';
        formEl?.requestSubmit();
      });
      headerTop?.prepend(deleteButton);
      const openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'cb__primary game-map-editor__open';
      openButton.textContent = map.is_active ? 'Mappa già aperta' : 'Salva e apri sul tavolo';
      openButton.disabled = Boolean(map.is_active);
      openButton.addEventListener('click', () => {
        fieldsEl.querySelector('[name="open_on_table"]').value = 'true';
        formEl?.requestSubmit();
      });
      const submit = modal?.querySelector('[data-form-submit]');
      submit?.parentElement?.insertBefore(openButton, submit);
      const size = fieldsEl.querySelector('[name="grid_cell_size"]');
      const colors = fieldsEl.querySelectorAll('[name="grid_color"]');
      const grid = fieldsEl.querySelector('[data-overview-grid]');
      const label = fieldsEl.querySelector('[data-overview="grid"]');
      const rotation = fieldsEl.querySelector('[name="map_rotation"]');
      const previewImage = fieldsEl.querySelector('[data-map-preview-image]');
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
      rotation?.addEventListener('change', () => { if (previewImage) previewImage.style.transform = `rotate(${Number(rotation.value) || 0}deg)`; });
      attachNumberStepper(size, { min: 4, max: 1000, decrementLabel: 'Riduci dimensione cella', incrementLabel: 'Aumenta dimensione cella' });
      refresh();
      return () => { deleteButton.remove(); openButton.remove(); };
    }
  });
  if (!data) return null;
  if (data.get('map_settings_action') === 'delete') {
    const confirmed = await openConfirmModal({ title: `Eliminare ${map.title}?`, message: 'La mappa e tutte le pedine posizionate verranno eliminate definitivamente.', confirmLabel: 'Elimina mappa' });
    if (!confirmed) return null;
    await deleteGameMap(roomId, map.id);
    return { deleted: true };
  }
  const settings = {
    gridCellSize: Number(data.get('grid_cell_size')) || 64,
    gridColor: data.get('grid_color') || '#000000',
    gridVisible: data.get('grid_visible') === 'true',
    backgroundColor: data.get('background_color') || '#465443',
    fogEnabled: data.get('fog_enabled') === 'true',
    ambientDarkness: data.get('ambient_darkness') === 'true',
    imageWidth: Number(map.image_width_px) || 1,
    imageHeight: Number(map.image_height_px) || 1
  };
  await updateGameMapSettings(roomId, map.id, settings);
  await configureGameMapPiece(roomId, map.id, {
    visible: data.get('player_visible') === 'true',
    puzzleX: map.puzzle_x,
    puzzleY: map.puzzle_y,
    rotation: data.get('map_rotation')
  });
  if (!map.is_active && data.get('open_on_table') === 'true') await activateGameMap(roomId, map.id);
  return { settings };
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
  const visualX = (event.clientX - rect.left) / rect.width;
  const visualY = (event.clientY - rect.top) / rect.height;
  const rotation = ((Number(map.puzzle_rotation) || 0) % 360 + 360) % 360;
  const normalized = rotation === 90 ? { x: visualY, y: 1 - visualX }
    : rotation === 180 ? { x: 1 - visualX, y: 1 - visualY }
      : rotation === 270 ? { x: 1 - visualY, y: visualX }
        : { x: visualX, y: visualY };
  const pixelX = normalized.x * nativeWidth;
  const pixelY = normalized.y * nativeHeight;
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
  const obstacles = new Set(mapCells.filter((cell) => ['obstacle', 'void'].includes(cell.cell_type)).map((cell) => `${cell.grid_x}:${cell.grid_y}`));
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
  layer.innerHTML = cells.map((entry) => `<button type="button" class="game-map-range-cell game-map-range-cell--${kind}" data-${kind === 'movement' ? 'move' : 'range'}-target="${entry.gridX}:${entry.gridY}" style="left:${((offsetX + entry.gridX * cell) / width) * 100}%;top:${((offsetY + entry.gridY * cell) / height) * 100}%;width:${(cell / width) * 100}%;height:${(cell / height) * 100}%" aria-label="${kind === 'movement' ? `Spostati alla casella ${entry.gridX + 1}, ${entry.gridY + 1}` : 'Cella nella portata'}"></button>`).join('');
}

function renderDistanceMeasurement(canvas, map, token, target) {
  const layer = canvas?.querySelector('[data-map-range-layer]');
  if (!layer || !token || !target) return;
  const width = Number(map.image_width_px) || 1;
  const height = Number(map.image_height_px) || 1;
  const cell = Number(map.grid_cell_size_px) || 64;
  const offsetX = Number(map.grid_offset_x_px) || 0;
  const offsetY = Number(map.grid_offset_y_px) || 0;
  const startX = offsetX + (Number(token.grid_x) + .5) * cell;
  const startY = offsetY + (Number(token.grid_y) + .5) * cell;
  const endX = offsetX + (Number(target.gridX) + .5) * cell;
  const endY = offsetY + (Number(target.gridY) + .5) * cell;
  const cells = Math.hypot(Number(target.gridX) - Number(token.grid_x), Number(target.gridY) - Number(token.grid_y));
  const meters = Math.round(cells * 1.5 * 10) / 10;
  layer.innerHTML = `<svg class="game-map-measurement" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"></line><circle cx="${endX}" cy="${endY}" r="${Math.max(4, cell * .12)}"></circle></svg><output class="game-map-measurement__label" style="left:${(endX / width) * 100}%;top:${(endY / height) * 100}%">${meters.toLocaleString('it-IT')} m</output>`;
}

function gameRoomRenderFingerprint(lobby) {
  const project = (entries, fields) => (entries || []).map((entry) => fields.map((field) => entry?.[field]));
  return JSON.stringify({
    room: [lobby?.room?.updated_at, lobby?.room?.status],
    members: project(lobby?.members, ['user_id', 'character_id', 'membership_status', 'updated_at']),
    characters: (lobby?.members || []).map((member) => [member.character?.id, member.character?.name, member.character?.data?.avatar_url, member.character?.data?.hp?.current, member.character?.data?.hp?.max]),
    maps: project(lobby?.maps, ['id', 'updated_at', 'is_active', 'is_player_visible', 'initial_fog_enabled', 'ambient_darkness', 'grid_visible', 'grid_color', 'grid_opacity']),
    tokens: project(lobby?.tokens, ['id', 'map_id', 'grid_x', 'grid_y', 'updated_at', 'token_data']),
    cells: project(lobby?.mapCells, ['id', 'map_id', 'grid_x', 'grid_y', 'cell_type', 'updated_at']),
    lights: project(lobby?.mapLights, ['id', 'map_id', 'grid_x', 'grid_y', 'radius_m', 'intensity', 'updated_at']),
    events: project(lobby?.events, ['id', 'event_type', 'summary', 'created_at'])
  });
}

export async function renderGameRooms(container, options = {}) {
  const state = getState();
  if (!state.user) return () => {};
  const embedded = Boolean(options.roomId);
  container.dataset.embeddedLobby = String(embedded);
  let selectedRoomId = null;
  let cleanupRealtime = null;
  let cleanupDiceRoll = null;
  let realtimeRefreshTimer = null;
  const showList = async () => {
    clearTimeout(realtimeRefreshTimer);
    realtimeRefreshTimer = null;
    cleanupRealtime?.(); cleanupRealtime = null;
    cleanupDiceRoll?.(); cleanupDiceRoll = null;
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
  const leaveLobby = () => {
    cleanupDiceRoll?.(); cleanupDiceRoll = null;
    return embedded ? options.onExit?.() : showList();
  };
  const showLobby = async (roomId) => {
    setGlobalLoading(true, { page: true });
    cleanupRealtime?.();
    cleanupDiceRoll?.();
    cleanupDiceRoll = null;
    try {
      let lobby = await fetchGameRoom(roomId);
      let realtimeRefreshInFlight = false;
      const ownRoomMember = lobby.members.find((member) => String(member.user_id) === String(state.user.id));
      const actorName = ownRoomMember?.display_name || (String(lobby.room.master_user_id) === String(state.user.id) ? 'Dungeon Master' : 'Giocatore');
      const publishRoomEvent = (event) => recordGameRoomEvent({ ...event, roomId, payload: { actor_name: actorName, ...(event.payload || {}) } })
        .catch((error) => console.warn('Evento stanza non salvato', error));
      const publishTokenMovement = (token, mapId, from, to) => publishRoomEvent({
        mapId,
        eventType: 'token_move',
        summary: `${token.name || 'Una pedina'} si è spostata di ${Math.round(Math.hypot(Number(to.gridX) - Number(from.gridX), Number(to.gridY) - Number(from.gridY)) * 15) / 10} m`,
        payload: { token_id: token.id, token_name: token.name, from, to }
      });
      const onDiceRoll = (event) => {
        const detail = event.detail || {};
        const activeMap = lobby.maps.find((map) => map.is_active);
        void publishRoomEvent({
          mapId: activeMap?.id || null,
          eventType: 'dice_roll',
          clientEventId: detail.clientEventId,
          summary: `${detail.label || detail.type || 'Tiro di dado'}: ${detail.total ?? detail.value ?? '—'}`,
          payload: detail
        });
      };
      window.addEventListener('dnd:dice-roll', onDiceRoll);
      cleanupDiceRoll = () => window.removeEventListener('dnd:dice-roll', onDiceRoll);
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
      let mapEditMode = false;
      let brushSize = 1;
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
          if (previousToken && previousPosition) void publishTokenMovement(previousToken, currentMap.id, previousPosition, { gridX, gridY });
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
        container.querySelectorAll('[data-tactical-mode]').forEach((button) => {
          const glyph = button.querySelector('span')?.textContent.trim() || '';
          const label = button.textContent.replace(glyph, '').replace(/\s+/g, ' ').trim() || button.getAttribute('aria-label') || '';
          if (!label || seen.has(label)) return;
          seen.add(label);
          tools.push({ key: button.dataset.terrainMode || button.dataset.tacticalMode || (button.matches('[data-light-mode]') ? 'light' : ''), label, glyph: glyph || (button.matches('[data-terrain-mode]') ? '▦' : '•'), active: button.classList.contains('is-active'), onClick: () => button.click() });
        });
        if (String(lobby.room.master_user_id) === String(state.user.id)) {
          tools.unshift({ key: 'manage-maps', side: 'start', label: 'Gestione mappe', glyph: '▦', onClick: () => container.querySelector('[data-map-board]')?.click() });
          tools.push({ key: 'map-edit', label: mapEditMode ? 'Chiudi modifica' : 'Modifica mappa', glyph: '✎', active: mapEditMode, disabled: !lobby.maps.some((map) => map.is_active), onClick: () => {
            mapEditMode = !mapEditMode;
            terrainMode = null;
            lightMode = false;
            paint();
          } });
          tools.push({ key: 'delete-session', side: 'end', danger: true, label: 'Elimina sessione', glyph: '×', onClick: () => container.querySelector('[data-delete-room]')?.click() });
        }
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
        const ownMembership = lobby.members.find((member) => String(member.user_id) === String(state.user.id));
        const viewerCharacter = state.characters.find((character) => String(character.id) === String(ownMembership?.character_id || activeCharacter?.id));
        const viewerDarkvisionRangeM = viewerCharacter?.data?.darkvision_enabled ? Number(viewerCharacter.data.darkvision_range_m) || 18 : 0;
        renderLobby(container, lobby, state.user.id, online, masterCharacter, tokenSelections, { creaturePaletteOpen, stagedTokens, selectedStagedId, sharedCreatures, dmCharacters, selectedLobbyUserId, selectedCreatureId, selectedDmCharacterId, selectedMapTokenId: localSelectedTokenId, creatureSearch, tacticalMode, selectedWeaponId, weaponOptions: equippedWeapons, terrainMode, lightMode, mapEditMode, brushSize, historyLength: history.length, viewerCharacterId: viewerCharacter?.id || null, viewerDarkvisionRangeM });
        const activityList = container.querySelector('[data-room-activity-list]');
        if (activityList) activityList.scrollTop = activityList.scrollHeight;
        container.querySelector('[data-room-chat-form]')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const input = form.elements.message;
          const message = String(input?.value || '').trim();
          if (!message) return;
          const submit = form.querySelector('[type="submit"]');
          submit.disabled = true;
          try {
            const activeMapForMessage = lobby.maps.find((map) => map.is_active);
            const saved = await recordGameRoomEvent({ roomId, mapId: activeMapForMessage?.id || null, eventType: 'chat', summary: message, payload: { actor_name: actorName } });
            lobby.events = [saved, ...(lobby.events || []).filter((entry) => String(entry.id) !== String(saved.id))].slice(0, 100);
            paint();
          } catch (error) {
            submit.disabled = false;
            createToast(formatError(error), 'error');
          }
        });
        const syncMapZoom = () => {
          const canvas = container.querySelector('[data-map-canvas]');
          const viewport = container.querySelector('[data-map-viewport]');
          const output = container.querySelector('[data-map-zoom]');
          if (canvas && viewport) {
            const nativeWidth = Number(canvas.dataset.nativeWidth) || 1;
            const nativeHeight = Number(canvas.dataset.nativeHeight) || 1;
            const rotation = ((Number(canvas.dataset.mapRotation) || 0) % 360 + 360) % 360;
            const swapsAxes = rotation === 90 || rotation === 270;
            const displayWidth = swapsAxes ? nativeHeight : nativeWidth;
            const displayHeight = swapsAxes ? nativeWidth : nativeHeight;
            // Il 100% riempie l'intero pannello: la dimensione eccedente resta scrollabile.
            const fitScale = Math.max(.01, viewport.clientWidth / displayWidth, viewport.clientHeight / displayHeight);
            const scaledWidth = nativeWidth * fitScale * mapZoom;
            const scaledHeight = nativeHeight * fitScale * mapZoom;
            canvas.style.width = `${scaledWidth}px`;
            canvas.style.height = `${scaledHeight}px`;
            canvas.style.transformOrigin = 'center center';
            canvas.style.transform = rotation ? `rotate(${rotation}deg)` : 'none';
            const stage = container.querySelector('[data-map-stage]');
            if (stage) {
              stage.style.setProperty('--map-stage-width', `${swapsAxes ? scaledHeight : scaledWidth}px`);
              stage.style.setProperty('--map-stage-height', `${swapsAxes ? scaledWidth : scaledHeight}px`);
            }
          }
          if (output) output.textContent = `${Math.round(mapZoom * 100)}%`;
        };
        container.querySelector('[data-map-zoom-in]')?.addEventListener('click', () => { mapZoom = Math.min(2.5, mapZoom + .25); syncMapZoom(); });
        container.querySelector('[data-map-zoom-out]')?.addEventListener('click', () => { mapZoom = Math.max(.5, mapZoom - .25); syncMapZoom(); });
        const zoomViewport = container.querySelector('[data-map-viewport]');
        if (zoomViewport) {
          let pinchState = null;
          const touchDistance = (touches) => Math.hypot(touches[1].clientX - touches[0].clientX, touches[1].clientY - touches[0].clientY);
          const touchCenter = (touches, rect) => ({
            x: ((touches[0].clientX + touches[1].clientX) / 2) - rect.left,
            y: ((touches[0].clientY + touches[1].clientY) / 2) - rect.top
          });
          zoomViewport.addEventListener('touchstart', (event) => {
            if (event.touches.length !== 2) return;
            mapCanvas?.querySelector('.game-map-token.is-dragging')?.dispatchEvent(new Event('pointercancel'));
            const rect = zoomViewport.getBoundingClientRect();
            const center = touchCenter(event.touches, rect);
            pinchState = {
              distance: Math.max(1, touchDistance(event.touches)),
              zoom: mapZoom,
              contentX: (zoomViewport.scrollLeft + center.x) / mapZoom,
              contentY: (zoomViewport.scrollTop + center.y) / mapZoom
            };
            zoomViewport.classList.add('is-pinching');
          }, { passive: true });
          zoomViewport.addEventListener('touchmove', (event) => {
            if (!pinchState || event.touches.length !== 2) return;
            event.preventDefault();
            const rect = zoomViewport.getBoundingClientRect();
            const center = touchCenter(event.touches, rect);
            mapZoom = Math.max(.5, Math.min(2.5, pinchState.zoom * (touchDistance(event.touches) / pinchState.distance)));
            syncMapZoom();
            zoomViewport.scrollLeft = (pinchState.contentX * mapZoom) - center.x;
            zoomViewport.scrollTop = (pinchState.contentY * mapZoom) - center.y;
          }, { passive: false });
          const endPinch = (event) => {
            if (event.touches.length >= 2) return;
            pinchState = null;
            zoomViewport.classList.remove('is-pinching');
          };
          zoomViewport.addEventListener('touchend', endPinch, { passive: true });
          zoomViewport.addEventListener('touchcancel', endPinch, { passive: true });
        }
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
            const unavailable = (lobby.mapCells || []).some((cell) => cell.cell_type === 'void' && Number(cell.grid_x) === gridX && Number(cell.grid_y) === gridY);
            if (!valid || unavailable) {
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
              const occupied = new Set(lobby.tokens.filter((token) => String(token.map_id) === String(currentMapForDrag.id) && String(token.id) !== String(selectedMapToken.id)).map((token) => `${token.grid_x}:${token.grid_y}`));
              const cells = tacticalRangeCells(currentMapForDrag, selectedMapToken, Math.floor(speedMeters / 1.5), lobby.mapCells || [], true).filter((entry) => !occupied.has(`${entry.gridX}:${entry.gridY}`));
              renderTacticalRange(mapCanvas, currentMapForDrag, selectedMapToken, cells, 'movement');
              mapCanvas.querySelectorAll('[data-move-target]').forEach((target) => target.addEventListener('click', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const [gridX, gridY] = target.dataset.moveTarget.split(':').map(Number);
                target.disabled = true;
                const from = { gridX: selectedMapToken.grid_x, gridY: selectedMapToken.grid_y };
                try {
                  await moveGameMapToken(roomId, currentMapForDrag.id, selectedMapToken.id, gridX, gridY);
                  void publishTokenMovement(selectedMapToken, currentMapForDrag.id, from, { gridX, gridY });
                  selectedMapToken.grid_x = gridX;
                  selectedMapToken.grid_y = gridY;
                  if (String(lobby.room.master_user_id) === String(state.user.id)) pushHistory({ type: 'move', mapId: currentMapForDrag.id, tokenId: selectedMapToken.id, from });
                  tacticalMode = null;
                  paint();
                  createToast(`${selectedMapToken.name} si è spostato di ${Math.round(Math.hypot(gridX - from.gridX, gridY - from.gridY) * 1.5 * 10) / 10} m`);
                } catch (error) {
                  target.disabled = false;
                  createToast(formatError(error), 'error');
                }
              }));
            } else if (tacticalMode === 'attack') {
              const weapon = String(selectedMapToken.owner_user_id) === String(state.user.id)
                ? (state.cache?.items || []).find((item) => String(item.id) === String(selectedWeaponId))
                : null;
              const rangeMeters = weapon?.weapon_range === 'ranged' || weapon?.range_normal
                ? Number(weapon.range_normal) || 1.5
                : Number(weapon?.melee_range) || 1.5;
              const cells = tacticalRangeCells(currentMapForDrag, selectedMapToken, Math.max(1, Math.ceil(rangeMeters / 1.5)), lobby.mapCells || [], false);
              renderTacticalRange(mapCanvas, currentMapForDrag, selectedMapToken, cells, 'attack');
            } else if (tacticalMode === 'measure') {
              mapCanvas.classList.add('is-measuring-distance');
              mapCanvas.addEventListener('click', (event) => {
                if (event.target.closest('.game-map-token')) return;
                event.preventDefault();
                event.stopPropagation();
                const target = mapGridPosition(event, mapCanvas, currentMapForDrag);
                if (!target.valid) return;
                const key = `${target.gridX},${target.gridY}`;
                const fogged = (lobby.mapCells || []).some((cell) => cell.cell_type === 'fog' && `${cell.grid_x},${cell.grid_y}` === key);
                const isMaster = String(lobby.room.master_user_id) === String(state.user.id);
                const isDark = Boolean(currentMapForDrag.ambient_darkness) || (lobby.mapCells || []).some((cell) => cell.cell_type === 'darkness' && `${cell.grid_x},${cell.grid_y}` === key);
                const lit = (lobby.mapLights || []).some((light) => Math.hypot((target.gridX + .5) - (Number(light.grid_x) + .5), (target.gridY + .5) - (Number(light.grid_y) + .5)) <= Number(light.radius_m) / 1.5);
                const darkvisionRange = selectedCharacter?.data?.darkvision_enabled ? Number(selectedCharacter.data.darkvision_range_m) || 18 : 0;
                const seenWithDarkvision = darkvisionRange > 0 && Math.hypot(target.gridX - Number(selectedMapToken.grid_x), target.gridY - Number(selectedMapToken.grid_y)) <= darkvisionRange / 1.5;
                if (!isMaster && (fogged || (isDark && !lit && !seenWithDarkvision))) {
                  createToast('Questa casella non è visibile', 'error');
                  return;
                }
                renderDistanceMeasurement(mapCanvas, currentMapForDrag, selectedMapToken, target);
              });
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
              if (!position.valid) return;
              const columns = Math.max(Number(currentMapForDrag.grid_columns) || 0, Math.ceil(position.nativeWidth / position.cell));
              const rows = Math.max(Number(currentMapForDrag.grid_rows) || 0, Math.ceil(position.nativeHeight / position.cell));
              for (let offsetY = 0; offsetY < brushSize; offsetY += 1) for (let offsetX = 0; offsetX < brushSize; offsetX += 1) {
                const gridX = position.gridX + offsetX;
                const gridY = position.gridY + offsetY;
                const key = `${gridX},${gridY}`;
                if (gridX < 0 || gridY < 0 || gridX >= columns || gridY >= rows || painting.has(key)) continue;
                const preview = document.createElement('span');
                preview.className = `game-map-paint-preview game-map-paint-preview--${terrainMode}`;
                placePreview(preview, { ...position, gridX, gridY });
                mapCanvas.append(preview);
                painting.set(key, { gridX, gridY, preview });
              }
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
              const previousCells = painted.map((cell) => ({ gridX: cell.gridX, gridY: cell.gridY, previousType: (lobby.mapCells || []).find((entry) => String(entry.map_id) === String(currentMapForDrag.id) && Number(entry.grid_x) === cell.gridX && Number(entry.grid_y) === cell.gridY)?.cell_type || null }));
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
            if (tacticalMode === 'measure' || event.target.closest('[data-move-target]')) return;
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
              void publishRoomEvent({ mapId: targetMapId, eventType: 'token_move', summary: `${token.name || 'Una pedina'} è passata a un'altra mappa`, payload: { token_id: token.id, token_name: token.name, from_map_id: transferOrigin.mapId, to_map_id: targetMapId } });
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
            let activePointerId = null;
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
              activePointerId = event.pointerId;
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
              if (!tokenElement.hasPointerCapture(event.pointerId)) { activePointerId = null; finishDrag(); return; }
              tokenElement.releasePointerCapture(event.pointerId);
              activePointerId = null;
              tokenElement.classList.remove('is-dragging');
              dropTarget.remove();
              if (hasMoved) tokenElement.dataset.suppressClick = 'true';
              if (!hasMoved || !dragPosition?.valid) { finishDrag(); return; }
              if ((lobby.mapCells || []).some((cell) => cell.cell_type === 'void' && Number(cell.grid_x) === dragPosition.gridX && Number(cell.grid_y) === dragPosition.gridY)) {
                tokenElement.style.left = originalLeft;
                tokenElement.style.top = originalTop;
                createToast('Questa casella non fa parte della mappa', 'error');
                finishDrag();
                return;
              }
              const token = lobby.tokens.find((entry) => String(entry.id) === String(tokenElement.dataset.mapTokenId));
              if (!token || (Number(token.grid_x) === dragPosition.gridX && Number(token.grid_y) === dragPosition.gridY)) { finishDrag(); return; }
              const previous = { gridX: token.grid_x, gridY: token.grid_y };
              token.grid_x = dragPosition.gridX;
              token.grid_y = dragPosition.gridY;
              try {
                await moveGameMapToken(roomId, currentMapForDrag.id, token.id, dragPosition.gridX, dragPosition.gridY);
                void publishTokenMovement(token, currentMapForDrag.id, previous, { gridX: dragPosition.gridX, gridY: dragPosition.gridY });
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
              if (activePointerId !== null && tokenElement.hasPointerCapture(activePointerId)) tokenElement.releasePointerCapture(activePointerId);
              activePointerId = null;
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
        container.querySelector('[data-rotate-invite]')?.addEventListener('click', async () => { try { lobby.room.invite_code = await rotateGameRoomInvite(roomId); paint(); createToast('Codice rigenerato'); } catch (error) { createToast(formatError(error), 'error'); } });
        container.querySelector('[data-delete-room]')?.addEventListener('click', async () => {
          if (!await openConfirmModal({ title: 'Eliminare la sessione?', message: 'La stanza, le mappe e tutte le pedine verranno eliminate definitivamente.', confirmLabel: 'Elimina sessione' })) return;
          try { cleanupRealtime?.(); cleanupRealtime = null; await deleteGameRoom(roomId); createToast('Sessione eliminata'); await leaveLobby(); }
          catch (error) { createToast(formatError(error), 'error'); }
        });
        container.querySelector('[data-leave-room]')?.addEventListener('click', async (event) => {
          if (!await openConfirmModal({ title: 'Uscire dalla stanza?', message: 'Potrai rientrare soltanto usando nuovamente il codice.', confirmLabel: 'Esci' })) return;
          event.currentTarget.disabled = true;
          try {
            await leaveGameRoom(roomId);
            cleanupRealtime?.();
            cleanupRealtime = null;
            createToast('Hai lasciato la stanza');
            await leaveLobby();
          } catch (error) {
            event.currentTarget.disabled = false;
            createToast(formatError(error), 'error');
          }
        });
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
        container.querySelector('[data-toggle-map-edit]')?.addEventListener('click', () => {
          mapEditMode = !mapEditMode;
          terrainMode = null;
          lightMode = false;
          paint();
        });
        container.querySelectorAll('[data-map-brush-size]').forEach((button) => button.addEventListener('click', () => {
          brushSize = Math.max(1, Number(button.dataset.mapBrushSize) || 1);
          paint();
        }));
        container.querySelector('[data-map-edit-undo]')?.addEventListener('click', () => { void undoLast(); });
        container.querySelector('[data-map-edit-confirm]')?.addEventListener('click', () => {
          history.length = 0;
          mapEditMode = false;
          terrainMode = null;
          lightMode = false;
          paint();
          createToast('Modifiche della mappa confermate');
        });
        container.querySelector('[data-map-edit-reset]')?.addEventListener('click', async () => {
          const currentMap = lobby.maps.find((map) => map.is_active);
          if (!currentMap || !await openConfirmModal({ title: 'Resettare la mappa?', message: 'Verranno rimossi ostacoli, terreno, nebbia, oscurità, luci e tutte le pedine presenti su questa mappa.', confirmLabel: 'Reset mappa' })) return;
          try {
            const cells = (lobby.mapCells || []).filter((cell) => String(cell.map_id) === String(currentMap.id)).map((cell) => ({ gridX: Number(cell.grid_x), gridY: Number(cell.grid_y) }));
            const tokens = lobby.tokens.filter((token) => String(token.map_id) === String(currentMap.id));
            const lights = (lobby.mapLights || []).filter((light) => String(light.map_id) === String(currentMap.id));
            await Promise.all([
              cells.length ? paintGameMapCells({ roomId, mapId: currentMap.id, cells, cellType: null }) : Promise.resolve(),
              ...tokens.map((token) => deleteGameMapToken(roomId, currentMap.id, token.id)),
              ...lights.map((light) => deleteGameMapLight(roomId, light.id))
            ]);
            history.length = 0;
            lobby = await fetchGameRoom(roomId);
            terrainMode = null;
            lightMode = false;
            paint();
            createToast('Mappa ripulita');
          } catch (error) { createToast(formatError(error), 'error'); }
        });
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
            mapEditMode = false;
            tacticalMode = null;
            pendingToken = null;
            paint();
            createToast('Mappa attivata');
          } catch (error) {
            button.disabled = false;
            createToast(formatError(error), 'error');
          }
        }));
        container.querySelector('[data-map-board]')?.addEventListener('click', async () => {
          let changed = false;
          let message = '';
          try {
            while (!changed) {
              const management = await openMapManagement(lobby.maps, lobby.tokens);
              if (!management) return;
              const selectedMap = management.mapId ? lobby.maps.find((map) => String(map.id) === String(management.mapId)) : null;
              if (management.action === 'add') {
                changed = await openMapUpload(roomId);
                message = 'Mappa aggiunta al dungeon';
              } else if (management.action === 'edit') {
                if (!selectedMap) throw new Error('La mappa selezionata non è più disponibile.');
                const overview = { tokens: lobby.tokens.filter((token) => String(token.map_id) === String(selectedMap.id)).length, terrain: (lobby.mapCells || []).filter((cell) => String(cell.map_id) === String(selectedMap.id) && !['fog', 'darkness'].includes(cell.cell_type)).length, fog: (lobby.mapCells || []).filter((cell) => String(cell.map_id) === String(selectedMap.id) && cell.cell_type === 'fog').length };
                const result = await openMapSettings(roomId, selectedMap, overview);
                changed = Boolean(result);
                message = result?.deleted ? 'Mappa eliminata' : 'Mappa aggiornata';
              }
            }
            setGlobalLoading(true);
            lobby = await fetchGameRoom(roomId);
            mapZoom = 1;
            paint();
            createToast(message);
          } catch (error) {
            createToast(formatError(error), 'error');
          } finally {
            if (changed) setGlobalLoading(false);
          }
        });
      };
      paint();
      const presenceDisplayName = actorName;
      cleanupRealtime = subscribeToGameRoom(roomId, {
        userId: state.user.id,
        displayName: presenceDisplayName,
        // Il polling e' solo una rete di sicurezza per i client partecipanti:
        // alcuni browser Android sospendono gli eventi websocket mentre la UI resta attiva.
        fallbackPollMs: String(lobby.room.master_user_id) === String(state.user.id) ? 0 : 1500,
        onPersistentChange: () => {
          clearTimeout(realtimeRefreshTimer);
          realtimeRefreshTimer = setTimeout(async () => {
            if (realtimeRefreshInFlight) return;
            realtimeRefreshInFlight = true;
            try {
              const previousFingerprint = gameRoomRenderFingerprint(lobby);
              const refreshedLobby = await fetchGameRoom(roomId);
              lobby = refreshedLobby;
              if (gameRoomRenderFingerprint(refreshedLobby) !== previousFingerprint) paint();
            } catch (error) {
              console.warn('Aggiornamento realtime stanza non riuscito', error);
            } finally {
              realtimeRefreshInFlight = false;
            }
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
    cleanupDiceRoll?.();
    cleanupDiceRoll = null;
  };
  if (!embedded) window.addEventListener('hashchange', dispose, { once: true });
  return dispose;
}
