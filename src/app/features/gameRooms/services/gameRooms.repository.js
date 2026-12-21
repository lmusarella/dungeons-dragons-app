import { supabase } from '../../../core/database/supabase.js';
import { queryCatalogRows } from '../../../core/catalogCache/catalogBootEngine.js';
import { crOf } from '../../home/displayCharacter/wildShapePicker.js';

const signedMapUrlCache = new Map();

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

async function getSignedMapUrl(path) {
  const cached = signedMapUrlCache.get(path);
  if (cached?.expiresAt > Date.now()) return cached.url;
  const { data, error } = await supabase.storage.from('game-maps').createSignedUrl(path, 3600);
  if (error) throw error;
  const url = data?.signedUrl || '';
  signedMapUrlCache.set(path, { url, expiresAt: Date.now() + 50 * 60 * 1000 });
  return url;
}

export async function fetchGameRooms(userId) {
  const rooms = unwrap(await supabase
    .from('game_rooms')
    .select('id,master_user_id,title,description,invite_code,status,max_players,rules_version,created_at,updated_at')
    .order('updated_at', { ascending: false })) || [];
  if (!rooms.length) return [];
  const members = unwrap(await supabase
    .from('game_room_members')
    .select('room_id,user_id,membership_status')
    .in('room_id', rooms.map((room) => room.id))
    .eq('membership_status', 'joined')) || [];
  const counts = members.reduce((map, member) => map.set(member.room_id, (map.get(member.room_id) || 0) + 1), new Map());
  return rooms.map((room) => ({
    ...room,
    isMaster: String(room.master_user_id) === String(userId),
    participantCount: (counts.get(room.id) || 0) + 1
  }));
}

export async function createGameRoom({ title, description, maxPlayers, rulesVersion = '2014', signal = null }) {
  let request = supabase.rpc('create_game_room', {
    p_title: String(title || '').trim(),
    p_description: String(description || '').trim() || null,
    p_max_players: Number(maxPlayers) || 8,
    p_rules_version: String(rulesVersion).includes('2024') ? '2024' : '2014'
  });
  if (signal) request = request.abortSignal(signal);
  const room = unwrap(await request);
  return Array.isArray(room) ? room[0] : room;
}

export async function joinGameRoom({ inviteCode, characterId, displayName }) {
  return unwrap(await supabase.rpc('join_game_room', {
    p_invite_code: String(inviteCode || '').trim().toUpperCase(),
    p_character_id: characterId || null,
    p_display_name: String(displayName || '').trim() || null
  }));
}

export async function fetchGameRoom(roomId) {
  const room = unwrap(await supabase.from('game_rooms').select('*').eq('id', roomId).single());
  const members = unwrap(await supabase
    .from('game_room_members')
    .select('room_id,user_id,character_id,display_name,membership_status,joined_at,updated_at')
    .eq('room_id', roomId)
    .eq('membership_status', 'joined')
    .order('joined_at')) || [];
  const { data: participantProfiles, error: profilesError } = await supabase.rpc('get_game_room_participants', { p_room_id: roomId });
  let characters = [];
  if (!profilesError) {
    characters = (participantProfiles || []).filter((profile) => profile.character_id).map((profile) => ({
      id: profile.character_id,
      user_id: profile.user_id,
      name: profile.character_name || profile.display_name,
      data: {
        avatar_url: profile.avatar_url || '',
        hp: {
          current: profile.hp_current === null ? null : Number(profile.hp_current),
          max: profile.hp_max === null ? null : Number(profile.hp_max)
        },
        speed: profile.speed_m === null || profile.speed_m === undefined ? null : Number(profile.speed_m)
      }
    }));
  } else {
    const characterIds = members.map((member) => member.character_id).filter(Boolean);
    characters = characterIds.length
      ? (unwrap(await supabase.from('characters').select('id,user_id,name,data').in('id', characterIds)) || [])
      : [];
  }
  const charactersById = new Map(characters.map((character) => [String(character.id), character]));
  const enrichedMembers = members.map((member) => ({
    ...member,
    character: member.character_id ? charactersById.get(String(member.character_id)) || null : null
  }));
  const rawMaps = unwrap(await supabase.from('game_maps').select('*').eq('room_id', roomId).order('created_at')) || [];
  const maps = await Promise.all(rawMaps.map(async (map) => {
    if (map.image_asset_path) return { ...map, imageUrl: `${import.meta.env.BASE_URL}${map.image_asset_path}` };
    if (!map.image_storage_path) return { ...map, imageUrl: '' };
    return { ...map, imageUrl: await getSignedMapUrl(map.image_storage_path) };
  }));
  const activeMap = maps.find((map) => map.is_active);
  const tokens = maps.length
    ? (unwrap(await supabase.from('game_map_tokens').select('*').eq('room_id', roomId).eq('is_removed', false).order('created_at')) || [])
    : [];
  let mapCells = [];
  if (activeMap) {
    const cellsResult = await supabase.from('game_map_cells').select('*').eq('room_id', roomId).eq('map_id', activeMap.id);
    if (!cellsResult.error) mapCells = cellsResult.data || [];
    else if (!['42P01', 'PGRST205'].includes(cellsResult.error.code)) throw cellsResult.error;
  }
  let mapLights = [];
  if (activeMap) {
    const lightsResult = await supabase.from('game_map_lights').select('*').eq('room_id', roomId).eq('map_id', activeMap.id);
    if (!lightsResult.error) mapLights = lightsResult.data || [];
  }
  const events = await fetchGameRoomEvents(roomId);
  return { room, members: enrichedMembers, maps, tokens, mapCells, mapLights, events };
}

