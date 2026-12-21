import './styles/index.css';
import { renderLayout, updateOfflineBanner } from './app/core/shell/shell.controller.js';
import { updateHeaderInfo } from './app/core/shell/header.controller.js';
import { updateFooter } from './app/core/shell/footer.controller.js';
import { initRouter, registerRoute } from './app/core/router/router.js';
import { renderRoute } from './app/core/shell/navigation/routeRenderer.js';
import { initSession, ensureProfile, signOut } from './app/core/session/session.js';
import { getState, setState, subscribe } from './app/core/state/state.js';
import { registerSW } from 'virtual:pwa-register';
import { initImmersiveMode } from './app/core/shell/immersive.js';
import { openConfirmModal } from './app/shared/ui/components.js';
import { clearForceRefreshPending, isForceRefreshPending } from './app/core/shell/forceRefresh.js';
import { bootCatalogEngine } from './app/core/catalogCache/catalogBootEngine.js';

const forceRefreshPending = isForceRefreshPending();
if (forceRefreshPending) document.documentElement.classList.add('app-is-force-refreshing');

let forceRefreshFallback = null;
const completeForceRefresh = () => {
  document.documentElement.classList.remove('app-is-force-refreshing');
  clearForceRefreshPending();
  if (forceRefreshFallback) window.clearTimeout(forceRefreshFallback);
  forceRefreshFallback = null;
};

if (forceRefreshPending) {
  window.addEventListener('app:route-ready', completeForceRefresh, { once: true });
  // Never leave the application inaccessible if startup fails before a route
  // can commit. Normal successful boot removes the curtain much sooner.
  forceRefreshFallback = window.setTimeout(completeForceRefresh, 30000);
}

const app = document.querySelector('#app');
renderLayout(app);
initImmersiveMode();

const ensureFabHandlers = async () => {
  const { bindGlobalFabHandlers } = await import('./app/features/home/home.controller.js');
  bindGlobalFabHandlers();
};


document.addEventListener('pointerdown', (event) => {
  const target = event.target.closest('button, .menu-item');
  if (!target) return;
  target.classList.remove('is-pressed');
  // force reflow to restart animation on repeated clicks
  void target.offsetWidth;
  target.classList.add('is-pressed');
  window.setTimeout(() => target.classList.remove('is-pressed'), 220);
});

document.addEventListener('click', async (event) => {
  const target = event.target.closest('[data-logout]');
  if (target) {
    event.preventDefault();
    const confirmed = await openConfirmModal({ title: 'Sei sicuro di voler uscire dall’applicazione?', message: '', confirmLabel: 'Esci', cancelLabel: 'Resta', cardClass: 'modal-card--logout' });
    if (!confirmed) return;
    try {
      await signOut();
    } finally {
      window.location.hash = '#/login';
    }
  }
});

registerRoute('login', async (container) => {
  const { renderLogin } = await import('./app/features/auth/index.js');
  await renderLogin(container);
});
registerRoute('home', async (container) => {
  const { renderHome } = await import('./app/features/home/index.js');
  await renderHome(container);
});
registerRoute('characters', async (container) => {
  const { renderCharacterSelect } = await import('./app/features/characterSelection/index.js');
  await renderCharacterSelect(container);
});
registerRoute('library', async (container) => {
  const { renderLibrary } = await import('./app/features/library/index.js');
  await renderLibrary(container);
});
registerRoute('dnd-catalog', async (container) => {
  const { renderDndCatalog } = await import('./app/features/dndCatalog/index.js');
  await renderDndCatalog(container);
});
registerRoute('character-builder', async (container) => {
  const { renderCharacterBuilder } = await import('./app/features/characterBuilder/index.js');
  await renderCharacterBuilder(container);
});
registerRoute('item-aliases', async (container) => {
  const { renderItemAliases } = await import('./app/features/itemAliases/index.js');
  await renderItemAliases(container);
});
registerRoute('spell-aliases', async (container) => {
  const { renderSpellAliases } = await import('./app/features/spellReferences/index.js');
  await renderSpellAliases(container);
});
registerRoute('ui-kit', async (container) => {
  const { renderUiKit } = await import('./app/features/uiKit/index.js');
  await renderUiKit(container);
});

subscribe(() => {
  updateOfflineBanner();
  updateHeaderInfo();
  updateFooter();
});

window.addEventListener('online', () => setState({ offline: false }));
window.addEventListener('offline', () => setState({ offline: true }));
setState({ offline: !navigator.onLine });

const bootstrapApp = async () => {
  await ensureFabHandlers();
  await initSession();
  const { user } = getState();
  if (user) {
    await ensureProfile(user);
    await bootCatalogEngine();
  }
  updateHeaderInfo();
  updateFooter();
  initRouter(renderRoute);

  const warmup = () => {
    import('./app/shared/dice-roller/overlay/dice.js')
      .then(({ warmupDiceEffectAudio }) => warmupDiceEffectAudio())
      .catch(() => { });
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(warmup, { timeout: 2000 });
  } else {
    window.setTimeout(warmup, 600);
  }
};

const hadServiceWorkerController = Boolean(navigator.serviceWorker?.controller);
let updateServiceWorker = null;
if (hadServiceWorkerController) {
  let reloadingForServiceWorkerUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForServiceWorkerUpdate) return;
    reloadingForServiceWorkerUpdate = true;
    window.location.reload();
  });
}
updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateServiceWorker?.(true);
  },
  onRegisterError(error) {
    console.error('Registrazione aggiornamenti app non riuscita', error);
  }
});

bootstrapApp();
