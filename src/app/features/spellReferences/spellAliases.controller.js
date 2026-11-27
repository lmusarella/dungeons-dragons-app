import { buildRestrictedAliasesView, buildAliasesView, buildAliasPickerView, buildAliasesTable } from './spellAliases.view.js';
import { navigate } from '../../core/router/router.js';
import { createToast, openConfirmModal, openFormModal } from '../../shared/ui/components.js';
import { escapeHtml } from '../../shared/utils/html.js';
import { bindAliasFilters, bindAliasToggle, createAliasManagerState, runAliasCommand } from '../../shared/patterns/aliasManager.js';
import { canManageSharedCatalog } from '../library/services/catalogPermissions.service.js';
import { openSpellQuickDetailModal } from '../home/shortcuts/spells/quickDetail/quickDetail.controller.js';
import { fetchSharedSpellsByIds } from './services/spellDetail.repository.js';
import { clearSpellReference, deleteSpellAlias, importSpellReferences, loadSpellGroups, previewSpellReferences, saveSpellAlias, searchSpellsForAlias, setSpellReference } from './spellAliasActions.controller.js';
import { filterSpellGroups } from './spellAliases.model.js';
import '../../../styles/features/itemAliases.css';

const levelLabel = (level) => (Number(level) === 0 ? 'Trucchetto' : `${level}° livello`);

async function pickSpell({ title, reference, occurrences, current = null, rulesVersion = null }) {
  const content = document.createElement('div');
  content.className = 'ia-picker';
  content.innerHTML = buildAliasPickerView(reference, rulesVersion, current);
  const query = content.querySelector('[data-ia-query]');
  const results = content.querySelector('[data-ia-results]');
  const label = content.querySelector('[name="spell_label"]');
  const hidden = content.querySelector('[name="shared_spell_id"]');
  const preview = content.querySelector('[data-ia-preview]');
  const showPreview = (spell) => {
    preview.innerHTML = spell ? `<code>${escapeHtml(reference)}</code> → <strong>${escapeHtml(spell.name)}</strong> <small>${escapeHtml(levelLabel(spell.level ?? 0))}${spell.school ? ` · ${escapeHtml(spell.school)}` : ''}</small><br><small>${occurrences} ${occurrences === 1 ? 'riferimento' : 'riferimenti'} interessati · UUID ${escapeHtml(String(spell.id).slice(0, 8))}…</small>` : '';
  };
  showPreview(current);
  let timer;
  let sequence = 0;
  content.querySelector('[data-ia-other]')?.addEventListener('change', () => query.dispatchEvent(new Event('input')));
  query.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const text = query.value.trim();
      const mine = ++sequence;
      if (text.length < 2) { results.innerHTML = '<p class="ia-empty">Digita almeno due lettere.</p>'; return; }
      try {
        const spells = await searchSpellsForAlias(text, { rulesVersion, includeOther: Boolean(content.querySelector('[data-ia-other]')?.checked) });
        if (mine !== sequence) return;
        results.innerHTML = spells.length
          ? spells.map((spell) => `<button type="button" role="option" data-ia-spell="${escapeHtml(spell.id)}" data-ia-cross="${spell._compatible === false ? '1' : ''}"><strong>${escapeHtml(spell.name)}</strong><small>${escapeHtml(levelLabel(spell.level ?? 0))}${spell.rules_version ? ` · ${escapeHtml(spell.rules_version)}` : ''}${spell._compatible === false ? ' · altra edizione' : ''}</small></button>`).join('')
          : '<p class="ia-empty">Nessun incantesimo trovato.</p>';
        results.querySelectorAll('[data-ia-spell]').forEach((button) => button.addEventListener('click', () => {
          const spell = spells.find((entry) => String(entry.id) === button.dataset.iaSpell);
          if (!spell) return;
          hidden.value = spell.id;
          content.querySelector('[name="cross_version"]').value = spell._compatible === false ? '1' : '';
          label.value = spell.name;
          showPreview(spell);
        }));
      } catch (error) {
        results.innerHTML = `<p class="ia-empty">${escapeHtml(error?.message || 'Ricerca non riuscita')}</p>`;
      }
    }, 250);
  });
  const formData = await openFormModal({ title, content, submitLabel: 'Salva collegamento', cancelLabel: 'Annulla' });
  const id = formData?.get('shared_spell_id') || null;
  return id ? { id, cross: formData.get('cross_version') === '1' } : null;
}

