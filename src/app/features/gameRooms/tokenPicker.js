import { openFormModal } from '../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { crValue, formatCr } from '../home/displayCharacter/wildShapePicker.js';

const MAX_CARDS = 80;

/**
 * Shortcut to choose the tokens a DM wants to place: own characters and bestiary creatures
 * (several copies allowed). Resolves to `{ characters: [id], creatures: [{ id, qty }] }` or null.
 */
export async function pickTokens({ characters = [], creatures = [], rulesVersion = '2014' }) {
  const state = { tab: `creatures-${rulesVersion}`, query: '', cr: '', characters: new Set(), quantities: new Map() };
  const content = document.createElement('div');
  content.className = 'token-picker';
  content.innerHTML = `
    <div class="token-picker__toolbar">
      <div class="token-picker__tabs" role="tablist"><button type="button" role="tab" data-picker-tab="creatures-2014">Bestiario 2014</button><button type="button" role="tab" data-picker-tab="creatures-2024">Bestiario 2024</button><button type="button" role="tab" data-picker-tab="characters">I miei personaggi</button></div>
      <label class="ui-field ui-search-field"><span class="ui-field__label">Cerca</span><input class="ui-control ui-control--search" type="search" data-picker-search placeholder="Nome…"></label>
      <p class="token-picker__summary" data-picker-summary aria-live="polite"></p>
    </div>
    <div class="token-picker__body"><nav class="beast-cr-list" data-picker-cr aria-label="Grado sfida"></nav><div class="token-picker__grid" data-picker-grid></div></div>`;
  const grid = content.querySelector('[data-picker-grid]');
  const crList = content.querySelector('[data-picker-cr]');
  const summary = content.querySelector('[data-picker-summary]');
  const quantityOf = (id) => state.quantities.get(String(id)) || 0;
  const selectedCount = () => state.characters.size + [...state.quantities.values()].reduce((sum, qty) => sum + qty, 0);
  const media = (item, symbol) => (item.imageUrl ? `<img src="${escapeHtml(sanitizeImageUrl(item.imageUrl))}" alt="" draggable="false">` : `<i aria-hidden="true">${symbol}</i>`);

  const render = () => {
    const query = state.query.trim().toLowerCase();
    const byName = (item) => !query || String(item.name).toLowerCase().includes(query);
    content.querySelectorAll('[data-picker-tab]').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.pickerTab === state.tab));
    crList.hidden = state.tab === 'characters';
    if (state.tab === 'characters') {
      const list = characters.filter(byName);
      grid.innerHTML = list.length ? list.map((character) => `<button type="button" class="token-card ${state.characters.has(String(character.id)) ? 'is-selected' : ''}" data-pick-character="${escapeHtml(character.id)}">${media(character, '♙')}<strong>${escapeHtml(character.name)}</strong><small>Personaggio</small><i class="token-card__check" aria-hidden="true">✓</i></button>`).join('') : '<p class="token-picker__empty">Nessun personaggio trovato.</p>';
    } else {
      const version = state.tab.replace('creatures-', '');
      const base = creatures.filter((creature) => creature.rules === version).filter(byName);
      const counts = new Map();
      base.forEach((creature) => counts.set(formatCr(creature.cr), (counts.get(formatCr(creature.cr)) || 0) + 1));
      const keys = [...counts.keys()].sort((a, b) => crValue(a === '—' ? null : a) - crValue(b === '—' ? null : b));
      crList.innerHTML = [['', 'Tutti', base.length], ...keys.map((key) => [key, key === '—' ? '?' : key, counts.get(key)])]
        .map(([value, label, count]) => `<button type="button" class="beast-cr ${state.cr === value ? 'is-selected' : ''}" data-picker-cr-value="${escapeHtml(value)}"><span><small>Grado sfida</small><strong>${escapeHtml(label)}</strong></span><em>${count}</em></button>`).join('');
      const list = base.filter((creature) => !state.cr || formatCr(creature.cr) === state.cr);
      grid.innerHTML = (list.length ? list.slice(0, MAX_CARDS).map((creature) => {
        const qty = quantityOf(creature.id);
        return `<div class="token-card ${qty ? 'is-selected' : ''}" data-pick-creature="${escapeHtml(creature.id)}" role="button" tabindex="0">${media(creature, '♞')}<strong>${escapeHtml(creature.name)}</strong><small>Grado sfida ${escapeHtml(formatCr(creature.cr))} · ${escapeHtml(creature.hpMax || '—')} PF</small>${qty ? `<span class="token-card__qty"><button type="button" data-pick-minus="${escapeHtml(creature.id)}" aria-label="Meno">−</button><b>${qty}</b><button type="button" data-pick-plus="${escapeHtml(creature.id)}" aria-label="Più">+</button></span>` : ''}</div>`;
      }).join('') : '<p class="token-picker__empty">Nessuna creatura con questi filtri.</p>') + (list.length > MAX_CARDS ? `<p class="token-picker__empty">Mostrate ${MAX_CARDS} di ${list.length}: restringi con GS o ricerca.</p>` : '');
    }
    summary.textContent = selectedCount() ? `${selectedCount()} pedine selezionate` : 'Nessuna pedina selezionata';
  };

  content.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-picker-tab]');
    const crButton = event.target.closest('[data-picker-cr-value]');
    const character = event.target.closest('[data-pick-character]');
    const plus = event.target.closest('[data-pick-plus]');
    const minus = event.target.closest('[data-pick-minus]');
    const creature = event.target.closest('[data-pick-creature]');
    if (tab) { state.tab = tab.dataset.pickerTab; state.cr = ''; }
    else if (crButton) state.cr = crButton.dataset.pickerCrValue;
    else if (character) {
      const id = character.dataset.pickCharacter;
      if (!state.characters.delete(id)) state.characters.add(id);
    } else if (minus) {
      const id = minus.dataset.pickMinus;
      const next = quantityOf(id) - 1;
      if (next > 0) state.quantities.set(id, next); else state.quantities.delete(id);
    } else if (plus) {
      state.quantities.set(plus.dataset.pickPlus, quantityOf(plus.dataset.pickPlus) + 1);
    } else if (creature) {
      const id = creature.dataset.pickCreature;
      state.quantities.set(id, quantityOf(id) + 1);
    } else return;
    render();
  });
  content.querySelector('[data-picker-search]').addEventListener('input', (event) => { state.query = event.target.value; render(); });
  render();

  const confirmed = await openFormModal({
    title: 'Aggiungi pedine',
    submitLabel: 'Aggiungi alla stanza',
    content,
    cardClass: ['modal-card--form', 'modal-card--shortcut-size']
  });
  if (!confirmed || !selectedCount()) return null;
  return { characters: [...state.characters], creatures: [...state.quantities].map(([id, qty]) => ({ id, qty })) };
}
