import { buildCharacterSelectionView } from './characterSelection.view.js';
import { fetchCharacters } from '../home/services/character.repository.js';
import { navigate } from '../../core/router/router.js';
import { getState, normalizeCharacterId, setActiveCharacter, setState } from '../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../shared/ui/components.js';
import { openCharacterEditor } from '../characterEditor/index.js';

function bindSlider(container, onFocusChange) {
  const track = container.querySelector('[data-slider-track]');
  if (!track) return;
  const slides = [...track.querySelectorAll('[data-character-slide]')];
  const dots = [...container.querySelectorAll('[data-slider-dot]')];
  let focusedIndex = -1;
  let settleTimer = null;

  const setFocused = (index) => {
    focusedIndex = index;
    slides.forEach((slide, position) => {
      slide.classList.toggle('is-focused', position === index);
      slide.setAttribute('aria-selected', String(position === index));
    });
    dots.forEach((dot, position) => dot.classList.toggle('is-focused', position === index));
  };
  const centerOf = (slide) => slide.offsetLeft + slide.offsetWidth / 2;
  const nearestIndex = () => {
    const center = track.scrollLeft + track.clientWidth / 2;
    return slides.reduce((best, slide, position) => (
      Math.abs(centerOf(slide) - center) < Math.abs(centerOf(slides[best]) - center) ? position : best
    ), 0);
  };
  const goTo = (index, behavior = 'smooth') => {
    const slide = slides[Math.max(0, Math.min(slides.length - 1, index))];
    track.scrollTo({ left: centerOf(slide) - track.clientWidth / 2, behavior });
  };
  // The selection button only becomes available once the slider stops on a character.
  const settle = () => {
    const index = nearestIndex();
    setFocused(index);
    onFocusChange(slides[index]);
  };
  track.addEventListener('scroll', () => {
    onFocusChange(null);
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 120);
  }, { passive: true });
  slides.forEach((slide, index) => slide.addEventListener('click', () => goTo(index)));
  dots.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));
  container.querySelector('[data-slider-prev]')?.addEventListener('click', () => goTo(focusedIndex - 1));
  container.querySelector('[data-slider-next]')?.addEventListener('click', () => goTo(focusedIndex + 1));
  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(focusedIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); goTo(focusedIndex + 1); }
    if (event.key === 'Enter' && focusedIndex >= 0) { event.preventDefault(); onFocusChange(slides[focusedIndex], true); }
  });
  const activeIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains('is-active')));
  window.requestAnimationFrame(() => {
    goTo(activeIndex, 'auto');
    window.setTimeout(settle, 80);
  });
}

export async function renderCharacterSelect(container) {
  const state = getState();
  const { user, offline } = state;

  setGlobalLoading(true);
  let characters = state.characters;
  try {
    if (!offline && user) {
      try {
        characters = await fetchCharacters(user.id);
        setState({ characters });
      } catch (error) {
        createToast('Errore caricamento personaggi', 'error');
      }
    }

    const activeId = normalizeCharacterId(state.activeCharacterId);
    const activeCharacter = characters.find((char) => normalizeCharacterId(char.id) === activeId);
    container.innerHTML = buildCharacterSelectionView(characters, activeCharacter);

    let focusedSlide = null;
    const canCreate = Boolean(user) && !offline;
    const footer = Object.fromEntries([...document.querySelectorAll('[data-footer-selection]')].map((button) => [button.dataset.footerSelection, button]));
    const confirmSelection = () => {
      if (!focusedSlide) return;
      setActiveCharacter(focusedSlide.dataset.characterSlide);
      navigate('home');
    };
    footer.custom.disabled = !canCreate;
    footer.custom.onclick = () => openCharacterEditor(user, () => renderCharacterSelect(container));
    footer.guided.disabled = !canCreate;
    footer.guided.onclick = () => navigate('character-builder');
    footer.select.onclick = confirmSelection;

    const status = container.querySelector('[data-slider-status]');
    const onFocusChange = (slide, confirmNow = false) => {
      focusedSlide = slide;
      footer.select.disabled = !slide;
      footer.select.title = slide ? `Seleziona ${slide.dataset.characterName}` : 'Scorri e fermati su un personaggio';
      if (status) status.textContent = slide ? slide.dataset.characterName : '';
      if (slide && confirmNow) confirmSelection();
    };
    onFocusChange(null);
    bindSlider(container, onFocusChange);
  } finally {
    setGlobalLoading(false);
  }
}
