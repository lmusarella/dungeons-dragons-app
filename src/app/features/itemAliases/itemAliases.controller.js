import { buildRestrictedAliasesView, buildAliasesView, buildAliasPickerView, buildAliasesTable } from './itemAliases.view.js';
import { navigate } from '../../core/router/router.js';
import { createToast, openConfirmModal, openFormModal } from '../../shared/ui/components.js';
import { escapeHtml } from '../../shared/utils/html.js';
import { bindAliasFilters, bindAliasToggle, createAliasManagerState, runAliasCommand } from '../../shared/patterns/aliasManager.js';
import { canManageSharedCatalog } from '../library/services/catalogPermissions.service.js';
import { getSharedItemsByIds } from '../library/services/itemLibrary.service.js';
import { openEquipmentItemDetail } from '../home/shortcuts/inventory/itemDetail.controller.js';
import { clearEntryItem, deleteAlias, loadReferenceGroups, saveAlias, searchItemsForAlias, setEntryItem } from './itemAliasActions.controller.js';
import { applyAliasOverrides, filterGroups } from './itemAliases.model.js';
import '../../../styles/features/itemAliases.css';


/** Finestra con ricerca/autocomplete e anteprima: restituisce l'oggetto scelto (UUID) o null. */
async function pickItem({ title, reference, system, occurrences, current = null }) {
  const content = document.createElement('div');
  content.className = 'ia-picker';
  content.innerHTML = buildAliasPickerView(reference, system, current);
  const query = content.querySelector('[data-ia-query]');
  const results = content.querySelector('[data-ia-results]');
  const label = content.querySelector('[name="shared_item_id_label"]');
  const hidden = content.querySelector('[name="shared_item_id"]');
  const preview = content.querySelector('[data-ia-preview]');
  const showPreview = (item) => {
    preview.innerHTML = item ? `<code>${escapeHtml(reference)}</code> → <strong>${escapeHtml(item.name)}</strong> <small>${escapeHtml(item.category || '')}</small><br><small>${occurrences} ${occurrences === 1 ? 'riferimento' : 'riferimenti'} interessati · UUID ${escapeHtml(String(item.id).slice(0, 8))}…</small>` : '';
  };
  showPreview(current);
  let timer;
  let sequence = 0;
  query.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const text = query.value.trim();
      const current = ++sequence;
      if (text.length < 2) { results.innerHTML = '<p class="ia-empty">Digita almeno due lettere.</p>'; return; }
      try {
        const items = await searchItemsForAlias(text);
        if (current !== sequence) return;
        results.innerHTML = items.length
          ? items.map((item) => `<button type="button" role="option" data-ia-item="${escapeHtml(item.id)}"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.category || '')}</small></button>`).join('')
          : '<p class="ia-empty">Nessun oggetto trovato.</p>';
        results.querySelectorAll('[data-ia-item]').forEach((button) => button.addEventListener('click', () => {
          const item = items.find((entry) => String(entry.id) === button.dataset.iaItem);
          if (!item) return;
          hidden.value = item.id;
          label.value = item.name;
          showPreview(item);
        }));
      } catch (error) {
        results.innerHTML = `<p class="ia-empty">${escapeHtml(error?.message || 'Ricerca non riuscita')}</p>`;
      }
    }, 250);
  });
  const formData = await openFormModal({ title, content, submitLabel: 'Salva collegamento', cancelLabel: 'Annulla' });
  return formData?.get('shared_item_id') || null;
}

