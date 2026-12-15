import { DEV_PUBLIC_ROUTES, SHELL_HIDDEN_ROUTES } from './constants.js';
import { getState } from '../../state/state.js';
import { normalizeTextFields, setGlobalLoading } from '../../../shared/ui/components.js';
import { setStageView } from '../stage.controller.js';
import { setFooterLoading } from '../footer.controller.js';

let navigationSequence = 0;

function setShellVisibility(route) {
  const hideChrome = SHELL_HIDDEN_ROUTES.has(route);
  const { offline } = getState();
  const appHeader = document.querySelector('[data-app-header]');
  const appFooter = document.querySelector('[data-app-footer]');
  const offlineBanner = document.querySelector('[data-offline-banner]');
  if (appHeader) appHeader.hidden = hideChrome;
  if (appFooter) appFooter.hidden = hideChrome;
  if (offlineBanner) offlineBanner.hidden = hideChrome || !offline;
}

function applyRouteShellState(route) {
  const isAuthRoute = route === 'login' || route === 'characters';
  const appShell = document.querySelector('.app-shell');
  if (appShell) {
    appShell.classList.toggle('app-shell--auth', isAuthRoute);
    appShell.dataset.route = route;
  }
  document.body.classList.toggle('no-route-scroll', isAuthRoute);
}

export async function renderRoute({ route, view }) {
  const navigationId = ++navigationSequence;
  let routeCommitted = false;
  const outlet = document.querySelector('[data-route-outlet]');
  if (!outlet) return;
  const { user } = getState();

  setGlobalLoading(true, { page: true });
  setFooterLoading(true);
  try {
    const isDevPublicRoute = import.meta.env.DEV && DEV_PUBLIC_ROUTES.has(route);
    if (!user && route !== 'login' && !isDevPublicRoute) {
      setShellVisibility('login');
      window.location.hash = '#/login';
      return;
    }
    if (user && route === 'login') {
      setShellVisibility('home');
      window.location.hash = '#/home';
      return;
    }

    const routeBuffer = outlet.cloneNode(false);
    await view?.(routeBuffer);
    normalizeTextFields(routeBuffer);
    if (navigationId !== navigationSequence) return;
    applyRouteShellState(route);
    setShellVisibility(route);
    outlet.replaceWith(routeBuffer);
    setStageView('sheet');
    routeCommitted = true;
  } finally {
    setGlobalLoading(false, { page: true });
    if (navigationId === navigationSequence) {
      setFooterLoading(false);
      if (routeCommitted) window.dispatchEvent(new CustomEvent('app:route-ready', { detail: { route } }));
    }
  }
}
