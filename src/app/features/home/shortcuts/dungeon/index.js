import { getState } from '../../../../core/state/state.js';
import { showShortcutLoader } from '../shared/shortcutUi.js';

export const dungeonShortcut = {
  key: 'dungeon', icon: '⌖', title: 'Cerca Dungeon', hint: 'Stanze di gioco disponibili'
};

export function mountDungeonShortcut(addPanel) {
  const host = document.createElement('section');
  host.className = 'sheet-dungeon-host';
  host.dataset.shortcutKind = 'dungeon';
  const shortcut = addPanel(host, dungeonShortcut.icon, dungeonShortcut.title, dungeonShortcut.hint, dungeonShortcut.key, { characterScoped: false });
  const dialog = host.closest('dialog');
  dialog.classList.add('sheet-detail--workspace', 'sheet-detail--dungeon');
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'cb__primary ui-button dungeon-enter-action';
  enter.textContent = 'Entra nel dungeon selezionato';
  enter.disabled = true;
  dialog.querySelector(':scope > .sheet-view-footer')?.append(enter);
  let selectedRoom = null;
  let loadSequence = 0;

  const enterRoom = async (room) => {
    enter.disabled = true;
    try {
      const { enterDungeon } = await import('./dungeonStage.controller.js');
      if (await enterDungeon(room)) dialog.close();
    } finally {
      enter.disabled = !selectedRoom;
    }
  };
  enter.addEventListener('click', () => { if (selectedRoom) void enterRoom(selectedRoom); });

  dialog.loadShortcut = async () => {
    const sequence = ++loadSequence;
    selectedRoom = null;
    enter.disabled = true;
    host.replaceChildren();
    const hideLoader = showShortcutLoader(host, 'Caricamento stanze di gioco');
    try {
      const { renderGameRooms } = await import('../../../gameRooms/index.js');
      if (sequence !== loadSequence) return;
      await renderGameRooms(host, {
        activeRoomId: getState().activeDungeon?.id,
        onSelectionChange: (room) => { selectedRoom = room; enter.disabled = !room; },
        onEnterRoom: enterRoom
      });
    } catch (error) {
      console.error('Errore caricamento stanze di gioco', error);
      host.textContent = 'Impossibile caricare le stanze di gioco. Chiudi e riapri per riprovare.';
    } finally {
      hideLoader();
    }
  };
  shortcut.addEventListener('click', dialog.loadShortcut);
}
