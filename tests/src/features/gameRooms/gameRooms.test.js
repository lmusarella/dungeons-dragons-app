import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { tacticalRangeCells } from '../../../../src/app/features/gameRooms/gameRooms.controller.js';

describe('game rooms entry point and Supabase integration', () => {
  it('registers the authenticated route and exposes it from the main menu', () => {
    const main = readFileSync('src/main.js', 'utf8');
    const layout = readFileSync('src/app/core/shell/header.view.js', 'utf8') + readFileSync('src/app/core/shell/header.constants.js', 'utf8');
    const router = readFileSync('src/app/core/shell/navigation/routeRenderer.js', 'utf8') + '\n' + readFileSync('src/app/core/shell/navigation/constants.js', 'utf8');
    const shortcut = readFileSync('src/app/features/home/shortcuts/dungeon/index.js', 'utf8');
    expect(main).not.toContain("registerRoute('game-rooms'");
    expect(layout).not.toContain("route: 'game-rooms'");
    expect(router).not.toContain("'game-rooms'");
    expect(shortcut).toContain('renderGameRooms');
  });

  it('uses the secured room RPCs and a private realtime channel', () => {
    const api = [
      readFileSync('src/app/features/gameRooms/services/gameRooms.repository.js', 'utf8'),
      readFileSync('src/app/features/gameRooms/realtime/gameRoomRealtime.js', 'utf8')
    ].join('\n');
    expect(api).toContain("rpc('create_game_room'");
    expect(api).toContain("rpc('join_game_room'");
    expect(api).toContain("rpc('leave_game_room'");
    expect(api).toContain("rpc('kick_game_room_member'");
    expect(api).toContain("rpc('rotate_game_room_invite'");
    expect(api).toContain('export async function deleteGameRoom');
    expect(api).toContain('export async function createGameMap');
    expect(api).toContain('export async function activateGameMap');
    expect(api).toContain("storage.from('game-maps').upload");
    expect(api).toContain("rpc('activate_game_map'");
    expect(api).toContain("rpc('get_game_room_participants'");
    expect(api).toContain("from('shared_creatures')");
    expect(api).toContain('export async function createCreatureMapToken');
    expect(api).toContain('export async function updateGameMapSettings');
    expect(api).toContain('export async function deleteGameMap');
    expect(api).toContain('export async function createCharacterMapToken');
    expect(api).toContain('export async function moveGameMapToken');
    expect(api).toContain('export async function deleteGameMapToken');
    expect(api).toContain("rpc('remove_game_map_token'");
    expect(api).toContain("rpc('place_own_game_token'");
    expect(api).toContain('cleanup.updatePresence');
    expect(api).toContain('config: { private: true');
    expect(api).toContain("table: 'game_room_members'");
    expect(api).toContain("table: 'game_maps'");
    expect(api).toContain("table: 'game_map_tokens'");
    expect(api).toContain("table: 'game_map_cells'");
    expect(api).toContain("table: 'game_room_events'");
    expect(api).toContain("rpc('record_game_room_event'");
    expect(api).toContain('export async function setGameMapCell');
    expect(api).toContain("createSignedUrl(path");
    expect(api).not.toContain("master_user_id: userId");
  });

  it('renders the realtime log for masters and players and exposes notifications in the header', () => {
    const view = readFileSync('src/app/features/gameRooms/gameRooms.view.js', 'utf8');
    const controller = readFileSync('src/app/features/gameRooms/gameRooms.controller.js', 'utf8');
    const header = readFileSync('src/app/core/shell/header.view.js', 'utf8');
    const notifications = readFileSync('src/app/core/notifications/notifications.controller.js', 'utf8');
    expect(view).toContain('game-room-activity-panel');
    expect(view).toContain('data-room-chat-form');
    expect(view).toContain('game-room-activity--full');
    expect(controller).toContain("eventType: 'dice_roll'");
    expect(controller).toContain("eventType: 'token_move'");
    expect(controller).toContain("eventType: 'chat'");
    expect(header).toContain('data-notifications-button');
    expect(header).toContain('data-notifications-count');
    expect(notifications).toContain("cardClass: ['modal-card--shortcut-size', 'modal-card--notifications']");
  });

  it('starts creation and joining from the rooms page', () => {
    const view = [
      readFileSync('src/app/features/gameRooms/gameRooms.controller.js', 'utf8'),
      readFileSync('src/app/features/gameRooms/gameRooms.view.js', 'utf8')
    ].join('\n');
    const styles = readFileSync('src/styles/features/gameRooms.css', 'utf8');
    expect(view).toContain('data-create-room');
    expect(view).toContain('data-join-room');
    expect(view).toContain('Crea stanza di gioco');
    expect(view).toContain('Entra in una stanza');
    expect(view).toContain('game-room-character-picker');
    expect(view).toContain('game-room-map-panel');
    expect(view).toContain('game-map-canvas');
    expect(view).toContain('data-map-zoom-in');
    expect(view).toContain('data-delete-room');
    expect(view).toContain('game-room-invite__code');
    expect(view).not.toContain('data-copy-invite');
    expect(view).toContain('data-rotate-invite');
    expect(view).toContain('openMapUpload');
    expect(view).not.toContain('Editor mappe: prossimo passaggio');
    expect(view).toContain('game-map-color-picker');
    expect(view).toContain('game-map-editor');
    expect(view).toContain('game-room-form__primary');
    expect(view).toContain('attachNumberStepper');
    expect(view).toContain('game-room-create-wizard__nav ui-wizard-nav');
    expect(view).toContain('data-room-create-panel="1"');
    expect(view).toContain('data-room-create-panel="2"');
    expect(view).toContain('buildMapTemplatePicker');
    expect(view).toContain('createMapsFromTemplate');
    expect(view).toContain('data-map-slide');
    expect(view).toContain('game-room-map-switchbar');
    expect(view).toContain('Gestione mappe');
    expect(view).toContain('openMapManagement');
    expect(view).toContain('game-map-management__track');
    expect(view).toContain('activateGameMap(roomId, mapId)');
    expect(view).not.toContain('openMapBoard');
    expect(view).toContain('configureGameMapPiece');
    expect(view).toContain('data-map-board');
    expect(view).not.toContain('Composizione dungeon');
    expect(view).toContain('name="player_visible"');
    expect(view).toContain('name="open_on_table"');
    expect(view).toContain('name="map_rotation"');
    expect(view).toContain('name="fog_enabled"');
    expect(view).toContain('name="ambient_darkness"');
    expect(view).toContain("cancelLabel: 'Indietro'");
    expect(view).toContain('game-map-management__occupants');
    expect(view).toContain('data-map-rotation');
    expect(view).toContain('rotation === 90');
    expect(view).not.toContain('data-delete-map');
    expect(view).not.toContain('data-map-settings');
    expect(view).not.toContain('data-manage-maps');
    expect(view).toContain('game-room-member-avatar');
    expect(view).toContain('game-map-drop-target');
    expect(view).not.toContain('data-token-action="status"');
    expect(view).not.toContain('data-token-action="more"');
    expect(view).toContain('game-room-legend');
    expect(view).toContain('data-position-token');
    expect(view).toContain('data-remove-map-token');
    expect(view).toContain('is-lobby-selectable');
    expect(view).not.toContain('game-room-member-drag-ghost');
    expect(view).not.toContain('game-room-creature-drag-ghost');
    expect(view).toContain('game-room-creature-palette');
    expect(view).toContain('game-room-member-hp');
    expect(view).not.toContain('game-room-invite--inline');
    expect(view).toContain('game-room-maphead__navigation');
    expect(view).toContain('game-room-map-edit-footer');
    expect(view).toContain("label: 'Gestione mappe'");
    expect(view).toContain("label: 'Elimina sessione'");
    expect(view).not.toContain('game-room-delete-panel');
    expect(view).not.toContain('game-room-map-switchbar__delete');
    expect(view).not.toContain('game-room-map-switchbar__actions');
    expect(view).toMatch(/game-room-invite[\s\S]*game-room-legend/);
    expect(styles).toContain('.game-map-management__slide');
    expect(view).not.toContain('data-creature-rules');
    expect(view).toContain('data-staged-id');
    expect(view).toContain('game-room-placed-creatures');
    expect(view).toContain('rules_version');
    expect(view).toContain('game-room-member-self');
    expect(view).not.toContain('game-map-token-hp');
    expect(view).toContain('focusTokenId');
    expect(view).toContain("type: 'transfer'");
    expect(view).toContain("showStep(activeStep)");
    expect(view).toContain('setGlobalLoading(true)');
    expect(view).toContain('data-token-details');
    expect(view).toContain('data-tactical-mode="attack"');
    expect(view).toContain('data-tactical-mode="movement"');
    expect(view).toContain('data-tactical-mode="measure"');
    expect(view).toContain('data-move-target');
    expect(view).toContain('data-leave-room');
    expect(view).toContain('name="map_source" value="blank"');
    expect(view).toContain('data-terrain-mode="void"');
    expect(view).toContain('data-terrain-mode="difficult"');
    expect(view).toContain('data-terrain-mode="obstacle"');
    expect(view).toContain('data-terrain-mode="darkness"');
    expect(view).toContain('game-map-vision-layer');
    expect(view).toContain('viewerDarkvisionRangeM');
    expect(view).not.toContain('data-room-menu');
    expect(view).toContain('data-native-width');
    expect(view).toContain('data-map-stage');
    expect(view).toContain('const fitScale =');
    expect(view).toContain('viewport.clientWidth / displayWidth, viewport.clientHeight / displayHeight');
    expect(view).not.toContain('Math.min(viewport.clientWidth / displayWidth, viewport.clientHeight / displayHeight)');
    expect(view).toContain('game-map-placement-overlay');
    expect(view).toContain('const players = members');
    expect(view).not.toContain('masterListed');
    expect(view).toContain('Da posizionare');
    expect(view).toContain('Già posizionate');
    expect(view).toContain('dmCharacters =');
    expect(view).toContain("token.querySelector('.game-map-token__detail-action')?.remove()");
    expect(view).toContain("container.querySelector('[data-map-range-layer]')?.replaceChildren()");
    expect(view).toContain("container.querySelector('[data-tactical-actions]')?.remove()");
    expect(styles).not.toContain('transition: width .16s ease,height .16s ease');
    expect(styles).toContain('.game-map-template-grid');
  });

  it('offre template locali per mappe singole e dungeon modulari', () => {
    const templates = readFileSync('src/app/features/gameRooms/mapTemplates.js', 'utf8');
    expect(templates).toContain("template('castello'");
    expect(templates).toContain("template('grotta'");
    expect(templates).toContain("template('villaggio'");
    expect(templates).toContain("], 'castello')");
    expect(templates).toContain("], 'villaggio')");
    expect(templates).toContain('template.overviewImageUrl');
    expect(templates).toContain('mappa_bosco_1.png');
    expect(templates).not.toContain('.svg');
    expect(templates).toContain("kind: maps.length > 1 ? 'dungeon' : 'single'");
    expect(templates).toContain('selectedTemplateMaps');
    expect(templates).toContain('data-map-template-track');
    expect(templates).toContain('assetPath: `img/map-templates/${folder}/${file}`');
    expect(templates).not.toContain('canvas.toBlob');
    expect(templates).toContain('playerVisible: false');
    expect(templates).toContain('initialFog, puzzleX');
  });

  it('protegge e dispone i pezzi del dungeon con una migrazione additiva', () => {
    const migration = readFileSync('db/add_game_map_puzzle_visibility.sql', 'utf8');
    expect(migration).toContain('is_player_visible boolean not null default false');
    expect(migration).toContain('image_asset_path text');
    expect(migration).toContain('puzzle_rotation');
    expect(migration).toContain('configure_game_map_piece');
    expect(migration).toContain('initialize_game_map_fog');
    expect(migration).toContain("NEW.map_id <> OLD.map_id and not dnd_game_private.is_game_master");
    expect(migration).toContain('or (is_player_visible and dnd_game_private.is_game_participant(room_id))');
  });

  it('calcola il movimento con diagonali alternate, terreno difficile e ostacoli', () => {
    const map = { grid_columns: 10, grid_rows: 10, image_width_px: 640, image_height_px: 640, grid_cell_size_px: 64 };
    const token = { grid_x: 4, grid_y: 4 };
    const cells = tacticalRangeCells(map, token, 2, [
      { grid_x: 5, grid_y: 4, cell_type: 'difficult' },
      { grid_x: 4, grid_y: 5, cell_type: 'obstacle' }
    ], true);
    const oneCellMovement = tacticalRangeCells(map, token, 1, [
      { grid_x: 5, grid_y: 4, cell_type: 'difficult' }
    ], true);
    expect(cells).toContainEqual({ gridX: 5, gridY: 4 });
    expect(cells).not.toContainEqual({ gridX: 4, gridY: 5 });
    expect(oneCellMovement).not.toContainEqual({ gridX: 5, gridY: 4 });
    expect(tacticalRangeCells(map, token, 2, [{ grid_x: 3, grid_y: 4, cell_type: 'void' }], true)).not.toContainEqual({ gridX: 3, gridY: 4 });

    const openMap = { ...map, grid_columns: 20, grid_rows: 20 };
    const centeredToken = { grid_x: 10, grid_y: 10 };
    const sixSquares = tacticalRangeCells(openMap, centeredToken, 6, [], true);
    expect(sixSquares).toContainEqual({ gridX: 16, gridY: 10 });
    expect(sixSquares).toContainEqual({ gridX: 14, gridY: 14 });
    expect(sixSquares).not.toContainEqual({ gridX: 15, gridY: 15 });
  });

  it('mostra nella legenda i simboli tattici della mappa', () => {
    const view = [
      readFileSync('src/app/features/gameRooms/gameRooms.controller.js', 'utf8'),
      readFileSync('src/app/features/gameRooms/gameRooms.view.js', 'utf8')
    ].join('\n');
    const styles = readFileSync('src/styles/features/gameRooms.css', 'utf8');
    expect(view).toContain('game-room-legend__difficult');
    expect(view).toContain('game-room-legend__obstacle');
    expect(view).toContain('game-room-legend__attack');
    expect(view).toContain('game-room-legend__movement');
    expect(view).toContain('Portata in mischia');
    expect(styles).toContain('.game-room-legend__difficult');
  });

  it('protegge terreno e ostacoli con RLS riservata al Dungeon Master', () => {
    const migration = readFileSync('db/extend_game_map_tactical_cells.sql', 'utf8');
    expect(migration).toContain('create table if not exists public.game_map_cells');
    expect(migration).toContain("cell_type in ('difficult','obstacle')");
    expect(migration).toContain('dnd_game_private.is_game_master(room_id)');
    expect(migration).toContain('game_map_cells_position_unique');
    expect(migration).toContain('grid_columns between 1 and 5000');
    expect(migration).toContain('speed_m text');
  });

  it('supporta mappe vuote con sfondo colorato e celle escluse', () => {
    const migration = readFileSync('db/add_game_map_blank_canvas.sql', 'utf8');
    const repository = readFileSync('src/app/features/gameRooms/services/gameRooms.repository.js', 'utf8');
    expect(migration).toContain('background_color text');
    expect(migration).toContain("'darkness','void'");
    expect(repository).toContain('background_color: backgroundColor');
  });
});
