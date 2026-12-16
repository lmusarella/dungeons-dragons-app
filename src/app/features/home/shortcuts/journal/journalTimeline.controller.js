import { getState, normalizeCharacterId, updateCache } from '../../../../core/state/state.js';
import { setFooterJournalTools } from '../../../../core/shell/footer.controller.js';
import { escapeHtml } from '../../../../shared/utils/html.js';
import {
  buildInput,
  buildTextarea,
  createSelectField,
  createToast,
  openConfirmModal,
  openFormModal,
  setGlobalLoading
} from '../../../../shared/ui/components.js';
import { createSpeechRecognitionController, appendSpeechTranscript } from './speechRecognition.js';
import { showShortcutLoader } from '../shared/shortcutUi.js';
import {
  buildTemplateEvent,
  categoryByKey,
  composeGuidedJournalSentence,
  createLocalId,
  filterJournalEvents,
  JOURNAL_CATEGORIES,
  normalizeJournalEvent
} from './domain/journal.model.js';
import {
  CONTEXT_CATEGORIES,
  filterContextEntities
} from './domain/context.model.js';
import {
  loadJournalWorkspace,
  recordTemplateUse,
  removeJournalEvent,
  saveJournalEvent,
  startNextJournalSession
} from './application/journal.service.js';
import {
  associateContext,
  deleteContext,
  loadContextWorkspace,
  recordContextEntityUse,
  saveContext,
  saveContextEntity,
  saveContextRelation
} from './application/context.service.js';
import { contextRepository } from './services/context.repository.js';
import {
  createSessionFile,
  deleteSessionFile,
  fetchSessionFiles,
  getSessionFileSignedUrl,
  updateSessionFile,
  uploadSessionFile
} from './services/journal.repository.js';
import {
  buildJournalMemory,
  buildJournalTimeline,
  buildJournalTimelineView,
  buildContextEntityList,
  buildSessionFileList,
  formatCampaignRange,
  JOURNAL_TABS
} from './journalTimeline.view.js';

const tabLabels = new Map(JOURNAL_TABS);