export async function fetchGameRoomEvents(roomId, limit = 100) {
  const result = await supabase
    .from('game_room_events')
    .select('id,room_id,map_id,author_user_id,event_type,summary,payload,client_event_id,created_at')
    .eq('room_id', roomId)
    .order('created_at', { ascending: false })
    .limit(Math.max(1, Math.min(200, Number(limit) || 100)));
  if (result.error) {
    // Keep existing rooms usable while the additive migration is being deployed.
    if (['42P01', 'PGRST205'].includes(result.error.code)) return [];
    throw result.error;
  }
  return result.data || [];
}

export async function recordGameRoomEvent({ roomId, mapId = null, eventType, summary, payload = {}, clientEventId = null }) {
  return unwrap(await supabase.rpc('record_game_room_event', {
    p_room_id: roomId,
    p_map_id: mapId || null,
    p_event_type: eventType,
    p_summary: String(summary || '').trim(),
    p_payload: payload && typeof payload === 'object' ? payload : {},
    p_client_event_id: clientEventId || globalThis.crypto?.randomUUID?.() || null
  }));
}

export async function fetchSharedGameCreatures() {
  const cached = queryCatalogRows('shared_creatures', { orderBy: 'name' });
  const rows = cached?.rows || unwrap(await supabase.from('shared_creatures').select('*').limit(1000)) || [];
  return rows.map((row) => {
    const data = row.stat_block_it || row.data || row.creature_data || row.stat_block || {};
    const hpSource = data.hp ?? data.hit_points ?? data.hitPoints ?? row.hit_points ?? row.hp ?? {};
    const hp = typeof hpSource === 'number' || typeof hpSource === 'string'
      ? { current: Number(hpSource), max: Number(hpSource) }
      : hpSource;
    return {
      id: row.id,
      name: row.name_it || row.name || data.name_it || data.name || 'Creatura',
      imageUrl: row.image_url || row.avatar_url || data.image_url || data.avatar_url || '',
      type: row.type || data.type || data.creature_type || 'Creatura',
      rules: String(row.rules_version || row.rules || row.edition || data.rules_version || data.rules || data.edition || data.source_year || '2014').includes('2024') ? '2024' : '2014',
      hpCurrent: Number(hp.current ?? row.hp_current ?? hp.max ?? row.hp_max ?? 0),
      hpMax: Number(hp.max ?? row.hp_max ?? hp.current ?? row.hp_current ?? 0),
      cr: crOf(row),
      size: row.size || data.size || ''
    };
  }).sort((a, b) => a.name.localeCompare(b.name, 'it'));
}

export async function leaveGameRoom(roomId) {
  return unwrap(await supabase.rpc('leave_game_room', { p_room_id: roomId }));
}

export async function kickGameRoomMember(roomId, userId) {
  return unwrap(await supabase.rpc('kick_game_room_member', { p_room_id: roomId, p_user_id: userId }));
}

export async function rotateGameRoomInvite(roomId) {
  return unwrap(await supabase.rpc('rotate_game_room_invite', { p_room_id: roomId }));
}

