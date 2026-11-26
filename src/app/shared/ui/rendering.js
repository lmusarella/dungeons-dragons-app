export function renderInto(container, template) {
  if (!container) return null;
  container.innerHTML = String(template ?? '');
  return container;
}

export function delegate(root, eventName, selector, handler, options = {}) {
  if (!root) return () => {};
  const listener = (event) => {
    const target = event.target?.closest?.(selector);
    if (!target || !root.contains(target)) return;
    return handler(event, target);
  };
  root.addEventListener(eventName, listener, options);
  return () => root.removeEventListener(eventName, listener, options);
}

export function createViewBindings(root) {
  const controller = new AbortController();
  return {
    signal: controller.signal,
    delegate: (eventName, selector, handler, options = {}) => delegate(root, eventName, selector, handler, {
      ...options,
      signal: controller.signal
    }),
    destroy: () => controller.abort()
  };
}