export async function renderJournalTimeline(container) {
  container._journalEvents?.abort();
  const journalEvents = new AbortController();
  container._journalEvents = journalEvents;
  const listenerOptions = { signal: journalEvents.signal };
  const state = getState();
  const activeId = normalizeCharacterId(state.activeCharacterId);
  const character = state.characters.find((entry) => normalizeCharacterId(entry.id) === activeId);
  if (!character) {
    container.innerHTML = '<section class="concept-panel"><p>Nessun personaggio selezionato.</p></section>';
    return;
  }
  const currentUserId = state.user?.id || character.user_id;

  let [workspace, contextWorkspace] = await Promise.all([
    loadJournalWorkspace(character, { online: !state.offline }),
    loadContextWorkspace(character, { online: !state.offline, userId: currentUserId })
  ]);
  if (journalEvents.signal.aborted) return;
  let sessionFiles = [];
  if (!state.offline) {
    try { sessionFiles = await fetchSessionFiles(character.id); } catch (error) { /* documents remain optional */ }
  }
  if (journalEvents.signal.aborted) return;
  updateCache('journal', workspace.events);
  container.innerHTML = buildJournalTimelineView({
    session: workspace.session,
    pendingCount: workspace.pendingCount,
    offline: state.offline,
    contextWorkspace
  });

  const timelinePanel = container.querySelector('.journal-timeline-panel');
  const filesPanel = container.querySelector('.journal-files-panel');
  const contextPanel = container.querySelector('[data-context-panel]');
  const memoryPanel = container.querySelector('.journal-memory-panel');
  const timeline = container.querySelector('[data-journal-timeline]');
  const filesList = container.querySelector('[data-session-files-list]');
  const search = container.querySelector('[data-journal-search]');
  const categoryFilter = container.querySelector('[data-journal-category-filter]');
  const memory = container.querySelector('[data-journal-memory]');
  const contextList = container.querySelector('[data-context-entity-list]');
  const contextSearch = container.querySelector('[data-context-search]');
  let activeTab = 'current';
  let activeContextCategory = 'all';

  const runContextAction = async (label, action) => {
    const stopLoading = showShortcutLoader(contextPanel || container, label);
    try { return await action(); }
    catch (error) {
      console.error(`${label} non riuscito`, error);
      createToast(error?.message || `${label} non riuscito`, 'error');
      return null;
    }
    finally { stopLoading(); }
  };

  const renderTimeline = () => {
    const entries = filterJournalEvents(workspace.events, {
      tab: activeTab,
      sessionNo: workspace.session.session_no,
      query: activeTab === 'history' ? search?.value : '',
      category: activeTab === 'history' ? categoryFilter?.value || 'all' : 'all'
    });
    timeline.innerHTML = buildJournalTimeline(entries, { groupBySession: activeTab === 'history', sessions: workspace.sessions || [] });
    if (memory) memory.innerHTML = buildJournalMemory(workspace.events, workspace.session.session_no);
  }

  const renderContextEntities = () => {
    if (!contextList) return;
    const entities = filterContextEntities(contextWorkspace.entities, {
      category: activeContextCategory,
      query: contextSearch?.value || ''
    });
    contextList.innerHTML = buildContextEntityList(entities, { canEdit: contextWorkspace.canEdit });
  };

  const renderFiles = () => { filesList.innerHTML = buildSessionFileList(sessionFiles); };
  const annotateEvent = async () => {
    const result = await openGuidedJournalWizard({ character, session: workspace.session, templates: workspace.templates, contextWorkspace });
    if (!result) return;
    await saveJournalEvent(result.event);
    if (result.entities.length) await recordContextEntityUse(result.entities);
    await recordTemplateUse({ ...result.template, user_id: character.user_id });
    createToast('Evento aggiunto alla sessione', 'success');
    await refreshWorkspace();
  };
  const syncJournalFooter = () => setFooterJournalTools(activeTab === 'current' ? [{ key: 'journal-note', label: 'Annota evento', glyph: '✎', onClick: annotateEvent }] : []);
  const activateTab = (tab, { focusEventId = null } = {}) => {
    activeTab = tab;
    container.dataset.journalTab = activeTab;
    const workspaceRoot = container.querySelector('.journal-campaign-workspace');
    if (workspaceRoot) workspaceRoot.dataset.journalTab = activeTab;
    container.querySelectorAll('[data-journal-tab-button]').forEach((button) => {
      const selected = button.dataset.journalTabButton === activeTab;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const contextRegistry = activeTab === 'context';
    const history = activeTab === 'history';
    timelinePanel.hidden = contextRegistry;
    filesPanel.hidden = !history;
    if (contextPanel) contextPanel.hidden = !contextRegistry;
    if (memoryPanel) memoryPanel.hidden = activeTab !== 'current';
    const currentInfo = container.querySelector('[data-current-session-info]');
    const historyFilters = container.querySelector('[data-history-filters]');
    if (currentInfo) currentInfo.hidden = activeTab !== 'current';
    if (historyFilters) historyFilters.hidden = !history;
    const newSession = container.querySelector('[data-new-session]');
    if (newSession) newSession.hidden = activeTab !== 'current';
    container.querySelectorAll('[data-open-journal-wizard]').forEach((button) => { button.hidden = activeTab !== 'current'; });
    syncJournalFooter();
    container.querySelector('[data-journal-panel-title]').textContent = tabLabels.get(activeTab) || 'Diario';
    if (contextRegistry) return;
    renderTimeline();
    if (!focusEventId) return;
    requestAnimationFrame(() => {
      const card = [...timeline.querySelectorAll('[data-event-id]')]
        .find((entry) => entry.dataset.eventId === focusEventId);
      if (!card) return;
      const sessionAccordion = card.closest('details');
      if (sessionAccordion) sessionAccordion.open = true;
      timeline.querySelectorAll('.is-selected').forEach((entry) => entry.classList.remove('is-selected'));
      card.classList.add('is-selected');
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };
  const refreshWorkspace = async () => {
    workspace = await loadJournalWorkspace(character, { online: !getState().offline });
    updateCache('journal', workspace.events);
    container.querySelector('[data-current-session-number]').textContent = workspace.session.session_no;
    const sessionTitle = container.querySelector('[data-current-session-title]');
    if (sessionTitle) sessionTitle.textContent = workspace.session.title || `Sessione ${workspace.session.session_no}`;
    const sessionCreated = container.querySelector('[data-current-session-created]');
    if (sessionCreated) sessionCreated.textContent = formatDisplayDate(workspace.session.started_at);
    const campaignDate = container.querySelector('[data-current-session-campaign-date]');
    if (campaignDate) campaignDate.textContent = formatCampaignRange(workspace.session) || 'Non impostata';
    renderTimeline();
    renderFiles();
  };

  renderTimeline();
  renderFiles();
  syncJournalFooter();
  journalEvents.signal.addEventListener('abort', () => setFooterJournalTools([]), { once: true });

  search?.addEventListener('input', renderTimeline, listenerOptions);
  categoryFilter?.addEventListener('change', renderTimeline, listenerOptions);
  contextSearch?.addEventListener('input', renderContextEntities, listenerOptions);
  container.addEventListener('click', async (event) => {
    const tabButton = event.target.closest('[data-journal-tab-button]');
    if (tabButton) {
      activateTab(tabButton.dataset.journalTabButton);
      return;
    }

    const memoryChip = event.target.closest('[data-memory-event]');
    if (memoryChip) {
      activateTab(memoryChip.dataset.memoryTab, { focusEventId: memoryChip.dataset.memoryEvent });
      return;
    }

    if (event.target.closest('[data-open-journal-wizard]')) {
      await annotateEvent();
      return;
    }

    const contextCategory = event.target.closest('[data-context-category]');
    if (contextCategory) {
      activeContextCategory = contextCategory.dataset.contextCategory;
      container.querySelectorAll('[data-context-category]').forEach((button) => button.classList.toggle('is-active', button === contextCategory));
      renderContextEntities();
      return;
    }

    if (event.target.closest('[data-open-context-picker]')) {
      const choice = await openContextPickerModal({ contexts: contextWorkspace.contexts, active: contextWorkspace.active });
      if (!choice) return;
      if (choice.mode === 'create') {
        const result = await openContextManagementModal({ workspace: { ...contextWorkspace, active: null, members: [] }, userId: currentUserId });
        if (!result) return;
        await runContextAction('Creazione contesto', async () => {
          const saved = await saveContext(result.context, currentUserId);
          if (result.invite_email && saved.remote_id) await contextRepository.addMemberByEmail(saved.remote_id, result.invite_email, result.invite_role);
          await associateContext(character, saved);
          await reopenContextTab(container);
        });
        return;
      }
      await runContextAction('Associazione contesto', async () => {
        await associateContext(character, choice.context);
        createToast(`Contesto “${choice.context.name}” associato`, 'success');
        await reopenContextTab(container);
      });
      return;
    }

    if (event.target.closest('[data-manage-context]')) {
      const result = await openContextManagementModal({ workspace: contextWorkspace, userId: currentUserId });
      if (!result) return;
      const creating = result.mode === 'create' || !contextWorkspace.active;
      await runContextAction(creating ? 'Creazione contesto' : 'Salvataggio contesto', async () => {
        const saved = await saveContext(result.context, currentUserId);
        if (creating) await associateContext(character, saved);
        if (result.context.is_archived) await associateContext(character, null);
        if (result.invite_email && saved.remote_id) {
          await contextRepository.addMemberByEmail(saved.remote_id, result.invite_email, result.invite_role);
        }
        await reopenContextTab(container);
      });
      return;
    }

    if (event.target.closest('[data-delete-context]') && contextWorkspace.active?.role === 'owner') {
      const confirmed = await openConfirmModal({
        title: `Eliminare “${contextWorkspace.active.name}”?`,
        message: 'Le anagrafiche e le relazioni del contesto verranno eliminate. Gli appunti conserveranno i nomi già registrati.',
        confirmLabel: 'Elimina contesto'
      });
      if (!confirmed) return;
      await runContextAction('Eliminazione contesto', async () => {
        await deleteContext(contextWorkspace.active, character);
        await reopenContextTab(container);
      });
      return;
    }

    if (event.target.closest('[data-new-context-entity]') && contextWorkspace.active && contextWorkspace.canEdit) {
      const draft = await openContextEntityEditor({ context: contextWorkspace.active, entities: contextWorkspace.entities, characters: getState().characters });
      if (!draft) return;
      const saved = await runContextAction('Aggiunta al contesto', () => saveContextEntity(draft, contextWorkspace.active, currentUserId));
      if (!saved) return;
      contextWorkspace.entities = [...contextWorkspace.entities, saved];
      renderContextEntities();
      return;
    }

    const editContextEntity = event.target.closest('[data-edit-context-entity]');
    if (editContextEntity && contextWorkspace.canEdit) {
      const entity = contextWorkspace.entities.find((entry) => entry.local_id === editContextEntity.dataset.editContextEntity);
      const draft = entity && await openContextEntityEditor({ entity, context: contextWorkspace.active, entities: contextWorkspace.entities, characters: getState().characters });
      if (!draft) return;
      const saved = await runContextAction('Salvataggio informazione', () => saveContextEntity(draft, contextWorkspace.active, currentUserId));
      if (!saved) return;
      contextWorkspace.entities = contextWorkspace.entities.map((entry) => entry.local_id === saved.local_id ? saved : entry);
      renderContextEntities();
      return;
    }

    const favoriteEntity = event.target.closest('[data-favorite-context-entity]');
    if (favoriteEntity && contextWorkspace.canEdit) {
      const entity = contextWorkspace.entities.find((entry) => entry.local_id === favoriteEntity.dataset.favoriteContextEntity);
      if (!entity) return;
      const saved = await runContextAction('Aggiornamento preferito', () => saveContextEntity({ ...entity, is_favorite: !entity.is_favorite }, contextWorkspace.active, currentUserId));
      if (!saved) return;
      contextWorkspace.entities = contextWorkspace.entities.map((entry) => entry.local_id === saved.local_id ? saved : entry);
      renderContextEntities();
      return;
    }

    const archiveEntity = event.target.closest('[data-archive-context-entity]');
    if (archiveEntity && contextWorkspace.canEdit) {
      const entity = contextWorkspace.entities.find((entry) => entry.local_id === archiveEntity.dataset.archiveContextEntity);
      if (!entity || !await openConfirmModal({ title: 'Archiviare questa informazione?', message: `${entity.name} non sarà più proposto nei selettori, ma gli appunti esistenti resteranno leggibili.`, confirmLabel: 'Archivia' })) return;
      const saved = await runContextAction('Archiviazione informazione', () => saveContextEntity({ ...entity, is_archived: true }, contextWorkspace.active, currentUserId));
      if (!saved) return;
      contextWorkspace.entities = contextWorkspace.entities.map((entry) => entry.local_id === saved.local_id ? saved : entry);
      renderContextEntities();
      return;
    }

    const relateEntity = event.target.closest('[data-relate-context-entity]');
    if (relateEntity && contextWorkspace.canEdit) {
      const source = contextWorkspace.entities.find((entry) => entry.local_id === relateEntity.dataset.relateContextEntity);
      const relation = source && await openContextRelationEditor(source, contextWorkspace.entities);
      if (!relation) return;
      const target = contextWorkspace.entities.find((entry) => entry.local_id === relation.targetLocalId);
      const saved = await runContextAction('Salvataggio relazione', () => saveContextRelation({ context: contextWorkspace.active, source, target, relationType: relation.relationType, userId: currentUserId }));
      if (!saved) return;
      contextWorkspace.relations = [...contextWorkspace.relations.filter((entry) => entry.local_id !== saved.local_id), saved];
      createToast('Relazione salvata', 'success');
      return;
    }

    if (event.target.closest('[data-new-session]')) {
      const sessionDraft = await openNextSessionModal(workspace.session);
      if (sessionDraft) {
        workspace.session = await startNextJournalSession(character, workspace.session, sessionDraft);
        activeTab = 'current';
        await refreshWorkspace();
        createToast(`Sessione “${sessionDraft.title}” iniziata`, 'success');
      }
      return;
    }

    const edit = event.target.closest('[data-edit-event]');
    if (edit) {
      const entry = workspace.events.find((item) => item.local_id === edit.dataset.editEvent);
      if (entry && await openJournalEventEditor({ character, session: workspace.session, entry })) await refreshWorkspace();
      return;
    }

    const pin = event.target.closest('[data-pin-event]');
    if (pin) {
      const entry = workspace.events.find((item) => item.local_id === pin.dataset.pinEvent);
      if (entry) { await saveJournalEvent({ ...entry, is_pinned: !entry.is_pinned }); await refreshWorkspace(); }
      return;
    }

    const remove = event.target.closest('[data-delete-event]');
    if (remove) {
      const entry = workspace.events.find((item) => item.local_id === remove.dataset.deleteEvent);
      if (entry && await openConfirmModal({ title: 'Eliminare questo evento?', message: entry.title || entry.content, confirmLabel: 'Elimina' })) {
        await removeJournalEvent(entry);
        await refreshWorkspace();
      }
      return;
    }

    const editFileButton = event.target.closest('[data-edit-file]');
    if (editFileButton) {
      const file = sessionFiles.find((item) => String(item.id) === editFileButton.dataset.editFile);
      if (!file) return;
      const payload = await openSessionFileEditor(file);
      if (!payload) return;
      try {
        const updated = await updateSessionFile(file.id, payload);
        sessionFiles = sessionFiles.map((item) => String(item.id) === String(file.id) ? updated : item);
        renderFiles();
        createToast('Documento aggiornato', 'success');
      } catch (error) { createToast('Modifica del documento non riuscita', 'error'); }
      return;
    }

    const deleteFileButton = event.target.closest('[data-delete-file]');
    if (deleteFileButton) {
      const file = sessionFiles.find((item) => String(item.id) === deleteFileButton.dataset.deleteFile);
      if (!file) return;
      const confirmed = await openConfirmModal({
        title: 'Eliminare questo documento?',
        message: file.file_name || 'Il PDF verrà rimosso definitivamente.',
        confirmLabel: 'Elimina'
      });
      if (!confirmed) return;
      try {
        await deleteSessionFile(file);
        sessionFiles = sessionFiles.filter((item) => String(item.id) !== String(file.id));
        renderFiles();
        createToast('Documento eliminato', 'success');
      } catch (error) { createToast('Eliminazione del documento non riuscita', 'error'); }
      return;
    }

    const fileButton = event.target.closest('[data-preview-file]');
    if (fileButton) {
      const file = sessionFiles.find((item) => String(item.id) === fileButton.dataset.previewFile);
      if (!file) return;
      try {
        const url = await getSessionFileSignedUrl(file.file_path, 600);
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
      } catch (error) { createToast('Impossibile aprire il documento', 'error'); }
    }
  }, listenerOptions);

  const uploadInput = container.querySelector('[data-session-file-input]');
  container.querySelector('[data-upload-session-file]')?.addEventListener('click', () => uploadInput?.click(), listenerOptions);
  uploadInput?.addEventListener('change', async () => {
    const file = uploadInput.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' || file.size > 10 * 1024 * 1024) {
      createToast('Carica un PDF di massimo 10 MB', 'error');
      uploadInput.value = '';
      return;
    }
    setGlobalLoading(true);
    try {
      const path = await uploadSessionFile({ userId: character.user_id, characterId: character.id, file });
      const saved = await createSessionFile({ user_id: character.user_id, character_id: character.id, file_name: file.name, file_path: path, mime_type: file.type, size_bytes: file.size, session_no: workspace.session.session_no, metadata: { original_name: file.name } });
      sessionFiles.unshift(saved);
      renderFiles();
      createToast('Documento caricato', 'success');
    } catch (error) { createToast('Upload non riuscito', 'error'); }
    finally { setGlobalLoading(false); uploadInput.value = ''; }
  }, listenerOptions);
}

async function reopenContextTab(container) {
  await renderJournalTimeline(container);
  container.querySelector('[data-journal-tab-button="context"]')?.click();
}

async function openContextPickerModal({ contexts = [], active = null } = {}) {
  const selectedValue = active?.local_id || contexts[0]?.local_id || '__create__';
  const content = document.createElement('div');
  content.className = 'journal-context-picker-modal';
  content.innerHTML = `<header><small>Compendio personale</small><h3>${active ? 'Cambia il contesto in uso' : 'Che cosa vuoi associare?'}</h3><p>Scorri le card, scegli un contesto esistente oppure creane uno nuovo.</p></header><div class="journal-context-slider"><button class="journal-context-slider__nav journal-context-slider__nav--prev" type="button" data-context-slide="prev" aria-label="Contesto precedente">‹</button><div class="journal-context-slider__track" data-context-slider-track><label class="journal-context-slide journal-context-slide--create ${selectedValue === '__create__' ? 'is-selected' : ''}"><input type="radio" name="context_choice" value="__create__" ${selectedValue === '__create__' ? 'checked' : ''}><span><i aria-hidden="true">＋</i><small>Nuovo</small><strong>Crea da zero</strong><p>Configura un nuovo contesto personale o condiviso.</p></span></label>${contexts.map((context) => `<label class="journal-context-slide ${context.local_id === selectedValue ? 'is-selected' : ''}"><input type="radio" name="context_choice" value="${escapeHtml(context.local_id)}" ${context.local_id === selectedValue ? 'checked' : ''}><span><i aria-hidden="true">◫</i><small>${context.local_id === active?.local_id ? 'Attualmente in uso' : 'Contesto disponibile'}</small><strong>${escapeHtml(context.name)}</strong><p>${escapeHtml(context.description || 'Nessuna descrizione')}</p><b>${escapeHtml(context.dungeon_master_name || 'DM non specificato')}</b></span></label>`).join('')}</div><button class="journal-context-slider__nav journal-context-slider__nav--next" type="button" data-context-slide="next" aria-label="Contesto successivo">›</button></div>`;
  const data = await openFormModal({
    title: active ? 'Cambia contesto' : 'Associa contesto',
    submitLabel: active ? 'Usa questo contesto' : 'Associa contesto',
    content,
    cardClass: 'modal-card--wide modal-card--shortcut-size modal-card--journal-context modal-card--journal-shortcut',
    showCloseButton: true,
    onOpen: () => {
      const track = content.querySelector('[data-context-slider-track]');
      const onClick = (event) => {
        const nav = event.target.closest('[data-context-slide]');
        if (!nav) return;
        track?.scrollBy({ left: (nav.dataset.contextSlide === 'next' ? 1 : -1) * Math.max(track.clientWidth * .72, 240), behavior: 'smooth' });
      };
      const onChange = (event) => {
        if (!event.target.matches('[name="context_choice"]')) return;
        content.querySelectorAll('.journal-context-slide').forEach((card) => card.classList.toggle('is-selected', card.contains(event.target)));
        event.target.closest('.journal-context-slide')?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      };
      content.addEventListener('click', onClick);
      content.addEventListener('change', onChange);
      return () => {
        content.removeEventListener('click', onClick);
        content.removeEventListener('change', onChange);
      };
    }
  });
  if (!data) return null;
  const value = String(data.get('context_choice') || '');
  if (value === '__create__') return { mode: 'create' };
  const context = contexts.find((entry) => entry.local_id === value);
  return context ? { mode: 'select', context } : null;
}

async function openNextSessionModal(currentSession) {
  const nextNo = Number(currentSession?.session_no || 0) + 1;
  const metadata = currentSession?.metadata || {};
  const content = document.createElement('div');
  content.className = 'journal-new-session-form';
  content.innerHTML = `<div class="journal-new-session-form__intro"><small>Chiusura sessione ${escapeHtml(currentSession?.session_no || '—')}</small><strong>La data attuale chiuderà il periodo della sessione precedente e aprirà quello della nuova.</strong></div>`;
  content.append(
    buildInput({ label: 'Nome della nuova sessione', name: 'title', value: `Sessione ${nextNo}`, placeholder: 'Es. Il santuario sommerso', required: true }),
    buildInput({ label: 'Data attuale nella campagna', name: 'campaign_date', value: metadata.campaign_end_date || metadata.campaign_start_date || metadata.campaign_date || '', placeholder: 'Es. 14 Mirtul, 1492 CV', required: true })
  );
  const data = await openFormModal({
    title: 'Inizia una nuova sessione',
    submitLabel: 'Chiudi e inizia',
    content,
    cardClass: 'modal-card--journal-session',
    showCloseButton: true
  });
  if (!data) return null;
  const title = String(data.get('title') || '').trim();
  const campaignDate = String(data.get('campaign_date') || '').trim();
  if (!title || !campaignDate) {
    createToast('Inserisci il nome e la data attuale nella campagna', 'info');
    return null;
  }
  return { title, campaignDate };
}

function buildJournalShortcutWizard(steps, { canAdvance = () => true, onStepChange = () => {} } = {}) {
  const root = document.createElement('div');
  root.className = 'journal-shortcut-wizard';
  const nav = document.createElement('ol');
  nav.className = 'journal-shortcut-wizard__nav ui-wizard-nav';
  const body = document.createElement('div');
  body.className = 'journal-shortcut-wizard__body';
  const actions = document.createElement('div');
  actions.className = 'journal-shortcut-wizard__actions ui-wizard-actions';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'cb__ghost';
  back.textContent = 'Indietro';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'cb__primary';
  next.textContent = 'Continua';
  actions.append(back, next);
  const buttons = [];
  const panels = [];
  steps.forEach((step, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'journal-shortcut-wizard__step ui-wizard-step';
    button.innerHTML = `<span class="ui-wizard-step__index">${index + 1}</span><span class="ui-wizard-step__copy"><strong class="ui-wizard-step__title">${escapeHtml(step.title)}</strong><small class="ui-wizard-step__description">${escapeHtml(step.description || '')}</small></span>`;
    item.append(button);
    nav.append(item);
    buttons.push(button);
    const panel = document.createElement('section');
    panel.className = 'journal-shortcut-wizard__panel';
    panel.dataset.wizardStep = String(index);
    panel.append(step.content);
    body.append(panel);
    panels.push(panel);
  });
  root.append(nav, body);
  let activeIndex = 0;
  let submitButton = null;
  const refresh = () => {
    panels.forEach((panel, index) => panel.classList.toggle('is-active', index === activeIndex));
    buttons.forEach((button, index) => {
      button.classList.toggle('is-active', index === activeIndex);
      button.classList.toggle('is-complete', index < activeIndex);
      button.disabled = index > activeIndex;
    });
    back.disabled = activeIndex === 0;
    next.hidden = activeIndex === panels.length - 1;
    next.disabled = !canAdvance(activeIndex);
    if (submitButton) submitButton.hidden = activeIndex !== panels.length - 1;
    onStepChange(activeIndex);
  };
  const setStep = (index) => {
    activeIndex = Math.max(0, Math.min(index, panels.length - 1));
    refresh();
  };
  buttons.forEach((button, index) => button.addEventListener('click', () => { if (index <= activeIndex) setStep(index); }));
  back.addEventListener('click', () => setStep(activeIndex - 1));
  next.addEventListener('click', () => { if (canAdvance(activeIndex)) setStep(activeIndex + 1); });
  return {
    root,
    actions,
    refresh,
    setStep,
    get activeIndex() { return activeIndex; },
    attachSubmit(button) { submitButton = button; refresh(); }
  };
}

function mountJournalWizardFooter(modal, wizard) {
  const modalActions = modal.querySelector('.modal-actions');
  const submitButton = modal.querySelector('[data-form-submit]');
  if (!modalActions) return () => {};
  const center = document.createElement('div');
  center.className = 'modal-actions__center';
  center.append(wizard.actions);
  modalActions.classList.add('modal-actions--with-center');
  modalActions.insertBefore(center, modalActions.querySelector('.modal-actions__right'));
  wizard.attachSubmit(submitButton);
  return () => {
    center.remove();
    modalActions.classList.remove('modal-actions--with-center');
  };
}

async function openGuidedJournalWizard({ character, session, templates = [], contextWorkspace }) {
  let activeCategory = 'note';
  let selectedTemplate = null;
  let selectedEntityIds = [];
  const what = document.createElement('div');
  what.className = 'journal-guided-step';
  what.innerHTML = '<header><small>Domanda iniziale</small><h3>Che cosa è successo?</h3><p>Scegli prima il tipo di evento, poi la frase che lo descrive meglio.</p></header><div class="journal-guided-categories" data-guided-categories></div><div class="journal-guided-templates" data-guided-templates></div>';
  const involved = document.createElement('div');
  involved.className = 'journal-guided-step';
  involved.innerHTML = '<header><small>Contesto</small><h3>Chi è coinvolto e dove?</h3><p>Puoi scegliere più elementi. Questo passaggio è facoltativo.</p></header><div class="journal-guided-entities" data-guided-entities></div>';
  const details = document.createElement('div');
  details.className = 'journal-guided-step journal-guided-details';
  details.innerHTML = '<header><small>Dettagli</small><h3>Quando e perché?</h3><p>Aggiungi solo le informazioni che aiutano a ricordare l’evento.</p></header>';
  details.append(
    createSelectField({ label: 'Quando è successo?', name: 'guided_when', value: 'now', options: [{ value: 'now', label: 'Poco fa' }, { value: 'session', label: 'Durante questa sessione' }, { value: 'before', label: 'Prima della sessione corrente' }] }),
    buildInput({ label: 'Perché è importante?', name: 'guided_reason', placeholder: 'Es. potrebbe cambiare la missione' }),
    buildTextarea({ label: 'Qualche altro dettaglio?', name: 'guided_detail', placeholder: 'Facoltativo' })
  );
  const review = document.createElement('div');
  review.className = 'journal-guided-step journal-guided-review';
  review.innerHTML = '<header><small>Riepilogo</small><h3>La nota è pronta</h3><p>Controlla la frase prima di aggiungerla alla sessione.</p></header><article><span data-guided-review-category></span><h4 data-guided-review-title></h4><p data-guided-review-text></p></article>';
  let wizard;
  const selectedEntities = () => contextWorkspace.entities.filter((entry) => selectedEntityIds.includes(entry.local_id));
  const readGuided = () => ({
    when: details.querySelector('[name="guided_when"]')?.value || 'now',
    reason: details.querySelector('[name="guided_reason"]')?.value || '',
    detail: details.querySelector('[name="guided_detail"]')?.value || ''
  });
  const updateReview = () => {
    const category = selectedTemplate ? categoryByKey(selectedTemplate.category) : null;
    review.querySelector('[data-guided-review-category]').textContent = category ? `${category.icon} ${category.label}` : 'Evento';
    review.querySelector('[data-guided-review-title]').textContent = selectedTemplate?.label || 'Scegli un evento';
    review.querySelector('[data-guided-review-text]').textContent = selectedTemplate
      ? composeGuidedJournalSentence({ template: selectedTemplate, entities: selectedEntities(), ...readGuided() })
      : 'Torna al primo passaggio e scegli che cosa è successo.';
  };
  const renderTemplates = () => {
    what.querySelector('[data-guided-categories]').innerHTML = JOURNAL_CATEGORIES.map((category) => `<button type="button" class="journal-guided-card journal-guided-card--category ${category.key === activeCategory ? 'is-selected' : ''}" data-guided-category="${category.key}"><i aria-hidden="true">${category.icon}</i><strong>${escapeHtml(category.label)}</strong></button>`).join('');
    const available = templates.filter((template) => template.category === activeCategory)
      .sort((a, b) => Number(Boolean(b.is_favorite)) - Number(Boolean(a.is_favorite)) || Number(b.usage_count || 0) - Number(a.usage_count || 0));
    what.querySelector('[data-guided-templates]').innerHTML = available.length
      ? available.map((template) => `<button type="button" class="journal-guided-card journal-guided-card--template ${template.local_id === selectedTemplate?.local_id ? 'is-selected' : ''}" data-guided-template="${escapeHtml(template.local_id)}"><strong>${escapeHtml(template.label)}</strong><small>${escapeHtml(template.sentence)}</small></button>`).join('')
      : '<p class="muted">Nessuna frase disponibile per questa categoria.</p>';
  };
  const renderEntities = () => {
    const entities = filterContextEntities(contextWorkspace.entities, { query: '' });
    involved.querySelector('[data-guided-entities]').innerHTML = entities.length
      ? entities.map((entity) => {
        const category = CONTEXT_CATEGORIES.find((entry) => entry.key === entity.category);
        return `<button type="button" class="journal-guided-card journal-guided-card--entity ${selectedEntityIds.includes(entity.local_id) ? 'is-selected' : ''}" data-guided-entity="${escapeHtml(entity.local_id)}"><i aria-hidden="true">${category?.icon || '◫'}</i><span><strong>${escapeHtml(entity.name)}</strong><small>${escapeHtml(category?.label || entity.category)}</small></span></button>`;
      }).join('')
      : '<div class="journal-empty-state"><strong>Nessun elemento nel contesto</strong><span>Puoi continuare senza indicare chi o dove.</span></div>';
  };
  wizard = buildJournalShortcutWizard([
    { title: 'Che cosa?', description: 'Tipo di evento', content: what },
    { title: 'Chi e dove?', description: 'Elementi coinvolti', content: involved },
    { title: 'Quando e perché?', description: 'Dettagli utili', content: details },
    { title: 'Riepilogo', description: 'Controlla e salva', content: review }
  ], {
    canAdvance: (index) => index !== 0 || Boolean(selectedTemplate),
    onStepChange: (index) => { if (index === 3) updateReview(); }
  });
  renderTemplates();
  renderEntities();
  const formData = await openFormModal({
    title: 'Annotazione guidata', submitLabel: 'Aggiungi alla sessione', content: wizard.root,
    cardClass: 'modal-card--wide modal-card--shortcut-size modal-card--journal-shortcut', showCloseButton: true,
    onOpen: ({ modal }) => {
      const onClick = (event) => {
        const categoryButton = event.target.closest('[data-guided-category]');
        if (categoryButton) {
          activeCategory = categoryButton.dataset.guidedCategory;
          selectedTemplate = null;
          renderTemplates();
          wizard.refresh();
          updateReview();
          return;
        }
        const templateButton = event.target.closest('[data-guided-template]');
        if (templateButton) {
          selectedTemplate = templates.find((entry) => entry.local_id === templateButton.dataset.guidedTemplate) || null;
          renderTemplates();
          wizard.refresh();
          updateReview();
          return;
        }
        const entityButton = event.target.closest('[data-guided-entity]');
        if (entityButton) {
          const id = entityButton.dataset.guidedEntity;
          selectedEntityIds = selectedEntityIds.includes(id) ? selectedEntityIds.filter((entry) => entry !== id) : [...selectedEntityIds, id];
          renderEntities();
          updateReview();
        }
      };
      const onInput = () => updateReview();
      wizard.root.addEventListener('click', onClick);
      details.addEventListener('input', onInput);
      details.addEventListener('change', onInput);
      const unmountFooter = mountJournalWizardFooter(modal, wizard);
      return () => {
        wizard.root.removeEventListener('click', onClick);
        details.removeEventListener('input', onInput);
        details.removeEventListener('change', onInput);
        unmountFooter();
      };
    }
  });
  if (!formData || !selectedTemplate) return null;
  const entities = selectedEntities();
  const guided = readGuided();
  return {
    template: selectedTemplate,
    entities,
    event: buildTemplateEvent({ template: selectedTemplate, character, session, context: contextWorkspace.active, entities, guided })
  };
}

async function openContextManagementModal({ workspace, userId }) {
  const context = workspace.active;
  const general = buildContextFormSection('Informazioni generali', 'Nome e descrizione sono sufficienti. Potrai modificarli in qualsiasi momento.', [
    buildInput({ label: 'Nome', name: 'name', value: context?.name || '', placeholder: 'Es. Cronache di Valdombra' }),
    buildInput({ label: 'Dungeon Master', name: 'dungeon_master_name', value: context?.dungeon_master_name || '', placeholder: 'Facoltativo' }),
    buildInput({ label: 'Immagine di copertina (URL)', name: 'cover_image_url', type: 'url', value: context?.cover_image_url || '', placeholder: 'Facoltativa' }),
    buildTextarea({ label: 'Descrizione', name: 'description', value: context?.description || '', placeholder: 'Facoltativa' })
  ]);
  const access = document.createElement('section');
  access.className = 'journal-context-form-section journal-context-management__access';
  access.innerHTML = `<header><div><h4>Collaboratori e lettori</h4><p>Solo il proprietario può modificare gli accessi.</p></div></header><div class="journal-context-member-list">${workspace.members.length ? workspace.members.map((member) => `<div data-member-row="${member.user_id}"><span><strong>${member.user_id}</strong><small>${member.role === 'editor' ? 'Collaboratore' : 'Lettore'}</small></span><button class="icon-button icon-button--danger" type="button" data-remove-context-member="${member.user_id}" aria-label="Rimuovi accesso">×</button></div>`).join('') : '<p class="muted">Nessun utente autorizzato.</p>'}</div>`;
  const accessFields = document.createElement('div');
  accessFields.className = 'journal-context-form-grid';
  accessFields.append(
    buildInput({ label: 'Email da autorizzare', name: 'invite_email', type: 'email', placeholder: 'utente@email.it' }),
    createSelectField({ label: 'Ruolo', name: 'invite_role', value: 'viewer', options: [{ value: 'editor', label: 'Collaboratore' }, { value: 'viewer', label: 'Lettore' }] })
  );
  access.append(accessFields);
  const archiveSection = document.createElement('section');
  archiveSection.className = 'journal-context-form-section journal-context-management__archive';
  archiveSection.innerHTML = '<header><div><h4>Conservazione</h4><p>Puoi archiviare il contesto senza eliminarne i dati.</p></div></header>';
  if (context?.role === 'owner') {
    const archive = document.createElement('label');
    archive.className = 'ui-choice-chip';
    archive.innerHTML = `<input type="checkbox" name="is_archived" ${context.is_archived ? 'checked' : ''}><span>Archivia questo contesto</span>`;
    archiveSection.append(archive);
  }
  const review = document.createElement('div');
  review.className = 'journal-context-management journal-context-management__review';
  review.innerHTML = '<header><small>Riepilogo</small><h3>Controlla le modifiche</h3><p>Il salvataggio verrà eseguito soltanto da questo passaggio.</p></header><article><span data-context-review-mode></span><h4 data-context-review-name></h4><p data-context-review-description></p><dl><div><dt>Dungeon Master</dt><dd data-context-review-dm></dd></div><div><dt>Accesso da aggiungere</dt><dd data-context-review-access></dd></div></dl></article>';
  const accessStep = document.createElement('div');
  accessStep.className = 'journal-context-management';
  accessStep.append(access);
  const reviewStep = document.createElement('div');
  reviewStep.className = 'journal-context-management';
  reviewStep.append(review);
  if (context?.role === 'owner') reviewStep.append(archiveSection);
  let wizard;
  const managementMode = context ? 'edit' : 'create';
  const updateReview = () => {
    const name = general.querySelector('[name="name"]')?.value.trim() || 'Senza nome';
    const description = general.querySelector('[name="description"]')?.value.trim() || 'Nessuna descrizione';
    const dungeonMaster = general.querySelector('[name="dungeon_master_name"]')?.value.trim() || 'Non specificato';
    const inviteEmail = access.querySelector('[name="invite_email"]')?.value.trim() || 'Nessun nuovo accesso';
    review.querySelector('[data-context-review-mode]').textContent = context ? 'Modifica contesto' : 'Nuovo contesto';
    review.querySelector('[data-context-review-name]').textContent = name;
    review.querySelector('[data-context-review-description]').textContent = description;
    review.querySelector('[data-context-review-dm]').textContent = dungeonMaster;
    review.querySelector('[data-context-review-access]').textContent = inviteEmail;
  };
  wizard = buildJournalShortcutWizard([
    { title: 'Informazioni', description: 'Nome e descrizione', content: general },
    { title: 'Accessi', description: 'Collaboratori e lettori', content: accessStep },
    { title: 'Riepilogo', description: 'Controlla e salva', content: reviewStep }
  ], {
    canAdvance: (index) => index !== 0 || Boolean(general.querySelector('[name="name"]')?.value.trim()),
    onStepChange: (index) => { if (index === 2) updateReview(); }
  });
  const data = await openFormModal({
    title: context ? 'Modifica contesto' : 'Crea contesto', submitLabel: 'Salva contesto', content: wizard.root,
    cardClass: 'modal-card--wide modal-card--shortcut-size modal-card--journal-context modal-card--journal-shortcut', showCloseButton: true,
    onOpen: ({ modal }) => {
      const handleInput = () => { updateReview(); wizard.refresh(); };
      const handleRemove = async (event) => {
        const button = event.target.closest('[data-remove-context-member]');
        if (!button || !context?.remote_id) return;
        const stopLoading = showShortcutLoader(wizard.root, 'Rimozione accesso');
        try {
          await contextRepository.removeMember(context.remote_id, button.dataset.removeContextMember);
          button.closest('[data-member-row]')?.remove();
          createToast('Accesso rimosso', 'success');
        } finally { stopLoading(); }
      };
      wizard.root.addEventListener('input', handleInput);
      wizard.root.addEventListener('click', handleRemove);
      const unmountFooter = mountJournalWizardFooter(modal, wizard);
      updateReview();
      return () => {
        wizard.root.removeEventListener('input', handleInput);
        wizard.root.removeEventListener('click', handleRemove);
        unmountFooter();
      };
    }
  });
  if (!data) return null;
  const name = String(data.get('name') || '').trim();
  if (!name) { createToast('Il nome è obbligatorio', 'info'); return null; }
  const base = managementMode === 'create' ? null : context;
  return {
    mode: managementMode,
    context: {
      ...base,
      local_id: base?.local_id || createLocalId('context'),
      owner_user_id: base?.owner_user_id || userId,
      role: base?.role || 'owner',
      name,
      description: String(data.get('description') || '').trim(),
      dungeon_master_name: String(data.get('dungeon_master_name') || '').trim(),
      cover_image_url: String(data.get('cover_image_url') || '').trim(),
      is_archived: managementMode === 'edit' && data.get('is_archived') === 'on'
    },
    invite_email: String(data.get('invite_email') || '').trim(),
    invite_role: String(data.get('invite_role') || 'viewer')
  };
}

function contextCategoryHint(category) {
  return ({
    characters: 'NPC, alleati, antagonisti e informatori',
    party: 'Personaggi giocanti e compagni del gruppo',
    places: 'Città, regioni, edifici e luoghi di interesse',
    organizations: 'Fazioni, gilde e organizzazioni',
    deities: 'Divinità, culti e religioni'
  })[category] || '';
}

function buildContextFormSection(title, hint, fields) {
  const section = document.createElement('section');
  section.className = 'journal-context-form-section';
  const header = document.createElement('header');
  header.innerHTML = `<div><h4>${title}</h4><p>${hint}</p></div>`;
  const grid = document.createElement('div');
  grid.className = 'journal-context-form-grid';
  grid.append(...fields.filter(Boolean));
  section.append(header, grid);
  return section;
}

async function openContextEntityEditor({ entity = null, category = entity?.category || null, entities = [], characters = [] }) {
  let activeCategory = category || 'characters';
  const categoryStep = document.createElement('div');
  categoryStep.className = 'journal-context-type-picker';
  categoryStep.innerHTML = CONTEXT_CATEGORIES.map((item) => `<label><input type="radio" name="category" value="${item.key}" ${item.key === activeCategory ? 'checked' : ''}><span><i aria-hidden="true">${item.icon}</i><strong>${item.label}</strong><small>${contextCategoryHint(item.key)}</small></span></label>`).join('');

  const nameField = buildInput({ label: 'Nome', name: 'name', value: entity?.name || '', placeholder: 'Campo obbligatorio', required: true });
  const nicknameField = buildInput({ label: 'Soprannome', name: 'nickname', value: entity?.nickname || '', placeholder: 'Facoltativo' });
  const subtypeField = buildInput({ label: 'Tipologia', name: 'subtype', value: entity?.subtype || '', placeholder: 'Facoltativa' });
  const identityStep = buildContextFormSection('Identità', 'Le informazioni essenziali per riconoscere subito questa entità.', [nameField, nicknameField, subtypeField]);

  const detailsStep = document.createElement('div');
  detailsStep.className = 'journal-context-entity-details';
  const descriptionField = buildTextarea({ label: 'Descrizione breve', name: 'description', value: entity?.description || '', placeholder: 'Che cosa bisogna ricordare?' });
  const reviewStep = document.createElement('div');
  reviewStep.className = 'journal-context-management journal-context-management__review journal-context-entity-review';
  reviewStep.innerHTML = '<header><small>Riepilogo</small><h3>Controlla la nuova entità</h3><p>Il pulsante Salva entità sarà disponibile qui.</p></header><article><span data-entity-review-category></span><h4 data-entity-review-name></h4><p data-entity-review-description></p><dl><div><dt>Tipologia</dt><dd data-entity-review-subtype></dd></div><div><dt>Dettagli aggiuntivi</dt><dd data-entity-review-details></dd></div></dl></article>';

  const placeOptions = () => [{ value: '', label: 'Nessun collegamento' }, ...entities
    .filter((entry) => entry.local_id !== entity?.local_id && entry.remote_id && entry.category === 'places')
    .map((entry) => ({ value: entry.remote_id, label: entry.name }))];
  const renderDetails = () => {
    const details = [];
    if (activeCategory === 'characters') details.push(
      buildInput({ label: 'Specie', name: 'species', value: entity?.species || '', placeholder: 'Facoltativa' }),
      buildInput({ label: 'Ruolo narrativo', name: 'role', value: entity?.role || '', placeholder: 'Mercante, alleato, antagonista…' }),
      createSelectField({ label: 'Luogo associato', name: 'parent_entity_id', value: entity?.parent_entity_id || '', options: placeOptions() }),
      buildInput({ label: 'Ritratto (URL)', name: 'portrait_url', value: entity?.portrait_url || '', placeholder: 'Facoltativo' }),
      buildInput({ label: 'Atteggiamento', name: 'attribute_disposition', value: entity?.attributes?.disposition || '', placeholder: 'Amichevole, neutrale, ostile…' })
    );
    if (activeCategory === 'party') details.push(
      buildInput({ label: 'Specie', name: 'species', value: entity?.species || '', placeholder: 'Facoltativa' }),
      buildInput({ label: 'Ruolo nel party', name: 'role', value: entity?.role || '', placeholder: 'Facoltativo' }),
      createSelectField({ label: 'Personaggio dell’app collegato', name: 'linked_character_id', value: entity?.linked_character_id || '', options: [{ value: '', label: 'Nessuno' }, ...characters.map((entry) => ({ value: entry.id, label: entry.name }))] }),
      buildInput({ label: 'Ritratto (URL)', name: 'portrait_url', value: entity?.portrait_url || '', placeholder: 'Facoltativo' })
    );
    if (activeCategory === 'places') details.push(
      createSelectField({ label: 'Fa parte di', name: 'parent_entity_id', value: entity?.parent_entity_id || '', options: placeOptions() }),
      buildInput({ label: 'Regione', name: 'attribute_region', value: entity?.attributes?.region || '', placeholder: 'Facoltativa' }),
      buildInput({ label: 'Atmosfera', name: 'attribute_atmosphere', value: entity?.attributes?.atmosphere || '', placeholder: 'Es. inquietante, affollata, sacra' })
    );
    if (activeCategory === 'organizations') details.push(
      buildInput({ label: 'Leader o referente', name: 'attribute_leader', value: entity?.attributes?.leader || '', placeholder: 'Facoltativo' }),
      buildInput({ label: 'Obiettivo', name: 'attribute_goal', value: entity?.attributes?.goal || '', placeholder: 'Che cosa vuole ottenere?' }),
      buildInput({ label: 'Ruolo nella campagna', name: 'role', value: entity?.role || '', placeholder: 'Alleata, rivale, neutrale…' })
    );
    if (activeCategory === 'deities') details.push(
      buildInput({ label: 'Domini o caratteristiche', name: 'attribute_domains', value: entity?.attributes?.domains || '', placeholder: 'Guerra, conoscenza, tempesta…' }),
      buildInput({ label: 'Simbolo', name: 'attribute_symbol', value: entity?.attributes?.symbol || '', placeholder: 'Facoltativo' }),
      buildInput({ label: 'Allineamento o precetti', name: 'attribute_alignment', value: entity?.attributes?.alignment || '', placeholder: 'Facoltativo' })
    );
    detailsStep.replaceChildren(
      buildContextFormSection('Dettagli specifici', 'I campi cambiano in base al tipo di entità scelto.', details),
      buildContextFormSection('Descrizione', 'Una nota breve per ritrovarla durante la sessione.', [descriptionField])
    );
  };
  const updateCategory = (nextCategory) => {
    activeCategory = nextCategory;
    const isPerson = ['characters', 'party'].includes(activeCategory);
    nicknameField.hidden = !isPerson;
    const subtypeLabel = subtypeField.querySelector('.ui-field__label');
    subtypeLabel.textContent = activeCategory === 'party' ? 'Classe' : 'Tipologia';
    subtypeField.querySelector('input').placeholder = activeCategory === 'places'
      ? 'Città, taverna, regione…'
      : activeCategory === 'organizations' ? 'Gilda, fazione, culto…' : 'Facoltativa';
    categoryStep.querySelectorAll('label').forEach((label) => label.classList.toggle('is-selected', label.querySelector('input')?.value === activeCategory));
    renderDetails();
  };
  const updateReview = () => {
    const info = CONTEXT_CATEGORIES.find((item) => item.key === activeCategory) || CONTEXT_CATEGORIES[0];
    reviewStep.querySelector('[data-entity-review-category]').textContent = `${info.icon} ${info.label}`;
    reviewStep.querySelector('[data-entity-review-name]').textContent = nameField.querySelector('input').value.trim() || 'Senza nome';
    reviewStep.querySelector('[data-entity-review-description]').textContent = descriptionField.querySelector('textarea').value.trim() || 'Nessuna descrizione';
    reviewStep.querySelector('[data-entity-review-subtype]').textContent = subtypeField.querySelector('input').value.trim() || 'Non specificata';
    reviewStep.querySelector('[data-entity-review-details]').textContent = `${detailsStep.querySelectorAll('input, select').length} campi disponibili`;
  };
  updateCategory(activeCategory);
  const steps = [
    ...(!entity ? [{ title: 'Tipo', description: 'Scegli l’entità', content: categoryStep }] : []),
    { title: 'Identità', description: 'Nome e tipologia', content: identityStep },
    { title: 'Dettagli', description: 'Informazioni specifiche', content: detailsStep },
    { title: 'Riepilogo', description: 'Controlla e salva', content: reviewStep }
  ];
  const identityIndex = entity ? 0 : 1;
  let wizard;
  wizard = buildJournalShortcutWizard(steps, {
    canAdvance: (index) => index !== identityIndex || Boolean(nameField.querySelector('input').value.trim()),
    onStepChange: (index) => { if (index === steps.length - 1) updateReview(); }
  });
  const data = await openFormModal({
    title: entity ? 'Modifica entità' : 'Aggiungi entità',
    submitLabel: 'Salva entità',
    content: wizard.root,
    cardClass: 'modal-card--wide modal-card--shortcut-size modal-card--journal-context modal-card--journal-shortcut',
    showCloseButton: true,
    onOpen: ({ modal }) => {
      const handleCategory = (event) => {
        if (!event.target.matches('[name="category"]')) return;
        updateCategory(event.target.value);
        wizard.refresh();
      };
      const handleInput = () => { updateReview(); wizard.refresh(); };
      categoryStep.addEventListener('change', handleCategory);
      wizard.root.addEventListener('input', handleInput);
      const unmountFooter = mountJournalWizardFooter(modal, wizard);
      wizard.refresh();
      return () => {
        categoryStep.removeEventListener('change', handleCategory);
        wizard.root.removeEventListener('input', handleInput);
        unmountFooter();
      };
    }
  });
  if (!data) return null;
  const name = String(data.get('name') || '').trim();
  if (!name) { createToast('Il nome è obbligatorio', 'info'); return null; }
  const read = (key, previous = '') => data.has(key) ? String(data.get(key) || '').trim() : previous || '';
  return {
    ...entity,
    local_id: entity?.local_id || createLocalId('context-entity'),
    category: activeCategory,
    name,
    nickname: ['characters', 'party'].includes(activeCategory) ? read('nickname', entity?.nickname) : '',
    subtype: read('subtype', entity?.subtype),
    species: read('species', entity?.species),
    role: read('role', entity?.role),
    linked_character_id: read('linked_character_id', entity?.linked_character_id) || null,
    parent_entity_id: read('parent_entity_id', entity?.parent_entity_id) || null,
    description: read('description', entity?.description),
    portrait_url: read('portrait_url', entity?.portrait_url),
    attributes: {
      ...(entity?.attributes || {}),
      domains: read('attribute_domains', entity?.attributes?.domains),
      symbol: read('attribute_symbol', entity?.attributes?.symbol),
      alignment: read('attribute_alignment', entity?.attributes?.alignment),
      region: read('attribute_region', entity?.attributes?.region),
      atmosphere: read('attribute_atmosphere', entity?.attributes?.atmosphere),
      leader: read('attribute_leader', entity?.attributes?.leader),
      goal: read('attribute_goal', entity?.attributes?.goal),
      disposition: read('attribute_disposition', entity?.attributes?.disposition)
    }
  };
}

async function openContextRelationEditor(source, entities) {
  const targets = entities.filter((entry) => !entry.is_archived && entry.local_id !== source.local_id);
  if (!targets.length) { createToast('Aggiungi prima un’altra entità da collegare', 'info'); return null; }
  const content = document.createElement('div');
  content.className = 'journal-context-editor ui-form-grid';
  content.append(
    createSelectField({ label: `${source.name} è collegato a`, name: 'target_local_id', value: targets[0].local_id, options: targets.map((entry) => ({ value: entry.local_id, label: entry.name })) }),
    createSelectField({ label: 'Tipo di relazione', name: 'relation_type', value: 'related', options: [
      { value: 'related', label: 'Collegato a' },
      { value: 'member_of', label: 'Appartiene a' },
      { value: 'located_in', label: 'Si trova in' },
      { value: 'ally_of', label: 'Alleato di' },
      { value: 'enemy_of', label: 'Avversario di' },
      { value: 'worships', label: 'Venera' }
    ] })
  );
  const data = await openFormModal({ title: 'Collega informazioni', submitLabel: 'Collega', content, cardClass: 'modal-card--journal-context' });
  return data ? { targetLocalId: String(data.get('target_local_id')), relationType: String(data.get('relation_type') || 'related') } : null;
}

async function openSessionFileEditor(file) {
  const content = document.createElement('div');
  content.className = 'journal-file-editor ui-form-grid';
  content.append(
    buildInput({ label: 'Nome documento', name: 'file_name', value: file.file_name || '', placeholder: 'Nome del documento' }),
    buildInput({ label: 'Sessione', name: 'session_no', type: 'number', value: file.session_no ?? '', placeholder: 'Facoltativa' }),
    buildTextarea({ label: 'Descrizione', name: 'notes', value: file.notes || '', placeholder: 'Descrivi brevemente il contenuto del documento' })
  );
  const formData = await openFormModal({
    title: 'Modifica documento',
    submitLabel: 'Salva',
    content,
    cardClass: 'modal-card--wide'
  });
  if (!formData) return null;
  const fileName = String(formData.get('file_name') || '').trim();
  const sessionValue = String(formData.get('session_no') || '').trim();
  if (!fileName) { createToast('Inserisci il nome del documento', 'info'); return null; }
  return {
    file_name: fileName,
    session_no: sessionValue ? Number(sessionValue) : null,
    notes: String(formData.get('notes') || '').trim() || null,
    metadata: { ...(file.metadata || {}), display_name: fileName }
  };
}

async function openJournalEventEditor({ character, session, entry = null }) {
  const content = document.createElement('div');
  content.className = 'journal-event-editor ui-form-grid';
  const category = createSelectField({
    label: 'Categoria', name: 'category', value: entry?.category || 'note',
    options: JOURNAL_CATEGORIES.map((item) => ({ value: item.key, label: item.label }))
  });
  const title = buildInput({ label: 'Titolo breve', name: 'title', value: entry?.title || '', placeholder: 'Facoltativo' });
  const body = buildTextarea({ label: 'Nota', name: 'content', value: entry?.content || '', placeholder: 'Scrivi soltanto se serve, oppure usa la dettatura.' });
  const textarea = body.querySelector('textarea');
  const voice = createVoiceControl(textarea);
  content.append(category, title, voice.element, body);
  const formData = await openFormModal({
    title: entry ? 'Modifica evento' : 'Appunto libero', submitLabel: entry ? 'Salva' : 'Registra', content,
    cardClass: 'modal-card--wide', onOpen: () => voice.connect()
  });
  if (!formData) return false;
  const categoryKey = String(formData.get('category') || 'note');
  const note = String(formData.get('content') || '').trim();
  const shortTitle = String(formData.get('title') || '').trim() || categoryByKey(categoryKey).label;
  if (!note) { createToast('Inserisci o detta una nota', 'info'); return false; }
  const now = new Date().toISOString();
  await saveJournalEvent(normalizeJournalEvent({
    ...entry,
    local_id: entry?.local_id || createLocalId('event'),
    user_id: character.user_id,
    character_id: character.id,
    session_local_id: session.local_id,
    session_id: session.remote_id || null,
    session_no: entry?.session_no || session.session_no,
    title: shortTitle,
    content: note,
    category: categoryKey,
    occurred_at: entry?.occurred_at || now,
    entry_date: entry?.entry_date || now.slice(0, 10),
    source: entry?.source || 'manual'
  }));
  createToast('Evento salvato', 'success');
  return true;
}

function createVoiceControl(textarea) {
  const element = document.createElement('div');
  element.className = 'journal-voice-input';
  element.innerHTML = '<button type="button" class="icon-button journal-voice-input__button" aria-pressed="false"><span aria-hidden="true">◉</span><span data-label>Detta</span></button><p class="journal-voice-input__status" role="status"></p>';
  const button = element.querySelector('button');
  const status = element.querySelector('p');
  return {
    element,
    connect() {
      const controller = createSpeechRecognitionController({
        lang: 'it-IT',
        onTranscript: (value) => appendSpeechTranscript(textarea, value),
        onStatusChange: ({ state, message, supported }) => {
          const active = state === 'starting' || state === 'listening';
          button.disabled = !supported || state === 'stopping';
          button.classList.toggle('is-listening', active);
          button.setAttribute('aria-pressed', String(active));
          button.querySelector('[data-label]').textContent = active ? 'Ferma' : 'Detta';
          status.textContent = message;
        }
      });
      const toggle = () => controller.toggle();
      button.addEventListener('click', toggle);
      return () => { button.removeEventListener('click', toggle); controller.destroy(); };
    }
  };
}

function formatDisplayDate(value) {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' });
}
