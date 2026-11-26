import { closeDrawer, openDrawer } from '../../shared/ui/components.js';
import { getState } from '../state/state.js';
import { buildAppMenu } from './header.controller.js';
import { buildAppShell } from './shell.view.js';

export function renderLayout(container) {
  container.innerHTML = buildAppShell(import.meta.env.BASE_URL);
  container.querySelectorAll('[data-drawer-close]').forEach(button => button.addEventListener('click', closeDrawer));
  const menuButton = container.querySelector('[data-menu-button]');
  menuButton?.addEventListener('click', () => {
    openDrawer(buildAppMenu());
    menuButton.setAttribute('aria-expanded', 'true');
  });
  container.addEventListener('click', event => {
    if (!event.target.closest('[data-drawer-close]')) return;
    closeDrawer();
    menuButton?.setAttribute('aria-expanded', 'false');
  });
}

export function updateActiveTab(route) {
  document.querySelectorAll('[data-bottom-nav] a').forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#/${route}`);
  });
}

export function updateOfflineBanner() {
  const banner = document.querySelector('[data-offline-banner]');
  if (!banner) return;
  const route = window.location.hash.replace('#/', '') || 'home';
  banner.hidden = route === 'login' || !getState().offline;
}