export async function createGameMap({ roomId, title, file = null, assetPath = null, width = null, height = null, gridCellSize = 64, gridVisible = true, activate = true, playerVisible = false, initialFog = true, ambientDarkness = false, backgroundColor = '#465443', puzzleX = 0, puzzleY = 0, puzzleRotation = 0 }) {
  const mapId = crypto.randomUUID();
  const extension = String(file?.name || '').split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
  const storagePath = `${roomId}/${mapId}/map.${extension}`;
  const gridColumns = Math.max(1, Math.ceil(Number(width) / Number(gridCellSize || 64)));
  const gridRows = Math.max(1, Math.ceil(Number(height) / Number(gridCellSize || 64)));
  const map = unwrap(await supabase.from('game_maps').insert({
    id: mapId,
    room_id: roomId,
    title: String(title || '').trim(),
    image_width_px: width || null,
    image_height_px: height || null,
    image_asset_path: assetPath || null,
    grid_cell_size_px: gridCellSize,
    grid_columns: gridColumns,
    grid_rows: gridRows,
    grid_visible: Boolean(gridVisible),
    is_player_visible: Boolean(playerVisible),
    puzzle_x: Number(puzzleX) || 0,
    puzzle_y: Number(puzzleY) || 0,
    puzzle_rotation: Number(puzzleRotation) || 0,
    fog_initialized: false,
    initial_fog_enabled: Boolean(initialFog),
    ambient_darkness: Boolean(ambientDarkness),
    background_color: backgroundColor
  }).select().single());
  try {
    if (file) {
      unwrap(await supabase.storage.from('game-maps').upload(storagePath, file, { cacheControl: '3600', contentType: file.type, upsert: false }));
      unwrap(await supabase.from('game_maps').update({ image_storage_path: storagePath }).eq('id', mapId).eq('room_id', roomId));
    }
    if (initialFog) {
      unwrap(await supabase.rpc('initialize_game_map_fog', { p_room_id: roomId, p_map_id: mapId }));
    }
    if (activate) unwrap(await supabase.rpc('activate_game_map', { p_room_id: roomId, p_map_id: mapId }));
    return map;
  } catch (error) {
    if (file) await supabase.storage.from('game-maps').remove([storagePath]);
    await supabase.from('game_maps').delete().eq('id', mapId).eq('room_id', roomId);
    throw error;
  }
}

export async function activateGameMap(roomId, mapId) {
  return unwrap(await supabase.rpc('activate_game_map', { p_room_id: roomId, p_map_id: mapId }));
}

export async function configureGameMapPiece(roomId, mapId, { visible, puzzleX, puzzleY, rotation }) {
  return unwrap(await supabase.rpc('configure_game_map_piece', {
    p_room_id: roomId,
    p_map_id: mapId,
    p_visible: Boolean(visible),
    p_puzzle_x: Number(puzzleX) || 0,
    p_puzzle_y: Number(puzzleY) || 0,
    p_rotation: Number(rotation) || 0
  }));
}

export async function updateGameMapSettings(roomId, mapId, settings) {
  const previous = unwrap(await supabase.from('game_maps').select('initial_fog_enabled, grid_cell_size_px, grid_columns, grid_rows').eq('id', mapId).eq('room_id', roomId).single());
  const patch = {
    grid_cell_size_px: Number(settings.gridCellSize),
    grid_color: settings.gridColor,
    grid_visible: Boolean(settings.gridVisible),
    background_color: settings.backgroundColor || '#465443',
    initial_fog_enabled: Boolean(settings.fogEnabled),
    ambient_darkness: Boolean(settings.ambientDarkness)
  };
  if (settings.imageWidth && settings.imageHeight) {
    patch.grid_columns = Math.max(1, Math.ceil(Number(settings.imageWidth) / Number(settings.gridCellSize)));
    patch.grid_rows = Math.max(1, Math.ceil(Number(settings.imageHeight) / Number(settings.gridCellSize)));
  }
  const updated = unwrap(await supabase.from('game_maps').update(patch).eq('id', mapId).eq('room_id', roomId).select().single());
  const fogGridChanged = Boolean(settings.fogEnabled) && (
    Number(previous.grid_cell_size_px) !== Number(patch.grid_cell_size_px)
    || Number(previous.grid_columns) !== Number(patch.grid_columns)
    || Number(previous.grid_rows) !== Number(patch.grid_rows)
  );
  if (Boolean(previous.initial_fog_enabled) !== Boolean(settings.fogEnabled) || fogGridChanged) {
    if (settings.fogEnabled) {
      unwrap(await supabase.rpc('initialize_game_map_fog', { p_room_id: roomId, p_map_id: mapId }));
    } else {
      const cleared = await supabase.from('game_map_cells').delete().eq('room_id', roomId).eq('map_id', mapId).eq('cell_type', 'fog');
      if (cleared.error) throw cleared.error;
      unwrap(await supabase.from('game_maps').update({ fog_initialized: false }).eq('id', mapId).eq('room_id', roomId).select().single());
    }
  }
  return updated;
}

