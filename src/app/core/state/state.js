import { ACTIVE_CHARACTER_STORAGE_KEY, ACTIVE_DUNGEON_STORAGE_KEY } from './constants.js';
const listeners = new Set();

const state = {
  user: null,
  profile: null,
  characters: [],
  activeCharacterId: null,
  activeDungeon: null,
  offline: false,
  cache: {
    items: [],
    resources: [],
    journal: [],
    wallet: null,
    tags: []
  }
};

function getStorageKey(userId) {
  return userId ? `${ACTIVE_CHARACTER_STORAGE_KEY}:${userId}` : ACTIVE_CHARACTER_STORAGE_KEY;
}

export function normalizeCharacterId(id) {
  if (id === null || id === undefined || id === '') return null;
  return String(id);
}

export function getStoredActiveCharacterId(userId) {
  if (typeof localStorage === 'undefined') return null;
  return normalizeCharacterId(localStorage.getItem(getStorageKey(userId)));
}

export function setStoredActiveCharacterId(userId, id) {
  if (typeof localStorage === 'undefined') return;
  const key = getStorageKey(userId);
  const normalized = normalizeCharacterId(id);
  if (normalized) {
    localStorage.setItem(key, normalized);
  } else {
    localStorage.removeItem(key);
  }
}

export function clearStoredActiveCharacterIds(userId) {
  if (typeof localStorage === 'undefined') return;
  if (userId) {
    localStorage.removeItem(getStorageKey(userId));
  }

  const prefixedKey = `${ACTIVE_CHARACTER_STORAGE_KEY}:`;
  Object.keys(localStorage)
    .filter((key) => key === ACTIVE_CHARACTER_STORAGE_KEY || key.startsWith(prefixedKey))
    .forEach((key) => localStorage.removeItem(key));
}

const dungeonKey = (userId, characterId) => `${ACTIVE_DUNGEON_STORAGE_KEY}:${userId}:${characterId}`;

export function getStoredActiveDungeon(userId, characterId) {
  if (typeof localStorage === 'undefined' || !userId || !characterId) return null;
  try {
    const stored = JSON.parse(localStorage.getItem(dungeonKey(userId, characterId)) || 'null');
    return stored?.id ? { id: String(stored.id), title: String(stored.title || '') } : null;
  } catch {
    return null;
  }
}

export function setActiveDungeon(dungeon) {
  const next = dungeon?.id && state.activeCharacterId ? { id: String(dungeon.id), title: String(dungeon.title || '') } : null;
  state.activeDungeon = next;
  const userId = state.user?.id;
  if (typeof localStorage !== 'undefined' && userId && state.activeCharacterId) {
    if (next) localStorage.setItem(dungeonKey(userId, state.activeCharacterId), JSON.stringify(next));
    else localStorage.removeItem(dungeonKey(userId, state.activeCharacterId));
  }
  listeners.forEach((cb) => cb(state));
}

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((cb) => cb(state));
}

export function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setActiveCharacter(id) {
  state.activeCharacterId = normalizeCharacterId(id);
  setStoredActiveCharacterId(state.user?.id, state.activeCharacterId);
  state.activeDungeon = getStoredActiveDungeon(state.user?.id, state.activeCharacterId);
  listeners.forEach((cb) => cb(state));
}

export function resetSessionState() {
  state.user = null;
  state.profile = null;
  state.characters = [];
  state.activeCharacterId = null;
  state.activeDungeon = null;
  state.cache = {
    items: [],
    resources: [],
    journal: [],
    wallet: null,
    tags: []
  };
  listeners.forEach((cb) => cb(state));
}

export function updateCache(section, data) {
  setState({
    cache: {
      ...state.cache,
      [section]: data
    }
  });
}

export function setCache(patch) {
  setState({
    cache: {
      ...state.cache,
      ...patch
    }
  });
}
