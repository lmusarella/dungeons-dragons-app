import { buildLoginView } from './login.view.js';
import { supabase } from '../../core/database/supabase.js';
import { ensureProfile } from '../../core/session/session.js';
import { setState } from '../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../shared/ui/components.js';

export function renderLogin(container) {
  const baseUrl = import.meta.env.BASE_URL;

  container.innerHTML = buildLoginView(baseUrl);

  const form = container.querySelector('[data-login-form]');
  const signupInput = form.querySelector('input[name="signup"]');
  const submitButton = form.querySelector('[data-login-submit]');
  const syncSubmitLabel = () => {
    if (!submitButton || !signupInput) return;
    submitButton.textContent = signupInput.checked ? 'Registrati' : 'Accedi';
  };
  signupInput?.addEventListener('change', syncSubmitLabel);
  syncSubmitLabel();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = String(formData.get('email'));
    const password = String(formData.get('password'));
    const signup = formData.get('signup') === 'on';
    const usePageLoader = !signup;

    const showDuplicateAccountToast = () => {
      createToast('Esiste già un account con questa email. Prova ad accedere.', 'error');
    };
    const showConfirmEmailToast = () => {
      createToast("Registrazione completata. Conferma l'email prima di procedere con il login.", 'success');
    };

    if (usePageLoader) setGlobalLoading(true, { page: true });
    if (submitButton) submitButton.disabled = true;
    try {
      const response = signup
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (response.error) throw response.error;

      if (signup) {
        const identities = response.data.user?.identities;
        if (Array.isArray(identities) && identities.length === 0) {
          showDuplicateAccountToast();
          return;
        }
        showConfirmEmailToast();
        form.reset();
        syncSubmitLabel();
        return;
      }

      const user = response.data.user;
      if (user) {
        setState({ user });
        await ensureProfile(user);
        window.location.hash = '#/characters';
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    } catch (error) {
      const message = String(error?.message || '');
      if (signup && /already\s+(registered|exists|in use)|user\s+already/i.test(message)) {
        showDuplicateAccountToast();
        return;
      }
      createToast(error.message ?? 'Errore login', 'error');
    } finally {
      if (submitButton) submitButton.disabled = false;
      if (usePageLoader) setGlobalLoading(false, { page: true });
    }
  });
}
