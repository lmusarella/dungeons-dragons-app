import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('high risk feature boundaries', () => {
  it('separa motore e asset senza alterare loader e lifecycle stabili del roller', () => {
    const overlay = readFileSync('src/features/dice-roller/overlay/dice.js', 'utf8');
    expect(overlay).toContain("../engine/diceOutcome.js");
    expect(overlay).toContain("../audio/diceAudioAssets.js");
    expect(overlay).toContain("window.addEventListener('diceRoll', onRoll)");
    expect(overlay).toContain("window.removeEventListener('diceRoll', onRoll)");
    expect(readFileSync('src/features/dice-roller/legacyLoader.js', 'utf8')).toContain('ensureLegacyDiceAssets');
  });

  it('separa repository e realtime delle game rooms', () => {
    const facade = readFileSync('src/features/gameRooms/gameRoomsApi.js', 'utf8');
    expect(facade).toContain('./data/gameRooms.repository.js');
    expect(facade).toContain('./realtime/gameRoomRealtime.js');
    expect(readFileSync('src/features/gameRooms/realtime/gameRoomRealtime.js', 'utf8')).toContain('client.channel');
  });

  it('avvia la migrazione progressiva del dominio character dai repository principali', () => {
    const characters = readFileSync('src/features/character/characterApi.js', 'utf8');
    const spells = readFileSync('src/features/character/spellbookApi.js', 'utf8');
    expect(characters).toContain('./data/character.repository.js');
    expect(spells).toContain('./data/spellbook.repository.js');
    expect(characters).not.toContain('supabase');
    expect(spells).not.toContain('supabase');
  });
});
