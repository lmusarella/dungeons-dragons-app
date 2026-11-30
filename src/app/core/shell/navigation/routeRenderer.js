import { DEV_PUBLIC_ROUTES, SHELL_HIDDEN_ROUTES } from './constants.js';
import { getState } from '../../state/state.js';
import { normalizeTextFields, setGlobalLoading } from '../../../shared/ui/components.js';
import { updateActiveTab } from '../shell.controller.js';


let navigationSequence = 0;

function setShellVisibility(route, shouldHide) {
  const hideHeader = route === 'login';
  const { offline } = getState();
  const bottomNav = document.querySelector('[data-bottom-nav]');
  const appHeader = document.querySelector('[data-app-header]');
  const offlineBanner = document.querySelector('[data-offline-banner]');
  if (bottomNav) bottomNav.hidden = shouldHide;
  if (appHeader) appHeader.hidden = hideHeader;
  if (offlineBanner) offlineBanner.hidden = hideHeader || !offline;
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
  const outlet = document.querySelector('[data-route-outlet]');
  if (!outlet) return;
  const { user } = getState();
  const hideShell = SHELL_HIDDEN_ROUTES.has(route);

  setGlobalLoading(true);
  try {
    const isDevPublicRoute = import.meta.env.DEV && DEV_PUBLIC_ROUTES.has(route);
    if (!user && route !== 'login' && !isDevPublicRoute) {
      setShellVisibility(route, true);
      window.location.hash = '#/login';
      return;
    }
    if (user && route === 'login') {
      setShellVisibility(route, false);
      window.location.hash = '#/home';
      return;
    }

    const routeBuffer = outlet.cloneNode(false);
    await view?.(routeBuffer);
    normalizeTextFields(routeBuffer);
    if (navigationId !== navigationSequence) return;
    applyRouteShellState(route);
    updateActiveTab(route);
    setShellVisibility(route, hideShell);
    outlet.replaceWith(routeBuffer);
  } finally {
    if (navigationId === navigationSequence) setGlobalLoading(false);
  }
}
