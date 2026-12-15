export const FORCE_REFRESH_SESSION_KEY = 'dnd.forceRefreshPending';

export function isForceRefreshPending() {
  try {
    return window.sessionStorage.getItem(FORCE_REFRESH_SESSION_KEY) === '1';
  } catch (error) {
    return false;
  }
}

export function markForceRefreshPending() {
  try {
    window.sessionStorage.setItem(FORCE_REFRESH_SESSION_KEY, '1');
  } catch (error) {
    // The full-screen loader still works for the current document when storage
    // is unavailable; only its hand-off across reload is skipped.
  }
}

export function clearForceRefreshPending() {
  try {
    window.sessionStorage.removeItem(FORCE_REFRESH_SESSION_KEY);
  } catch (error) {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}
