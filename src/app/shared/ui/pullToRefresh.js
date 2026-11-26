export function bindPullToRefresh(target, { threshold, isAtStart, canStart, onPull, onRefresh }) {
  let startY = null;
  let distance = 0;
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  const reset = () => {
    startY = null;
    distance = 0;
    onPull(0);
  };

  target.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1 || !isAtStart() || !canStart()) {
      reset();
      return;
    }
    startY = event.touches[0].clientY;
  }, options);
  target.addEventListener('touchmove', (event) => {
    if (startY === null || event.touches.length !== 1 || !isAtStart()) return;
    distance = Math.max(0, event.touches[0].clientY - startY);
    onPull(distance);
  }, options);
  target.addEventListener('touchend', () => {
    const shouldRefresh = distance >= threshold && isAtStart();
    reset();
    if (shouldRefresh) onRefresh();
  }, options);
  target.addEventListener('touchcancel', reset, options);

  return () => {
    listeners.abort();
    reset();
  };
}