export async function renderItemAliases(container) {
  const allowed = await canManageSharedCatalog();
  if (!allowed) {
    container.innerHTML = buildRestrictedAliasesView();
    container.querySelector('[data-ia-back]').addEventListener('click', () => navigate('dnd-catalog'));
    return;
  }
  container.innerHTML = buildAliasesView();
  container.querySelector('[data-ia-back]').addEventListener('click', () => navigate('dnd-catalog'));
  const table = container.querySelector('[data-ia-table]');
  const count = container.querySelector('[data-ia-count]');
  const state = createAliasManagerState(
    { text: '', source: '', status: '', category: '' },
    { savedAliases: new Map() }
  );

  const load = async () => {
    try {
      const { groups } = await loadReferenceGroups();
      state.groups = applyAliasOverrides(groups, [...state.savedAliases.values()]);
      const categorySelect = container.querySelector('[data-ia-filter="category"]');
      const categories = [...new Set(groups.map((group) => group.category).filter(Boolean))].sort();
      categorySelect.replaceChildren(new Option('Tutte', ''), ...categories.map((value) => new Option(value, value)));
      categorySelect.value = categories.includes(state.filters.category) ? state.filters.category : '';
      render();
    } catch (error) {
      console.error('Riferimenti non caricati', error);
      table.innerHTML = `<div class="ia-empty">Impossibile caricare i riferimenti: ${escapeHtml(error?.message || 'errore')}</div>`;
    }
  };

  const run = (task, success, applyResult = null) => runAliasCommand(task, {
    success,
    applyResult,
    reload: load,
    notify: createToast,
    missingFunctionMessage: 'Funzione non trovata: esegui db/admin_item_aliases.sql su Supabase (poi ricarica lo schema).'
  });

  

  const render = () => {
    const visible = filterGroups(state.groups, state.filters);
    count.textContent = `${visible.length} riferimenti · ${visible.filter((group) => group.status !== 'linked').length} da collegare`;
    if (!visible.length) { table.innerHTML = '<div class="ia-empty">Nessun riferimento corrisponde ai filtri.</div>'; return; }
    table.innerHTML = buildAliasesTable(visible, state.expanded);
    bind(visible);
  };

  const bind = (visible) => {
    const groupFor = bindAliasToggle(table, visible, state.expanded, render);
    table.querySelectorAll('[data-ia-detail]').forEach((button) => button.addEventListener('click', async () => {
      const [item] = await getSharedItemsByIds([button.dataset.iaDetail]).catch(() => []);
      if (item) void openEquipmentItemDetail(item, { catalogMode: true });
    }));
    table.querySelectorAll('[data-ia-assign]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      if (!group) return;
      const editing = Boolean(group.itemId);
      const [current] = editing ? await getSharedItemsByIds([group.itemId]).catch(() => []) : [];
      const itemId = await pickItem({ title: editing ? 'Modifica associazione' : 'Associa oggetto', reference: group.ref, system: group.system, occurrences: group.occurrences, current });
      if (!itemId || itemId === group.itemId) return;
      if (editing) {
        const confirmed = await openConfirmModal({
          title: 'Modificare l’associazione?',
          message: `Il riferimento “${group.ref}” compare in ${group.occurrences} ${group.occurrences === 1 ? 'voce' : 'voci'}: tutte quelle non confermate a mano useranno il nuovo oggetto.`,
          confirmLabel: 'Modifica'
        });
        if (!confirmed) return;
      }
      const saved = await run(() => saveAlias(group.system, group.sourceId, itemId), (result) => (group.system === '5etools'
        ? `Associazione salvata · ${result?.entries_updated ?? 0} voci di equipaggiamento aggiornate`
        : 'Alias salvato · verifico che i contenuti dei kit lo risolvano…'), () => {
        const currentGroup = state.groups.find((entry) => entry.id === group.id);
        if (!currentGroup) return;
        currentGroup.alias = { source_system: group.system, source_key: group.sourceId, shared_item_id: itemId };
        state.savedAliases.set(group.id, currentGroup.alias);
        currentGroup.itemId = itemId;
        currentGroup.status = 'linked';
        render();
      });
      if (saved) {
        const after = state.groups.find((entry) => entry.id === group.id);
        if (after && after.status !== 'linked') {
          console.warn('Alias salvato ma il riferimento risulta ancora non collegato', { system: group.system, sourceId: group.sourceId, group: after });
          createToast(`Alias “${group.ref}” salvato, ma la vista ${group.system === 'dnd5eapi' ? 'shared_item_bundle_catalog' : 'shared_starting_equipment_catalog'} non lo risolve ancora: la chiave dell’alias potrebbe non coincidere con quella usata dalla vista.`, 'error');
        }
      }
    }));
    table.querySelectorAll('[data-ia-remove]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      if (!group?.alias) return;
      const confirmed = await openConfirmModal({
        title: 'Rimuovere il collegamento?',
        message: `Verrà rimosso l’alias “${group.ref}”. ${group.occurrences} ${group.occurrences === 1 ? 'riferimento tornerà' : 'riferimenti torneranno'} non collegat${group.occurrences === 1 ? 'o' : 'i'}, salvo le voci confermate a mano.`,
        confirmLabel: 'Rimuovi'
      });
      if (!confirmed) return;
      await run(() => deleteAlias(group.system, group.sourceId), 'Collegamento rimosso', () => {
        state.savedAliases.delete(group.id);
      });
    }));
    table.querySelectorAll('[data-ia-entry-set]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      const origin = group?.origins[Number(button.dataset.iaEntrySet)];
      if (!origin?.entryId) return;
      const itemId = await pickItem({ title: `Solo ${origin.ownerName}`, reference: group.ref, system: group.system, occurrences: 1 });
      if (itemId) await run(() => setEntryItem(origin.entryId, itemId), 'Voce collegata: le altre occorrenze non sono cambiate');
    }));
    table.querySelectorAll('[data-ia-entry-clear]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      const origin = group?.origins[Number(button.dataset.iaEntryClear)];
      if (!origin?.entryId) return;
      const confirmed = await openConfirmModal({ title: 'Scollegare la voce?', message: `La voce di ${origin.ownerName} tornerà non collegata.`, confirmLabel: 'Scollega' });
      if (confirmed) await run(() => clearEntryItem(origin.entryId), 'Voce scollegata');
    }));
  };

  bindAliasFilters(container, (key, value) => {
    state.filters[key] = value;
    render();
  });
  await load();
}
