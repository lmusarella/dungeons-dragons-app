import { getState, normalizeCharacterId, updateCache } from '../../../../core/state/state.js';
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
import {
  buildTemplateEvent,
  categoryByKey,
  createLocalId,
  filterJournalEvents,
  JOURNAL_CATEGORIES,
  normalizeJournalEvent
} from './domain/journal.model.js';
import {
  loadJournalWorkspace,
  recordTemplateUse,
  removeJournalEvent,
  saveJournalEvent,
  saveJournalTemplate,
  startNextJournalSession
} from './application/journal.service.js';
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
  buildSessionFileList,
  buildTemplateChoices,
  JOURNAL_TABS
} from './journalTimeline.view.js';

const tabLabels = new Map(JOURNAL_TABS);

export async function renderJournalTimeline(container) {
  const state = getState();
  const activeId = normalizeCharacterId(state.activeCharacterId);
  const character = state.characters.find((entry) => normalizeCharacterId(entry.id) === activeId);
  if (!character) {
    container.innerHTML = '<section class="concept-panel"><p>Nessun personaggio selezionato.</p></section>';
    return;
  }

  let workspace = await loadJournalWorkspace(character, { online: !state.offline });
  let sessionFiles = [];
  if (!state.offline) {
    try { sessionFiles = await fetchSessionFiles(character.id); } catch (error) { /* documents remain optional */ }
  }
  updateCache('journal', workspace.events);
  container.innerHTML = buildJournalTimelineView({
    session: workspace.session,
    pendingCount: workspace.pendingCount,
    offline: state.offline
  });

  const timelinePanel = container.querySelector('.journal-timeline-panel');
  const filesPanel = container.querySelector('.journal-files-panel');
  const timeline = container.querySelector('[data-journal-timeline]');
  const filesList = container.querySelector('[data-session-files-list]');
  const templatesHost = container.querySelector('[data-journal-templates]');
  const preview = container.querySelector('[data-journal-preview] p');
  const saveQuick = container.querySelector('[data-save-quick-event]');
  const search = container.querySelector('[data-journal-search]');
  const extra = container.querySelector('[data-journal-extra]');
  const memory = container.querySelector('[data-journal-memory]');
  let activeTab = 'current';
  let activeCategory = 'note';
  let selectedTemplate = null;

  const renderTimeline = () => {
    const entries = filterJournalEvents(workspace.events, {
      tab: activeTab,
      sessionNo: workspace.session.session_no,
      query: search?.value
    });
    timeline.innerHTML = buildJournalTimeline(entries);
    memory.innerHTML = buildJournalMemory(workspace.events, workspace.session.session_no);
  };

  const categoryTemplates = () => workspace.templates
    .filter((template) => template.category === activeCategory)
    .sort((a, b) => Number(Boolean(b.is_favorite)) - Number(Boolean(a.is_favorite)) || Number(b.usage_count || 0) - Number(a.usage_count || 0));

  const renderTemplates = () => {
    const available = categoryTemplates();
    if (!available.some((template) => template.local_id === selectedTemplate?.local_id)) selectedTemplate = available[0] || null;
    templatesHost.innerHTML = buildTemplateChoices(available, selectedTemplate?.local_id);
    preview.textContent = selectedTemplate?.sentence || 'Seleziona una frase rapida.';
    saveQuick.disabled = !selectedTemplate;
  };

  const renderFiles = () => { filesList.innerHTML = buildSessionFileList(sessionFiles); };
  const activateTab = (tab, { focusEventId = null } = {}) => {
    activeTab = tab;
    container.dataset.journalTab = activeTab;
    container.querySelectorAll('[data-journal-tab-button]').forEach((button) => {
      const selected = button.dataset.journalTabButton === activeTab;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const attachments = activeTab === 'attachments';
    timelinePanel.hidden = attachments;
    filesPanel.hidden = !attachments;
    container.querySelector('[data-journal-panel-title]').textContent = tabLabels.get(activeTab) || 'Diario';
    if (attachments) return;
    renderTimeline();
    if (!focusEventId) return;
    requestAnimationFrame(() => {
      const card = [...timeline.querySelectorAll('[data-event-id]')]
        .find((entry) => entry.dataset.eventId === focusEventId);
      if (!card) return;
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
    const sync = container.querySelector('[data-journal-sync]');
    sync.textContent = getState().offline ? 'Offline' : workspace.pendingCount ? `${workspace.pendingCount} da sincronizzare` : 'Sincronizzato';
    sync.classList.toggle('is-pending', workspace.pendingCount > 0);
    renderTimeline();
    renderTemplates();
  };

  renderTimeline();
  renderTemplates();
  renderFiles();

  search?.addEventListener('input', renderTimeline);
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

    const categoryButton = event.target.closest('[data-journal-category]');
    if (categoryButton) {
      activeCategory = categoryButton.dataset.journalCategory;
      container.querySelectorAll('[data-journal-category]').forEach((button) => {
        const selected = button === categoryButton;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      selectedTemplate = null;
      renderTemplates();
      return;
    }

    const templateButton = event.target.closest('[data-template-id]');
    if (templateButton) {
      selectedTemplate = workspace.templates.find((template) => template.local_id === templateButton.dataset.templateId) || null;
      renderTemplates();
      return;
    }

    if (event.target.closest('[data-save-quick-event]') && selectedTemplate) {
      saveQuick.disabled = true;
      const journalEvent = buildTemplateEvent({ template: selectedTemplate, character, session: workspace.session, extra: extra.value });
      await saveJournalEvent(journalEvent);
      await recordTemplateUse({ ...selectedTemplate, user_id: character.user_id });
      extra.value = '';
      createToast('Evento registrato', 'success');
      await refreshWorkspace();
      return;
    }

    if (event.target.closest('[data-manual-note]')) {
      const saved = await openJournalEventEditor({ character, session: workspace.session });
      if (saved) await refreshWorkspace();
      return;
    }

    if (event.target.closest('[data-new-template]')) {
      const saved = await openTemplateEditor(character, activeCategory);
      if (saved) await refreshWorkspace();
      return;
    }

    if (event.target.closest('[data-new-session]')) {
      const confirmed = await openConfirmModal({ title: 'Iniziare una nuova sessione?', message: `La sessione ${workspace.session.session_no} verrà chiusa. Gli eventi resteranno nello storico.`, confirmLabel: 'Inizia sessione' });
      if (confirmed) {
        workspace.session = await startNextJournalSession(character, workspace.session);
        activeTab = 'current';
        await refreshWorkspace();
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
  });

  const uploadInput = container.querySelector('[data-session-file-input]');
  container.querySelector('[data-upload-session-file]')?.addEventListener('click', () => uploadInput?.click());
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
  });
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

async function openTemplateEditor(character, category) {
  const content = document.createElement('div');
  content.className = 'journal-template-editor ui-form-grid';
  content.append(
    buildInput({ label: 'Nome scorciatoia', name: 'label', placeholder: 'Es. Ha rivelato un segreto' }),
    buildTextarea({ label: 'Frase generata', name: 'sentence', placeholder: 'Es. Abbiamo scoperto un segreto importante.' })
  );
  const formData = await openFormModal({ title: 'Nuovo template rapido', submitLabel: 'Salva template', content });
  if (!formData) return false;
  const label = String(formData.get('label') || '').trim();
  const sentence = String(formData.get('sentence') || '').trim();
  if (!label || !sentence) { createToast('Nome e frase sono obbligatori', 'info'); return false; }
  await saveJournalTemplate(character, { category, label, sentence, is_favorite: true });
  createToast('Template salvato', 'success');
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
