import { getState, setActiveDungeon, subscribe } from '../../../../core/state/state.js';
import { setStageView } from '../../../../core/shell/stage.controller.js';
import { setFooterLoading } from '../../../../core/shell/footer.controller.js';
import { createToast, openConfirmModal } from '../../../../shared/ui/components.js';
import { checkCharacterCanEnter } from '../../../gameRooms/services/gameRooms.repository.js';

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
  const { activeDungeon: current, activeCharacterId, characters, user } = getState();
  const problem = await checkCharacterCanEnter({ userId: user.id, characterId: activeCharacterId, roomId: room.id, isMaster: room.isMaster }).catch(() => null);
  if (problem) {
    const otherName = characters.find((character) => String(character.id) === String(problem.characterId))?.name || 'un altro personaggio';
    createToast(problem.reason === 'busy'
      ? `Questo personaggio è già nel dungeon «${problem.title}»: può stare in un solo dungeon alla volta.`
      : `In questa stanza partecipi con ${otherName}: selezionalo come personaggio attivo per entrare.`, 'error');
    return false;
  }
  if (current && String(current.id) !== String(room.id)) {
    const confirmed = await openConfirmModal({
      title: 'Cambiare dungeon?',
      message: `Stai già nel dungeon “${current.title || 'attivo'}”. Un personaggio può stare in un solo dungeon alla volta: vuoi passare a “${room.title || 'quello selezionato'}”?`,
      confirmLabel: 'Cambia dungeon'
    });
    if (!confirmed) return false;
  }
  setActiveDungeon({ id: room.id, title: room.title || current?.title || '' });
  setFooterLoading(true);
  try {
    await renderStage(room.id);
    if (!getState().activeDungeon) return false;
    setStageView('dungeon');
    return true;
  } finally {
    setFooterLoading(false);
  }
}

export async function showDungeonView() {
  const active = getState().activeDungeon;
  if (!active) return;
  const needsRender = renderedRoomId !== String(active.id);
  if (needsRender) setFooterLoading(true);
  try {
    if (needsRender) await renderStage(active.id);
    if (getState().activeDungeon) setStageView('dungeon');
  } finally {
    if (needsRender) setFooterLoading(false);
  }
}

export function showSheetView() {
  setStageView('sheet');
}

// A different active character means a different dungeon: drop the pane rendered for the previous one.
subscribe((state) => {
  if (renderedRoomId && String(state.activeDungeon?.id || '') !== renderedRoomId) resetStage();
});