export async function setGameMapImage({ roomId, mapId, file, width, height, gridCellSize = 64 }) {
  const extension = String(file.name).split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
  const storagePath = `${roomId}/${mapId}/map.${extension}`;
  unwrap(await supabase.storage.from('game-maps').upload(storagePath, file, { cacheControl: '3600', contentType: file.type, upsert: true }));
  const gridColumns = Math.max(1, Math.ceil(width / gridCellSize));
  const gridRows = Math.max(1, Math.ceil(height / gridCellSize));
  unwrap(await supabase.from('game_maps').update({ image_storage_path: storagePath, image_asset_path: null, image_width_px: width, image_height_px: height, grid_cell_size_px: gridCellSize, grid_columns: gridColumns, grid_rows: gridRows }).eq('id', mapId).eq('room_id', roomId));
  const preference = unwrap(await supabase.from('game_maps').select('initial_fog_enabled').eq('id', mapId).eq('room_id', roomId).single());
  if (preference.initial_fog_enabled) {
    unwrap(await supabase.rpc('initialize_game_map_fog', { p_room_id: roomId, p_map_id: mapId }));
  }
  return unwrap(await supabase.from('game_maps').update({ fog_initialized: Boolean(preference.initial_fog_enabled) }).eq('id', mapId).eq('room_id', roomId).select().single());
}

export async function transferGameMapToken(roomId, tokenId, targetMapId, gridX = 0, gridY = 0) {
  return unwrap(await supabase.from('game_map_tokens').update({ map_id: targetMapId, grid_x: Number(gridX) || 0, grid_y: Number(gridY) || 0 }).eq('room_id', roomId).eq('id', tokenId).select().single());
}

export async function deleteGameMap(roomId, mapId) {
  const map = unwrap(await supabase.from('game_maps')
    .select('image_storage_path')
    .eq('id', mapId)
    .eq('room_id', roomId)
    .single());
  if (map.image_storage_path) unwrap(await supabase.storage.from('game-maps').remove([map.image_storage_path]));
  if (map.image_storage_path) signedMapUrlCache.delete(map.image_storage_path);
  unwrap(await supabase.from('game_maps').delete().eq('id', mapId).eq('room_id', roomId));
}

export async function createCharacterMapToken({ roomId, mapId, participant, gridX, gridY }) {
  return unwrap(await supabase.from('game_map_tokens').insert({
    room_id: roomId,
    map_id: mapId,
    token_type: 'character',
    character_id: participant.characterId,
    owner_user_id: participant.userId,
    name: participant.name,
    image_url: participant.imageUrl || null,
    grid_x: gridX,
    grid_y: gridY,
    token_data: { hp: { current: participant.hpCurrent ?? null, max: participant.hpMax ?? null }, speed_m: participant.speed ?? 9 }
  }).select().single());
}

export async function createCreatureMapToken({ roomId, mapId, creature, gridX, gridY }) {
  return unwrap(await supabase.from('game_map_tokens').insert({
    room_id: roomId,
    map_id: mapId,
    token_type: 'creature',
    shared_creature_id: creature.id,
    name: creature.name,
    image_url: creature.imageUrl || null,
    grid_x: gridX,
    grid_y: gridY,
    token_data: { hp: { current: creature.hpCurrent, max: creature.hpMax } }
  }).select().single());
}

export async function moveGameMapToken(roomId, mapId, tokenId, gridX, gridY) {
  return unwrap(await supabase.from('game_map_tokens').update({
    grid_x: gridX,
    grid_y: gridY
  }).eq('id', tokenId).eq('room_id', roomId).eq('map_id', mapId).select().single());
}

export async function setGameMapCell({ roomId, mapId, gridX, gridY, cellType }) {
  if (!cellType) {
    return unwrap(await supabase.from('game_map_cells').delete()
      .eq('room_id', roomId).eq('map_id', mapId).eq('grid_x', gridX).eq('grid_y', gridY));
  }
  return unwrap(await supabase.from('game_map_cells').upsert({
    room_id: roomId,
    map_id: mapId,
    grid_x: gridX,
    grid_y: gridY,
    cell_type: cellType
  }, { onConflict: 'map_id,grid_x,grid_y' }).select().single());
}

