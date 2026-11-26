import { buildCharacterSelectionView } from './characterSelection.view.js';
import { fetchCharacters } from '../home/services/character.repository.js';
import { navigate } from '../../core/router/router.js';
import { getState, normalizeCharacterId, setActiveCharacter, setState } from '../../core/state/state.js';
import { createToast, setGlobalLoading } from '../../shared/ui/components.js';
import { openCharacterEditor } from '../characterEditor/index.js';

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

    const canCreateCharacter = Boolean(user) && !offline;

    container.innerHTML = buildCharacterSelectionView(characters, activeCharacter, canCreateCharacter);

  container.querySelectorAll('[data-character-card]')
    .forEach((card) => {
      card.addEventListener('click', () => {
        setActiveCharacter(card.dataset.characterCard);
        navigate('home');
      });
    });

  container.querySelector('[data-guided-character]')?.addEventListener('click', () => navigate('character-builder'));
  const createButton = container.querySelector('[data-create-character]');
    if (createButton) {
      createButton.addEventListener('click', () => {
        openCharacterEditor(user, () => renderCharacterSelect(container));
      });
    }
  } finally {
    setGlobalLoading(false);
  }
}
