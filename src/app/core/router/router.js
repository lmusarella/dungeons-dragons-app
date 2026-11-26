const routes = new Map();

export function registerRoute(path, renderFn) {
  routes.set(path, renderFn);
}

export function navigate(path) {
  window.location.hash = `#/${path}`;
}

export function resolveCurrentRoute() {
  const requestedRoute = window.location.hash.replace('#/', '') || 'home';
  const route = routes.has(requestedRoute) ? requestedRoute : 'home';
  return { route, view: routes.get(route) || routes.get('home') };
}

export function initRouter(onRoute) {
  if (typeof onRoute !== 'function') throw new TypeError('initRouter richiede un route renderer');
  const renderCurrentRoute = () => onRoute(resolveCurrentRoute());
  window.addEventListener('hashchange', renderCurrentRoute);
  void renderCurrentRoute();
  return () => window.removeEventListener('hashchange', renderCurrentRoute);
}
