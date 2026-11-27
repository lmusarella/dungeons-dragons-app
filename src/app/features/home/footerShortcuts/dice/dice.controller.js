import { createToast } from '../../../../shared/ui/components.js';
import { buildAttackRollOptions } from '../../shortcuts/attacks/attacks.controller.js';
import { buildSavingThrowRollOptions } from '../../shortcuts/savingThrows/savingThrows.model.js';
import { buildSkillRollOptions, buildSpecialSkillRollOptions } from '../../shortcuts/skills/skills.model.js';
import { buildSpellAttackRollOptions } from '../../shortcuts/spells/spells.model.js';

export function handleDiceShortcut(type, context) {
  const {
    activeCharacter,
    sheetCharacter,
    companions,
    canEditCharacter,
    items,
    openRoller
  } = context;
  const configFactories = {
    'saving-throws': () => ({
      title: 'Tiro Salvezza', mode: 'd20', rollType: 'TS',
      selection: activeCharacter ? { label: 'Tiro salvezza', options: buildSavingThrowRollOptions(sheetCharacter || activeCharacter) } : null
    }),
    skills: () => ({
      title: 'Tiro Abilità', mode: 'd20', rollType: 'TA',
      selection: activeCharacter ? { label: 'Abilità', options: buildSkillRollOptions(sheetCharacter || activeCharacter, items) } : null
    }),
    'special-skills': () => ({
      title: 'Tiro Abilità Speciale', mode: 'd20', rollType: 'TA',
      selection: activeCharacter ? { label: 'Abilità speciale', options: buildSpecialSkillRollOptions(sheetCharacter || activeCharacter, items) } : null
    }),
    'attack-roll': () => ({
      title: 'Tiro per Colpire', mode: 'd20', rollType: 'TC',
      selection: activeCharacter ? { label: 'Attacco', options: buildAttackRollOptions(sheetCharacter || activeCharacter, items, companions) } : null
    }),
    'spell-attack': () => ({
      title: 'Tiro per Colpire Incantesimi', mode: 'd20', rollType: 'TC',
      selection: activeCharacter ? { label: 'Incantesimi', options: buildSpellAttackRollOptions(activeCharacter) } : null
    }),
    roller: () => ({ title: 'Lancia Dadi Generico', mode: 'generic', rollType: 'GEN' })
  };
  const configFactory = configFactories[type];
  const config = typeof configFactory === 'function'
    ? configFactory()
    : { title: 'Lancia dadi', mode: 'generic' };
  if (type === 'spell-attack' && !config.selection?.options?.length) {
    createToast('Configura abilità da incantatore e bonus competenza per usare questo tiro.', 'error');
    return;
  }
  openRoller({
    ...config,
    allowInspiration: Boolean(activeCharacter?.data?.inspiration) && canEditCharacter,
    weakPoints: Number(activeCharacter?.data?.hp?.weak_points) || 0,
    characterId: activeCharacter?.id
  });
}
