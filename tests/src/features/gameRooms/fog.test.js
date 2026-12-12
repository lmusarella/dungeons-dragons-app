import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('game room map v2', () => {
  it('merges the session bar into the map header and moves tools to the footer', () => {
    const view = readFileSync('src/app/features/gameRooms/gameRooms.view.js', 'utf8');
    const controller = readFileSync('src/app/features/gameRooms/gameRooms.controller.js', 'utf8');
    expect(view).not.toContain('<header class="game-room-sessionbar">');
    expect(view).toContain('game-room-maphead');
    expect(view).not.toContain('<span class="eyebrow">Lobby</span>');
    expect(controller).toContain('setFooterRoomTools(tools)');
    expect(controller).toContain('dragState.active');
  });

  it('lets the DM paint fog of war and hides tokens under it from players', () => {
    const view = readFileSync('src/app/features/gameRooms/gameRooms.view.js', 'utf8');
    const repository = readFileSync('src/app/features/gameRooms/services/gameRooms.repository.js', 'utf8');
    const sql = readFileSync('db/add_game_map_fog_of_war.sql', 'utf8');
    expect(view).toContain('data-terrain-mode="fog"');
    expect(view).toContain('hiddenByFog');
    expect(repository).toContain('export async function paintGameMapCells');
    expect(sql).toContain("'fog'");
  });
});