/** Paints (or erases when `cellType` is null) several cells at once, e.g. terrain or fog of war. */
export async function paintGameMapCells({ roomId, mapId, cells, cellType }) {
  if (!cells.length) return [];
  if (!cellType) {
    await Promise.all(cells.map((cell) => supabase.from('game_map_cells').delete().eq('room_id', roomId).eq('map_id', mapId).eq('grid_x', cell.gridX).eq('grid_y', cell.gridY).then(unwrapDelete)));
    return [];
  }
  return unwrap(await supabase.from('game_map_cells').upsert(
    cells.map((cell) => ({ room_id: roomId, map_id: mapId, grid_x: cell.gridX, grid_y: cell.gridY, cell_type: cellType })),
    { onConflict: 'map_id,grid_x,grid_y' }
  ).select());
}

function unwrapDelete(result) {
  if (result.error) throw result.error;
  return result.data;
}

/** Light points of the map: intensity is 'dim' (fioca), 'normal' (luce) or 'bright' (intensa); the radius is in metres. */
export async function addGameMapLight({ roomId, mapId, gridX, gridY, intensity, radiusMeters }) {
  return unwrap(await supabase.from('game_map_lights').insert({
    room_id: roomId, map_id: mapId, grid_x: gridX, grid_y: gridY, intensity, radius_m: radiusMeters
  }).select().single());
}

export async function updateGameMapLight(roomId, lightId, { intensity, radiusMeters }) {
  return unwrap(await supabase.from('game_map_lights').update({ intensity, radius_m: radiusMeters }).eq('id', lightId).eq('room_id', roomId).select().single());
}

export async function deleteGameMapLight(roomId, lightId) {
  return unwrap(await supabase.from('game_map_lights').delete().eq('id', lightId).eq('room_id', roomId));
}

export async function deleteGameMapToken(roomId, mapId, tokenId) {
  return unwrap(await supabase.rpc('remove_game_map_token', {
    p_room_id: roomId,
    p_map_id: mapId,
    p_token_id: tokenId
  }));
}

export async function placeOwnGameMapToken(roomId, mapId, gridX, gridY) {
  return unwrap(await supabase.rpc('place_own_game_token', {
    p_room_id: roomId,
    p_map_id: mapId,
    p_grid_x: gridX,
    p_grid_y: gridY
  }));
}

export async function deleteGameRoom(roomId) {
  const maps = unwrap(await supabase.from('game_maps').select('image_storage_path').eq('room_id', roomId)) || [];
  const paths = maps.map((map) => map.image_storage_path).filter(Boolean);
  if (paths.length) unwrap(await supabase.storage.from('game-maps').remove(paths));
  unwrap(await supabase.from('game_rooms').delete().eq('id', roomId));
}


/** Rooms the current user has joined, with the character used in each. */
export async function fetchMyRoomMemberships(userId) {
  return unwrap(await supabase.from('game_room_members').select('room_id,character_id,membership_status').eq('user_id', userId).eq('membership_status', 'joined')) || [];
}

/** Room (id, title) where the character already plays, ignoring `exceptRoomId`. */
export async function findCharacterRoom(userId, characterId, exceptRoomId = null) {
  const joined = (await fetchMyRoomMemberships(userId)).find((row) => String(row.character_id) === String(characterId) && String(row.room_id) !== String(exceptRoomId));
  if (!joined) return null;
  const [room] = unwrap(await supabase.from('game_rooms').select('id,title').eq('id', joined.room_id)) || [];
  return room || { id: joined.room_id, title: 'un altro dungeon' };
}

/**
 * A character can stay in one dungeon at a time and a room is played with the character chosen when joining.
 * Returns null when the character may enter, otherwise a short reason.
 */
export async function checkCharacterCanEnter({ userId, characterId, roomId, isMaster = false }) {
  if (isMaster) return null;
  const memberships = await fetchMyRoomMemberships(userId);
  const mine = memberships.find((row) => String(row.room_id) === String(roomId));
  if (mine?.character_id && String(mine.character_id) !== String(characterId)) return { reason: 'other-character', characterId: mine.character_id };
  const busy = await findCharacterRoom(userId, characterId, roomId);
  return busy ? { reason: 'busy', title: busy.title } : null;
}
