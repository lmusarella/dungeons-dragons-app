import { createToast } from '../../../ui/components.js';

export function handleDiceShortcut(type, context) {
  const {
    activeCharacter,
    sheetCharacter,
    companions,
    canEditCharacter,
    items,
    buildSavingThrows,
    buildSkills,
    buildSpecialSkills,
    buildAttacks,
    buildSpellAttacks,
    onConsumeInspiration,
    openRoller
  } = context;
  const configs = {
    'saving-throws': {
      title: 'Tiro Salvezza', mode: 'd20', rollType: 'TS',
      selection: activeCharacter ? { label: 'Tiro salvezza', options: buildSavingThrows(sheetCharacter || activeCharacter) } : null
    },
    skills: {
      title: 'Tiro Abilità', mode: 'd20', rollType: 'TA',
      selection: activeCharacter ? { label: 'Abilità', options: buildSkills(sheetCharacter || activeCharacter, items) } : null
    },
    'special-skills': {
      title: 'Tiro Abilità Speciale', mode: 'd20', rollType: 'TA',
      selection: activeCharacter ? { label: 'Abilità speciale', options: buildSpecialSkills(sheetCharacter || activeCharacter, items) } : null
    },
    'attack-roll': {
      title: 'Tiro per Colpire', mode: 'd20', rollType: 'TC',
      selection: activeCharacter ? { label: 'Attacco', options: buildAttacks(sheetCharacter || activeCharacter, items, companions) } : null
    },
    'spell-attack': {
      title: 'Tiro per Colpire Incantesimi', mode: 'd20', rollType: 'TC',
      selection: activeCharacter ? { label: 'Incantesimi', options: buildSpellAttacks(activeCharacter) } : null
    },
    roller: { title: 'Lancia Dadi Generico', mode: 'generic', rollType: 'GEN' }
  };
  const config = configs[type] ?? { title: 'Lancia dadi', mode: 'generic' };
  if (type === 'spell-attack' && !config.selection?.options?.length) {
    createToast('Configura abilità da incantatore e bonus competenza per usare questo tiro.', 'error');
    return;
  }
  openRoller({
    ...config,
    allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
    onConsumeInspiration,
    weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
    characterId: activeCharacter?.id
  });
}
