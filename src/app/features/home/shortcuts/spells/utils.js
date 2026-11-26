import { parseDamageDice } from '../../../../shared/utils/character.js';

function scaleDamageDiceNotation(damageDie, multiplier) {
  const parsed = parseDamageDice(damageDie);
  if (!parsed || !Number.isFinite(multiplier) || multiplier <= 0) return null;
  return parsed.parts
    .map((part, index) => {
      const sign = part.sign < 0 ? '-' : index === 0 ? '' : '+';
      return `${sign}${part.count * multiplier}d${part.sides}`;
    })
    .join('');
}

export function buildSpellDamageOverlayConfig(spell, castLevel = null) {
  if (!spell) return null;
  const dice = parseDamageDice(spell.damage_die);
  if (!dice) return null;
  const spellLevel = Math.max(0, Number(spell.level) || 0);
  const normalizedCastLevel = Math.max(spellLevel, Number(castLevel) || spellLevel);
  let notation = dice.notation;
  let damageModifier = Number(spell.damage_modifier) || 0;
  if (normalizedCastLevel > spellLevel) {
    const defaultStartLevel = Math.max(spellLevel + 1, 1);
    const startLevel = Math.max(defaultStartLevel, Number(spell.upcast_start_level) || defaultStartLevel);
    if (normalizedCastLevel >= startLevel) {
      const upcastSteps = normalizedCastLevel - startLevel + 1;
      const upcastNotation = scaleDamageDiceNotation(spell.upcast_damage_die, upcastSteps);
      if (upcastNotation) {
        notation = `${notation}${upcastNotation.startsWith('-') ? '' : '+'}${upcastNotation}`;
      }
      const upcastModifier = Number(spell.upcast_damage_modifier) || 0;
      if (upcastModifier) {
        damageModifier += upcastModifier * upcastSteps;
      }
    }
  }
  return {
    title: normalizedCastLevel > spellLevel
      ? `Danni ${spell.name} (slot ${normalizedCastLevel}°)`
      : `Danni ${spell.name}`,
    notation,
    modifier: damageModifier
  };
}

