import { getState, setActiveDungeon } from '../../../../core/state/state.js';
import { setStageView } from '../../../../core/shell/stage.controller.js';
import { openConfirmModal } from '../../../../shared/ui/components.js';

let releaseRoom = null;
let renderedRoomId = null;

const getStage = () => document.querySelector('[data-dungeon-stage]');

function resetStage() {
  releaseRoom?.();
  releaseRoom = null;
  renderedRoomId = null;
  getStage()?.replaceChildren();
}

export function leaveDungeon() {
  resetStage();
  setActiveDungeon(null);
  setStageView('sheet');
}

async function renderStage(roomId) {
  const stage = getStage();
  if (!stage) return;
  resetStage();
  const host = document.createElement('div');
  host.className = 'app-dungeon__host';
  stage.append(host);
  const { renderGameRooms } = await import('../../../gameRooms/index.js');
  renderedRoomId = String(roomId);
  releaseRoom = await renderGameRooms(host, {
    roomId,
    onLobbyLoaded: (room) => setActiveDungeon({ id: room.id, title: room.title }),
    onExit: leaveDungeon
  });
}

export async function enterDungeon(room) {
  const current = getState().activeDungeon;
  if (current && String(current.id) !== String(room.id)) {
    const confirmed = await openConfirmModal({
      title: 'Cambiare dungeon?',
      message: `Stai già nel dungeon “${current.title || 'attivo'}”. Un personaggio può stare in un solo dungeon alla volta: vuoi passare a “${room.title || 'quello selezionato'}”?`,
      confirmLabel: 'Cambia dungeon'
    });
    if (!confirmed) return false;
  }
  setActiveDungeon({ id: room.id, title: room.title || current?.title || '' });
  await renderStage(room.id);
  if (!getState().activeDungeon) return false;
  setStageView('dungeon');
  return true;
}

export async function showDungeonView() {
  const active = getState().activeDungeon;
  if (!active) return;
  if (renderedRoomId !== String(active.id)) await renderStage(active.id);
  if (getState().activeDungeon) setStageView('dungeon');
}

export function showSheetView() {
  setStageView('sheet');
}
