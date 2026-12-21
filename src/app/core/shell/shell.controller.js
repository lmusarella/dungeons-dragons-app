import { navigate } from '../router/router.js';
import { setStageView } from './stage.controller.js';
import { closeDrawer, openConfirmModal, openDrawer, setGlobalLoading } from '../../shared/ui/components.js';
import { getState } from '../state/state.js';
import { buildAppMenu } from './header.controller.js';
import { buildAppShell } from './shell.view.js';
import { markForceRefreshPending } from './forceRefresh.js';
import { openNotificationsShortcut } from '../notifications/notifications.controller.js';

const afterNextPaint = () => new Promise((resolve) => {
  window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
});

export function renderLayout(container) {
  container.innerHTML = buildAppShell(import.meta.env.BASE_URL);
  container.querySelectorAll('[data-drawer-close]').forEach(button => button.addEventListener('click', closeDrawer));
  const menuButton = container.querySelector('[data-menu-button]');
  const refreshButton = container.querySelector('[data-force-app-refresh]');
  container.querySelector('[data-notifications-button]')?.addEventListener('click', () => { void openNotificationsShortcut(); });
  refreshButton?.addEventListener('click', async () => {
    refreshButton.disabled = true;
    refreshButton.setAttribute('aria-busy', 'true');
    markForceRefreshPending();
    document.documentElement.classList.add('app-is-force-refreshing');
    setGlobalLoading(true, { page: true });
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        // Reloading still resets the document even if the browser refuses the
        // explicit fullscreen exit during its viewport transition.
      }
    }
    await afterNextPaint();
    window.location.reload();
  });
  menuButton?.addEventListener('click', () => {
    openDrawer(buildAppMenu());
    menuButton.setAttribute('aria-expanded', 'true');
  });
  container.querySelector('[data-character-row]')?.addEventListener('click', async (event) => {
    event.preventDefault();
    const shell = container.querySelector('.app-shell');
    if (shell?.dataset.route === 'characters') return;
    if (shell?.dataset.view && shell.dataset.view !== 'sheet') {
      setStageView('sheet');
      return;
    }
    const confirmed = await openConfirmModal({
      title: 'Cambiare personaggio?',
      message: 'Vuoi cambiare il personaggio attivo? Verrai portato alla selezione dei personaggi.',
      confirmLabel: 'Sì, cambia'
    });
    if (confirmed) navigate('characters');
  });
  container.addEventListener('click', event => {
    if (!event.target.closest('[data-drawer-close]')) return;
    closeDrawer();
    menuButton?.setAttribute('aria-expanded', 'false');
  });
}

export function updateOfflineBanner() {
  const banner = document.querySelector('[data-offline-banner]');
  if (!banner) return;
  const route = window.location.hash.replace('#/', '') || 'home';
  banner.hidden = route === 'login' || !getState().offline;
}
