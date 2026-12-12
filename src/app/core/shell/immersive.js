// On touch tablets the first tap switches the page to full screen, which hides the system navigation bar.
export function initImmersiveMode() {
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  const installed = window.matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (!touch || installed || !document.documentElement.requestFullscreen) return;
  const enter = () => {
    document.removeEventListener('pointerup', enter, true);
    if (document.fullscreenElement) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  };
  document.addEventListener('pointerup', enter, true);
}
