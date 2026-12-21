import { supabase } from '../../../core/database/supabase.js';

export function subscribeToGameRoom(roomId, handlers = {}, client = supabase) {
  let presencePayload = {
    userId: handlers.userId,
    displayName: handlers.displayName || 'Giocatore',
    selectedTokenId: null
  };
  const channel = client.channel(`game-room:${roomId}`, {
    config: { private: true, presence: { key: handlers.userId } }
  });
  channel
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_room_members', filter: `room_id=eq.${roomId}` }, () => handlers.onPersistentChange?.())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_maps', filter: `room_id=eq.${roomId}` }, () => handlers.onPersistentChange?.())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_map_tokens', filter: `room_id=eq.${roomId}` }, () => handlers.onPersistentChange?.())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_map_cells', filter: `room_id=eq.${roomId}` }, () => handlers.onPersistentChange?.())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_map_lights', filter: `room_id=eq.${roomId}` }, () => handlers.onPersistentChange?.())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_room_events', filter: `room_id=eq.${roomId}` }, (payload) => {
      handlers.onRoomEvent?.(payload.new);
      handlers.onPersistentChange?.();
    })
    .on('presence', { event: 'sync' }, () => handlers.onPresence?.(channel.presenceState()))
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && handlers.userId) await channel.track(presencePayload);
    });

  const fallbackPollMs = Math.max(0, Number(handlers.fallbackPollMs) || 0);
  const fallbackPoll = fallbackPollMs
    ? window.setInterval(() => {
      if (document.visibilityState === 'visible') handlers.onPersistentChange?.();
    }, fallbackPollMs)
    : null;

  const cleanup = () => {
    if (fallbackPoll !== null) window.clearInterval(fallbackPoll);
    void client.removeChannel(channel);
  };
  cleanup.updatePresence = async (patch = {}) => {
    presencePayload = { ...presencePayload, ...patch };
    await channel.track(presencePayload);
  };
  return cleanup;
}
