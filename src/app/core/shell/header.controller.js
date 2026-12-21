import { getState } from '../state/state.js';
import { HEADER_MENU_ENTRIES } from './header.constants.js';
import { buildAppMenuView, renderAvatar } from './header.view.js';
import { syncNotificationCenter } from '../notifications/notifications.controller.js';

export function updateHeaderInfo() {
  const headerMeta = document.querySelector('[data-header-meta]');
  const menuButton = document.querySelector('.header-action-wrap [data-logout]');
  if (!headerMeta) return;
  const { user, characters, activeCharacterId, activeDungeon } = getState();
  const activeCharacter = characters.find(character => character.id === activeCharacterId);
  const userName = user?.user_metadata?.display_name || user?.email || 'Utente';
  const userRow = headerMeta.querySelector('[data-user-row]');
  const characterRow = headerMeta.querySelector('[data-character-row]');
  if (userRow) userRow.hidden = !user;
  if (characterRow) characterRow.hidden = !activeCharacter;
  const userNameElement = headerMeta.querySelector('[data-user-name]');
  const characterNameElement = headerMeta.querySelector('[data-character-name]');
  const dungeonRow = headerMeta.querySelector('[data-dungeon-row]');
  const compendiumRow = headerMeta.querySelector('[data-compendium-row]');
  if (compendiumRow) compendiumRow.hidden = !user || !activeCharacter;
  const journalRow = headerMeta.querySelector('[data-journal-row]');
  if (journalRow) journalRow.hidden = !user || !activeCharacter;
  if (dungeonRow) {
    dungeonRow.hidden = !user || !activeCharacterId;
    if (activeDungeon) {
      delete dungeonRow.dataset.openShortcut;
      dungeonRow.dataset.dungeonView = 'show';
    } else {
      delete dungeonRow.dataset.dungeonView;
      dungeonRow.dataset.openShortcut = 'Cerca Dungeon';
    }
  }
  const dungeonName = headerMeta.querySelector('[data-dungeon-name]');
  if (dungeonName) dungeonName.textContent = activeDungeon ? (activeDungeon.title || 'Dungeon attivo') : 'Cerca dungeon';
  if (userNameElement) userNameElement.textContent = user ? userName : '';
  if (characterNameElement) characterNameElement.textContent = activeCharacter?.name ?? '';
  renderAvatar(headerMeta.querySelector('[data-user-avatar]'), userName, user?.user_metadata?.avatar_url);
  renderAvatar(headerMeta.querySelector('[data-character-avatar]'), activeCharacter?.name, activeCharacter?.data?.avatar_url);
  headerMeta.hidden = !user || !activeCharacter;
  if (menuButton) menuButton.hidden = !user;
  void syncNotificationCenter();
}

export function buildAppMenu() {
  const { user, characters, activeCharacterId } = getState();
  const activeCharacter = characters.find(character => character.id === activeCharacterId);
  return buildAppMenuView({
    currentRoute: window.location.hash.replace('#/', '') || 'home',
    entries: HEADER_MENU_ENTRIES,
    userName: user?.user_metadata?.display_name || user?.email || 'Utente',
    characterName: activeCharacter?.name || '',
    avatarUrl: user?.user_metadata?.avatar_url
  });
}
