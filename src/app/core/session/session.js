import { supabase } from '../database/supabase.js';
import { clearStoredActiveCharacterIds, getState, getStoredActiveCharacterId, getStoredActiveDungeon, resetSessionState, setState } from '../state/state.js';

function restoreSessionUser(user) {
  const { activeCharacterId, activeDungeon } = getState();
  setState({
    user,
    activeCharacterId: activeCharacterId ?? getStoredActiveCharacterId(user?.id),
    activeDungeon: activeDungeon ?? getStoredActiveDungeon(user?.id)
  });
}

export async function initSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) restoreSessionUser(data.session.user);
  else setState({ user: null });
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      restoreSessionUser(session.user);
    } else {
      resetSessionState();
    }
  });
}

export async function ensureProfile(user) {
  if (!user) return;
  const { error } = await supabase.from('profiles').upsert({
    id: user.id,
    display_name: user.user_metadata?.display_name ?? ''
  });
  if (error) throw error;
}

export async function signOut() {
  const userId = getState().user?.id;
  try {
    await supabase.auth.signOut();
  } finally {
    clearStoredActiveCharacterIds(userId);
    resetSessionState();
  }
}
