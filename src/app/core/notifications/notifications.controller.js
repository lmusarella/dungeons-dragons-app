import { supabase } from '../database/supabase.js';
import { getState } from '../state/state.js';
import { openFormModal } from '../../shared/ui/components.js';
import { escapeHtml } from '../../shared/utils/html.js';
import '../../../styles/core/notifications.css';

let activeRoomId = null;
let realtimeChannel = null;

const roomIdFromState = () => getState().activeDungeon?.id || null;
const readStorageKey = (userId, roomId) => `dnd:notifications-read:${userId}:${roomId}`;

function renderBadge(count = 0) {
  const badge = document.querySelector('[data-notifications-count]');
  if (!badge) return;
  const normalized = Math.max(0, Number(count) || 0);
  badge.textContent = normalized > 99 ? '99+' : String(normalized);
  badge.hidden = normalized === 0;
}

async function fetchNotifications(roomId, limit = 40) {
  if (!roomId) return [];
  const result = await supabase
    .from('game_room_events')
    .select('id,room_id,map_id,event_type,summary,payload,created_at')
    .eq('room_id', roomId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (result.error) {
    if (['42P01', 'PGRST205'].includes(result.error.code)) return [];
    throw result.error;
  }
  return result.data || [];
}

function subscribe(roomId) {
  if (realtimeChannel) void supabase.removeChannel(realtimeChannel);
  realtimeChannel = null;
  if (!roomId) return;
  realtimeChannel = supabase
    .channel(`notification-center:${roomId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_room_events', filter: `room_id=eq.${roomId}` }, () => { void syncNotificationCenter({ refreshOnly: true }); })
    .subscribe();
}

export async function syncNotificationCenter({ refreshOnly = false } = {}) {
  const { user } = getState();
  const button = document.querySelector('[data-notifications-button]');
  if (button) button.hidden = !user;
  const roomId = roomIdFromState();
  if (roomId !== activeRoomId) {
    activeRoomId = roomId;
    subscribe(roomId);
  }
  if (!user || !roomId) {
    renderBadge(0);
    return;
  }
  try {
    const entries = await fetchNotifications(roomId);
    const lastRead = localStorage.getItem(readStorageKey(user.id, roomId)) || '';
    renderBadge(entries.filter((entry) => !lastRead || String(entry.created_at) > lastRead).length);
  } catch (error) {
    if (!refreshOnly) console.warn('Notifiche non disponibili', error);
  }
}

export async function openNotificationsShortcut() {
  const { user, activeDungeon } = getState();
  const roomId = roomIdFromState();
  let entries = [];
  try { entries = await fetchNotifications(roomId); }
  catch (error) { console.warn('Notifiche non disponibili', error); }
  if (user && roomId) localStorage.setItem(readStorageKey(user.id, roomId), new Date().toISOString());
  renderBadge(0);
  const icons = { dice_roll: '⚄', token_move: '➜', chat: '✦', system: '•' };
  const content = `<section class="notification-shortcut"><header><span>Centro notifiche</span><strong>${escapeHtml(activeDungeon?.title || 'Applicazione')}</strong></header><div class="notification-shortcut__list">${entries.length ? entries.map((entry) => {
    const actor = entry.payload?.actor_name || entry.payload?.actorName || '';
    const date = entry.created_at ? new Date(entry.created_at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    return `<article><i aria-hidden="true">${icons[entry.event_type] || '•'}</i><div>${actor ? `<small>${escapeHtml(actor)}</small>` : ''}<p>${escapeHtml(entry.summary || '')}</p></div><time>${escapeHtml(date)}</time></article>`;
  }).join('') : '<div class="notification-shortcut__empty"><span aria-hidden="true">♢</span><strong>Nessuna notifica</strong><p>Le attività della stanza compariranno qui.</p></div>'}</div></section>`;
  await openFormModal({
    title: 'Notifiche',
    content,
    submitLabel: 'Tutto letto',
    cancelLabel: 'Chiudi',
    showCloseButton: true,
    cardClass: ['modal-card--shortcut-size', 'modal-card--notifications']
  });
}
