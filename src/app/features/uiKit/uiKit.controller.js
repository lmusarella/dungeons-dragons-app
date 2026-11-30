import { createToast } from '../../shared/ui/components.js';
import { SECTIONS } from './sections/index.js';
import { mountFeatureStyles, unmountFeatureStyles } from './uiKit.styles.js';
import { clearChoices, getChoices, setChoice, setNote, toggleChoice } from './uiKit.storage.js';
import { groupMode, isGroupDecided, selectedVariantIds } from './uiKit.model.js';
import { buildSectionView, buildSummaryView, buildUiKitShell, summaryEntries, summaryText } from './uiKit.view.js';

const SECTION_KEY = 'dd-ui-kit-section';
const SUMMARY_ID = 'summary';

function renderPreviews(main, section) {
  section.groups.forEach((group) => group.variants.forEach((variant) => {
    const host = main.querySelector(`[data-uikit-group="${group.id}"] [data-uikit-variant="${variant.id}"] [data-uikit-preview]`);
    if (!host) return;
    try {
      const content = variant.render();
      if (typeof content === 'string') host.innerHTML = content;
      else if (content) host.append(content);
    } catch (error) {
      console.error(`Anteprima non riuscita: ${group.id}/${variant.id}`, error);
      const message = document.createElement('p');
      message.className = 'uikit-error';
      message.textContent = `Anteprima non disponibile: ${error?.message || error}`;
      host.append(message);
    }
  }));
}

function updateChrome(root) {
  const choices = getChoices();
  SECTIONS.forEach((section) => {
    const choosable = section.groups.filter((group) => groupMode(group) !== 'reference');
    const decided = choosable.filter((group) => isGroupDecided(group, choices[group.id])).length;
    const badge = root.querySelector(`[data-uikit-badge="${section.id}"]`);
    if (!badge) return;
    badge.textContent = decided ? `${decided}/${choosable.length}` : '';
    badge.hidden = !decided;
  });
  const decidedTotal = SECTIONS.flatMap((section) => section.groups)
    .filter((group) => groupMode(group) !== 'reference' && isGroupDecided(group, choices[group.id])).length;
  const counter = root.querySelector('[data-uikit-summary-count]');
  if (counter) counter.textContent = `${decidedTotal} gruppi decisi`;
}

export async function renderUiKit(container) {
  const onHashChange = () => {
    if (window.location.hash === '#/ui-kit') return;
    window.removeEventListener('hashchange', onHashChange);
    unmountFeatureStyles();
  };
  window.addEventListener('hashchange', onHashChange);

  container.innerHTML = buildUiKitShell(SECTIONS, getChoices());
  const main = container.querySelector('[data-uikit-main]');
  const known = new Set([...SECTIONS.map((section) => section.id), SUMMARY_ID]);
  const stored = window.sessionStorage.getItem(SECTION_KEY);
  const initialId = known.has(stored) ? stored : SECTIONS[0].id;

  const show = async (id) => {
    window.sessionStorage.setItem(SECTION_KEY, id);
    container.querySelectorAll('[data-uikit-section]').forEach((button) => {
      const active = button.dataset.uikitSection === id;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    if (id === SUMMARY_ID) {
      await mountFeatureStyles([]);
      main.innerHTML = buildSummaryView(SECTIONS, getChoices());
    } else {
      const section = SECTIONS.find((entry) => entry.id === id);
      await mountFeatureStyles(section.styles);
      main.innerHTML = buildSectionView(section, getChoices());
      renderPreviews(main, section);
    }
    window.scrollTo({ top: 0 });
    updateChrome(container);
  };

  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-uikit-preview] a[href]')) event.preventDefault();
  }, true);

  container.addEventListener('click', async (event) => {
    const sectionButton = event.target.closest('[data-uikit-section]');
    if (sectionButton) {
      await show(sectionButton.dataset.uikitSection);
      return;
    }
    const jump = event.target.closest('[data-uikit-jump]');
    if (jump) {
      event.preventDefault();
      container.querySelector(`#uikit-group-${jump.dataset.uikitJump}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const choose = event.target.closest('[data-uikit-choose]');
    if (choose) {
      const group = choose.closest('[data-uikit-group]');
      const groupId = group.dataset.uikitGroup;
      const variantId = choose.dataset.uikitChoose;
      const groupDefinition = SECTIONS.flatMap((section) => section.groups).find((entry) => entry.id === groupId);
      const mode = groupMode(groupDefinition);
      if (mode === 'multiple') toggleChoice(groupId, variantId);
      else {
        const alreadyChosen = getChoices()[groupId]?.variant === variantId;
        setChoice(groupId, alreadyChosen ? null : variantId);
      }
      const selected = new Set(selectedVariantIds(groupDefinition, getChoices()[groupId]));
      group.querySelectorAll('[data-uikit-variant]').forEach((card) => {
        const chosen = selected.has(card.dataset.uikitVariant);
        card.classList.toggle('is-chosen', chosen);
        const button = card.querySelector('[data-uikit-choose]');
        button.setAttribute('aria-pressed', String(chosen));
        button.querySelector('[data-uikit-choose-label]').textContent = mode === 'multiple'
          ? chosen ? 'Mantenuta' : 'Mantieni'
          : chosen ? 'Scelta' : 'Scegli';
      });
      updateChrome(container);
      return;
    }
    if (event.target.closest('[data-uikit-copy]')) {
      const text = summaryText(summaryEntries(SECTIONS, getChoices()));
      try {
        await navigator.clipboard.writeText(`Varianti UI scelte da uniformare:\n${text}`);
        createToast('Riepilogo copiato negli appunti', 'success');
      } catch {
        createToast('Copia non riuscita: seleziona il testo manualmente', 'error');
      }
      return;
    }
    if (event.target.closest('[data-uikit-clear]')) {
      clearChoices();
      await show(SUMMARY_ID);
    }
  });

  container.addEventListener('input', (event) => {
    const note = event.target.closest('[data-uikit-note]');
    if (!note) return;
    setNote(note.closest('[data-uikit-group]').dataset.uikitGroup, note.value.trim());
  });

  await show(initialId);
}
