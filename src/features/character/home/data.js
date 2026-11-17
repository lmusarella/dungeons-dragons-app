import { updateCharacter } from '../characterApi.js';
import { getState, setState } from '../../../app/state.js';
import { cacheSnapshot } from '../../../lib/offline/cache.js';
import { createToast } from '../../../ui/components.js';

export async function saveCharacterData(character, data, message, onRender) {
  if (!character) return null;
  const payload = {
    name: character.name,
    system: character.system ?? null,
    data
  };
  let updated;
  try {
    updated = await updateCharacter(character.id, payload);
  } catch (error) {
    console.error('Aggiornamento personaggio non riuscito', error);
    createToast('Errore aggiornamento personaggio', 'error');
    return null;
  }

  const nextCharacters = getState().characters.map((char) => (char.id === updated.id ? updated : char));
  setState({ characters: nextCharacters });
  try {
    await cacheSnapshot({ characters: nextCharacters });
  } catch (error) {
    console.warn('Salvataggio locale del personaggio non riuscito', error);
  }
  if (message) createToast(message);
  if (onRender) {
    try {
      await onRender();
    } catch (error) {
      console.error('Aggiornamento schermata dopo il salvataggio non riuscito', error);
      createToast('Dati salvati. Aggiornamento della schermata non riuscito.', 'warning');
    }
  }
  return updated;
}
