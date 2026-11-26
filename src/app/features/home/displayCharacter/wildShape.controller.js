import { WILD_SHAPE_KINDS } from '../home.constants.js';
import { createToast, openFormModal } from '../../../shared/ui/components.js';
import { escapeHtml } from '../../../shared/utils/html.js';
import { saveCharacterData } from './characterPersistence.controller.js';
import { getAbilityModifier } from '../../../shared/utils/character.js';

export function normalizeCreatureStatBlock(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...(source.abilities || {}) },
    armor_class: source.armor_class ?? null,
    initiative: source.initiative ?? null,
    darkvision_range_m: source.darkvision_range_m ?? null,
    hp: { current: 1, max: 1, ...(source.hp || {}) },
    speeds: { walk: null, fly: null, climb: null, burrow: null, ...(source.speeds || {}) },
    attacks: Array.isArray(source.attacks) ? source.attacks : []
  };
}

export function getActiveWildShape(character, companions = []) {
  const data = character?.data || {};
  if (!data.wild_shape_enabled) return null;
  const wildShape = data.wild_shape || {};
  if (!wildShape.active_companion_id) return null;
  const companion = companions.find(entry => String(entry.id) === String(wildShape.active_companion_id));
  if (!companion) return null;
  const statBlock = normalizeCreatureStatBlock(companion.stat_block);
  const hpMax = Math.max(Number(statBlock.hp.max) || Number(statBlock.hp.current) || 1, 1);
  const hpCurrent = Math.max(0, Math.min(Number(wildShape.hp_current ?? statBlock.hp.current ?? hpMax) || 0, hpMax));
  return { companion, statBlock, hpCurrent, hpMax };
}


export function buildWildShapeAdjustedCharacter(character, companions = []) {
  const activeWildShape = getActiveWildShape(character, companions);
  if (!character || !activeWildShape) return character;
  const data = character.data || {};
  const abilities = data.abilities || {};
  return {
    ...character,
    data: {
      ...data,
      abilities: {
        ...abilities,
        str: Number(activeWildShape.statBlock.abilities.str) || 10,
        dex: Number(activeWildShape.statBlock.abilities.dex) || 10,
        con: Number(activeWildShape.statBlock.abilities.con) || 10
      },
      initiative: activeWildShape.statBlock.initiative ?? getAbilityModifier(activeWildShape.statBlock.abilities.dex),
      speed: activeWildShape.statBlock.speeds.walk ?? data.speed
    }
  };
}

function getWildShapeForms(companions = []) {
  return companions.filter((entry) => WILD_SHAPE_KINDS.has(entry.kind || 'familiar'));
}

async function endWildShape(character, onRefresh) {
  await saveCharacterData(character, {
    ...(character.data || {}),
    wild_shape: null
  }, 'Forma selvatica terminata', onRefresh);
}

export async function openWildShapePicker({ character, companions = [], onRefresh }) {
  if (!character?.data?.wild_shape_enabled) return;
  const forms = getWildShapeForms(companions);
  const activeWildShape = getActiveWildShape(character, companions);
  if (activeWildShape) {
    const content = document.createElement('div');
    content.className = 'wild-shape-picker wild-shape-picker--active';
    content.innerHTML = `
      <section class="wild-shape-picker__active-card">
        <span class="wild-shape-picker__icon" aria-hidden="true">♞</span>
        <span class="wild-shape-picker__copy">
          <small>Trasformazione attiva</small>
          <strong>${escapeHtml(activeWildShape.companion.name)}</strong>
          <span>PF ${activeWildShape.hpCurrent}/${activeWildShape.hpMax}</span>
        </span>
        <span class="wild-shape-picker__health" role="meter" aria-label="Punti ferita forma selvatica ${activeWildShape.hpCurrent} su ${activeWildShape.hpMax}" aria-valuemin="0" aria-valuemax="${activeWildShape.hpMax}" aria-valuenow="${activeWildShape.hpCurrent}"><i style="width:${Math.min((activeWildShape.hpCurrent / activeWildShape.hpMax) * 100, 100)}%"></i></span>
      </section>
      <p class="wild-shape-picker__active-hint">Termina la trasformazione per tornare alle statistiche del personaggio.</p>`;
    const confirmed = await openFormModal({
      title: 'Forma selvatica attiva',
      submitLabel: 'Termina trasformazione',
      content,
      cardClass: ['modal-card--form', 'modal-card--wild-shape']
    });
    if (confirmed) await endWildShape(character, onRefresh);
    return;
  }
  if (!forms.length) {
    createToast('Crea prima una forma nella sezione Famigli', 'error');
    return;
  }

  const currentWildShape = character.data?.wild_shape || {};
  const content = document.createElement('div');
  content.className = 'wild-shape-picker';
  content.innerHTML = `
    <p class="wild-shape-picker__intro">Scegli la forma da assumere. La trasformazione partirà con tutti i suoi punti ferita.</p>
    <div class="wild-shape-picker__grid" role="radiogroup" aria-label="Forme selvatiche disponibili">
      ${forms.map((form, index) => {
    const statBlock = normalizeCreatureStatBlock(form.stat_block);
    const hpMax = Math.max(Number(statBlock.hp.max) || Number(statBlock.hp.current) || 1, 1);
    const armorClass = statBlock.armor_class ?? (10 + (getAbilityModifier(statBlock.abilities.dex) || 0));
    const selected = String(currentWildShape.active_companion_id || forms[0]?.id || '') === String(form.id);
    return `
        <label class="wild-shape-picker__choice">
          <input type="radio" name="wild_shape_companion_id" value="${escapeHtml(form.id)}" ${selected || (!currentWildShape.active_companion_id && index === 0) ? 'checked' : ''} />
          <span class="wild-shape-picker__icon" aria-hidden="true">♞</span>
          <span class="wild-shape-picker__copy"><strong>${escapeHtml(form.name)}</strong><small>${hpMax} PF · CA ${armorClass}</small></span>
          <i aria-hidden="true">✓</i>
        </label>`;
  }).join('')}
    </div>`;
  const formData = await openFormModal({
    title: 'Scegli forma selvatica',
    submitLabel: 'Trasformati',
    content,
    cardClass: ['modal-card--form', 'modal-card--wild-shape']
  });
  if (!formData) return;
  const companionId = String(formData.get('wild_shape_companion_id') || '');
  const selected = forms.find((entry) => String(entry.id) === companionId);
  if (!selected) return;
  const statBlock = normalizeCreatureStatBlock(selected.stat_block);
  const hpMax = Math.max(Number(statBlock.hp.max) || Number(statBlock.hp.current) || 1, 1);
  await saveCharacterData(character, {
    ...(character.data || {}),
    wild_shape: {
      active_companion_id: selected.id,
      hp_current: hpMax,
      activated_at: new Date().toISOString()
    }
  }, `Forma selvatica: ${selected.name}`, onRefresh);
}