export async function renderSpellAliases(container) {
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
    { text: '', owner: '', kind: '', status: '', version: '' },
    { diagnostic: '' }
  );

  const load = async () => {
    try {
      const loaded = await loadSpellGroups();
      state.groups = loaded.groups;
      state.diagnostic = loaded.viewRows && !loaded.usableRows
        ? `La vista contiene ${loaded.viewRows} righe ma nessuna è utilizzabile: colonne trovate (${loaded.columns.join(', ')}). Servono i nomi delle colonne per allinearle in spellReferences.schema.js.`
        : (loaded.viewRows === 0 ? 'La vista shared_spell_reference_catalog è vuota: esegui prima “Importa riferimenti dai JSON” (dopo aver applicato db/admin_spell_aliases.sql).' : '');
      render();
    } catch (error) {
      console.error('Riferimenti agli incantesimi non caricati', error);
      table.innerHTML = `<div class="ia-empty">Impossibile caricare i riferimenti: ${escapeHtml(error?.message || 'errore')}. Verifica che la vista shared_spell_reference_catalog esista e che i riferimenti siano stati importati.</div>`;
    }
  };

  const run = (task, success) => runAliasCommand(task, {
    success,
    reload: load,
    notify: createToast,
    errorContext: 'Operazione sulle associazioni incantesimi non riuscita',
    missingFunctionMessage: 'Funzione non trovata: esegui db/admin_spell_aliases.sql su Supabase (dopo aver verificato i nomi delle colonne).'
  });

  

  const render = () => {
    const visible = filterSpellGroups(state.groups, state.filters);
    count.textContent = `${visible.length} riferimenti · ${visible.filter((group) => group.status !== 'linked').length} da collegare`;
    if (!visible.length) { table.innerHTML = `<div class="ia-empty">${escapeHtml(state.diagnostic || 'Nessun riferimento corrisponde ai filtri.')}</div>`; return; }
    table.innerHTML = buildAliasesTable(visible, state.expanded);
    bind(visible);
  };

  const bind = (visible) => {
    const groupFor = bindAliasToggle(table, visible, state.expanded, render);
    table.querySelectorAll('[data-ia-detail]').forEach((button) => button.addEventListener('click', async () => {
      const [spell] = await fetchSharedSpellsByIds([button.dataset.iaDetail]).catch(() => []);
      if (spell) openSpellQuickDetailModal(null, spell, null, {});
    }));
    table.querySelectorAll('[data-ia-assign]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      if (!group) return;
      const editing = Boolean(group.spellId);
      const [current] = editing ? await fetchSharedSpellsByIds([group.spellId]).catch(() => []) : [];
      const picked = await pickSpell({ title: editing ? 'Modifica associazione' : 'Associa incantesimo', reference: group.ref, occurrences: group.occurrences, current, rulesVersion: group.rulesVersion });
      if (!picked || picked.id === group.spellId) return;
      const spellId = picked.id;
      if (picked.cross) {
        const confirmedCross = await openConfirmModal({ title: 'Collegare un’altra edizione?', message: `Il riferimento è dell’edizione ${group.rulesVersion} ma l’incantesimo scelto appartiene all’altra edizione. Il collegamento verrà salvato come compatibilità esplicita.`, confirmLabel: 'Collega' });
        if (!confirmedCross) return;
      }
      if (editing) {
        const confirmed = await openConfirmModal({
          title: 'Modificare l’associazione?',
          message: `Il riferimento “${group.ref}” compare in ${group.occurrences} ${group.occurrences === 1 ? 'voce' : 'voci'}: tutte quelle non confermate a mano useranno il nuovo incantesimo.`,
          confirmLabel: 'Modifica'
        });
        if (!confirmed) return;
      }
      await run(() => saveSpellAlias(group.ref, group.rulesVersion, spellId, picked.cross), (result) => `Associazione salvata · ${result?.references_updated ?? 0} riferimenti aggiornati`);
    }));
    table.querySelectorAll('[data-ia-remove]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      if (!group?.alias) return;
      const confirmed = await openConfirmModal({ title: 'Rimuovere il collegamento?', message: `Verrà rimosso l’alias “${group.ref}”: ${group.occurrences} riferimenti torneranno non collegati, salvo le voci confermate a mano.`, confirmLabel: 'Rimuovi' });
      if (confirmed) await run(() => deleteSpellAlias(group.ref, group.rulesVersion), 'Collegamento rimosso');
    }));
    table.querySelectorAll('[data-ia-ref-set]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      const origin = group?.origins[Number(button.dataset.iaRefSet)];
      if (!origin?.referenceId) return;
      const picked = await pickSpell({ title: `Solo ${origin.ownerName}`, reference: group.ref, occurrences: 1, rulesVersion: group.rulesVersion });
      if (picked) await run(() => setSpellReference(origin.referenceId, picked.id, picked.cross), 'Voce collegata: le altre occorrenze non sono cambiate');
    }));
    table.querySelectorAll('[data-ia-ref-clear]').forEach((button) => button.addEventListener('click', async () => {
      const group = groupFor(button);
      const origin = group?.origins[Number(button.dataset.iaRefClear)];
      if (!origin?.referenceId) return;
      const confirmed = await openConfirmModal({ title: 'Scollegare la voce?', message: `La voce di ${origin.ownerName} tornerà non collegata.`, confirmLabel: 'Scollega' });
      if (confirmed) await run(() => clearSpellReference(origin.referenceId), 'Voce scollegata');
    }));
  };

  container.querySelector('[data-ia-preview]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const preview = await previewSpellReferences();
      console.table(preview.byOwner);
      console.table(preview.bySlug);
      if (preview.errors.length) console.error('Errori di lettura', preview.errors);
      const slugs = Object.entries(preview.bySlug).map(([slug, info]) => `${slug}: ${info.spells} incantesimi`).join(' · ');
      createToast(`Anteprima: ${preview.total} riferimenti totali. ${slugs}${preview.errors.length ? ` · errori: ${preview.errors.join('; ')}` : ''}`, preview.errors.length ? 'error' : 'info');
    } catch (error) {
      console.error('Anteprima non riuscita', error);
      createToast(`Anteprima non riuscita: ${error?.message || 'errore'}`, 'error');
    }
    button.disabled = false;
  });

  container.querySelector('[data-ia-import]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const confirmed = await openConfirmModal({ title: 'Importare i riferimenti?', message: 'Legge i JSON di classi, sottoclassi, specie, varianti e privilegi ed estrae i riferimenti agli incantesimi. L’operazione è ripetibile: non duplica e non tocca i collegamenti manuali.', confirmLabel: 'Importa' });
    if (!confirmed) return;
    button.disabled = true;
    await run(() => importSpellReferences(), (result) => `Importazione completata · ${result.extracted} riferimenti letti, ${result.inserted} nuovi, ${result.updated} aggiornati`);
    button.disabled = false;
  });

  bindAliasFilters(container, (key, value) => {
    state.filters[key] = value;
    render();
  });
  await load();
}
