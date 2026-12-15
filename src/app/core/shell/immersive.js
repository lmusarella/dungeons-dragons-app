// Optional immersive mode (Fullscreen API). It is deliberately opt-in for the
// current session: restoring it on the first pointer event made an ordinary
// refresh look like an automatic fullscreen request on Android tablets.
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
  document.addEventListener('fullscreenchange', syncToggles);
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-immersive-toggle]')) void setImmersive(!isImmersive());
  });
  syncToggles();
}
