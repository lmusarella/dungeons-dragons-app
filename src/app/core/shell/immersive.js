// Optional immersive mode (Fullscreen API). Off by default; the choice is remembered and, being a browser rule,
// it can only be resumed after a user gesture. Unsupported browsers simply never show the toggle.
const STORAGE_KEY = 'dnd.immersive';
const root = () => document.documentElement;

export const isImmersiveSupported = () => Boolean(root().requestFullscreen) && document.fullscreenEnabled !== false;
export const isImmersive = () => Boolean(document.fullscreenElement);
const alreadyInstalledFullscreen = () => Boolean(window.matchMedia?.('(display-mode: fullscreen)').matches);

function syncToggles() {
  const visible = isImmersiveSupported() && !alreadyInstalledFullscreen();
  document.querySelectorAll('[data-immersive-toggle]').forEach((button) => {
    button.hidden = !visible;
    button.setAttribute('aria-pressed', String(isImmersive()));
    button.title = isImmersive() ? 'Esci dalla modalità immersiva' : 'Modalità immersiva';
  });
}

export async function setImmersive(enabled) {
  if (!isImmersiveSupported()) return false;
  try {
    if (enabled && !isImmersive()) await root().requestFullscreen({ navigationUI: 'hide' });
    if (!enabled && isImmersive()) await document.exitFullscreen();
    return true;
  } catch (error) {
    return false;
  }
}

export function initImmersiveMode() {
  const remember = (value) => { try { localStorage.setItem(STORAGE_KEY, value ? '1' : '0'); } catch (error) { /* storage unavailable */ } };
  document.addEventListener('fullscreenchange', () => { remember(isImmersive()); syncToggles(); });
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-immersive-toggle]')) void setImmersive(!isImmersive());
  });
  let preferred = false;
  try { preferred = localStorage.getItem(STORAGE_KEY) === '1'; } catch (error) { preferred = false; }
  if (preferred && isImmersiveSupported()) {
    const resume = () => { document.removeEventListener('pointerup', resume, true); void setImmersive(true); };
    document.addEventListener('pointerup', resume, true);
  }
  syncToggles();
}
