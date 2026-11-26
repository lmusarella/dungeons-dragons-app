import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

describe('high risk feature boundaries', () => {
  it('separa motore e asset senza alterare loader e lifecycle stabili del roller', () => {
    const overlay = readFileSync('src/app/shared/dice-roller/overlay/dice.js', 'utf8');
    expect(overlay).toContain("../engine/diceOutcome.js");
    expect(overlay).toContain("../audio/diceAudioAssets.js");
    expect(overlay).toContain("window.addEventListener('diceRoll', onRoll)");
    expect(overlay).toContain("window.removeEventListener('diceRoll', onRoll)");
    expect(readFileSync('src/app/shared/dice-roller/legacyLoader.js', 'utf8')).toContain('ensureLegacyDiceAssets');
  });

  it('separa repository e realtime delle game rooms', () => {
    const facade = readFileSync('src/app/features/gameRooms/gameRoomsApi.js', 'utf8');
    expect(facade).toContain('./services/gameRooms.repository.js');
    expect(facade).toContain('./realtime/gameRoomRealtime.js');
    expect(readFileSync('src/app/features/gameRooms/realtime/gameRoomRealtime.js', 'utf8')).toContain('client.channel');
  });

  it('mantiene i repository home nei services senza facade ridondanti', () => {
    const characters = readFileSync('src/app/features/home/services/character.repository.js', 'utf8');
    const spells = readFileSync('src/app/features/home/services/spellbook.repository.js', 'utf8');
    expect(characters).toContain('supabase');
    expect(spells).toContain('supabase');
    expect(existsSync('src/app/features/home/characterApi.js')).toBe(false);
    expect(existsSync('src/app/features/home/spellbookApi.js')).toBe(false);
  });
});
