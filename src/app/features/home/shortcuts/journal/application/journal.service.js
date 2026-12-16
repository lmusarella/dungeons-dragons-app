import {
  createEntry as createRemoteEntry,
  createSession as createRemoteSession,
  createTemplate as createRemoteTemplate,
  deleteEntry as deleteRemoteEntry,
  fetchEntries as fetchRemoteEntries,
  fetchSessions as fetchRemoteSessions,
  fetchTemplates as fetchRemoteTemplates,
  updateEntry as updateRemoteEntry,
  updateSession as updateRemoteSession,
  updateTemplate as updateRemoteTemplate
} from '../services/journal.repository.js';
import { journalLocalRepository } from '../services/journal.local.repository.js';
import {
  BUILTIN_JOURNAL_TEMPLATES,
  createLocalId,
  deriveSessionNumber,
  normalizeJournalEvent
} from '../domain/journal.model.js';

const onlineNow = () => typeof navigator === 'undefined' || navigator.onLine !== false;

function remoteEventPayload(event, { legacy = false } = {}) {
  const base = {
    user_id: event.user_id,
    character_id: event.character_id,
    title: event.title || '',
    entry_date: event.entry_date || String(event.occurred_at || '').slice(0, 10),
    session_no: Number(event.session_no) || 1,
    content: event.content || '',
    is_pinned: Boolean(event.is_pinned)
  };
  if (legacy) return base;
  return {
    ...base,
    client_id: event.local_id,
    session_id: event.session_id || null,
    category: event.category || 'note',
    action_key: event.action_key || null,
    occurred_at: event.occurred_at || new Date().toISOString(),
    structured_data: event.structured_data || {},
    context_id: event.context_id || null,
    source: event.source || 'manual'
  };
}

const remoteSessionPayload = (session) => ({
  user_id: session.user_id,
  character_id: session.character_id,
  client_id: session.local_id,
  session_no: session.session_no,
  title: session.title,
  status: session.status,
  started_at: session.started_at,
  ended_at: session.ended_at || null,
  metadata: session.metadata || {}
});

const remoteTemplatePayload = (template) => ({
  user_id: template.user_id,
  client_id: template.local_id,
  category: template.category,
  label: template.label,
  sentence_pattern: template.sentence,
  is_favorite: Boolean(template.is_favorite),
  usage_count: Number(template.usage_count) || 0,
  config: template.config || {}
});

async function createRemoteEventCompat(event) {
  try {
    return await createRemoteEntry(remoteEventPayload(event));
  } catch (error) {
    // The additive migration can be deployed independently. Until then the
    // legacy columns still preserve every note, while Dexie keeps its structure.
    return createRemoteEntry(remoteEventPayload(event, { legacy: true }));
  }
}

async function updateRemoteEventCompat(event) {
  try {
    return await updateRemoteEntry(event.remote_id, remoteEventPayload(event));
  } catch (error) {
    return updateRemoteEntry(event.remote_id, remoteEventPayload(event, { legacy: true }));
  }
}

export async function syncJournalOutbox() {
  if (!onlineNow()) return { synced: 0, pending: (await journalLocalRepository.listOutbox()).length };
  const operations = await journalLocalRepository.listOutbox();
  let synced = 0;
  for (const operation of operations) {
    try {
      if (operation.entity === 'event') {
        const event = await journalLocalRepository.getEvent(operation.local_id);
        if (operation.operation === 'delete') {
          if (operation.remote_id) await deleteRemoteEntry(operation.remote_id);
        } else if (event) {
          const saved = operation.operation === 'create' || !event.remote_id
            ? await createRemoteEventCompat(event)
            : await updateRemoteEventCompat(event);
          await journalLocalRepository.putEvent({ ...event, remote_id: saved.id, id: saved.id, sync_state: 'synced' });
        }
      } else if (operation.entity === 'session') {
        const sessions = await journalLocalRepository.tables.sessions.where('local_id').equals(operation.local_id).toArray();
        const session = sessions[0];
        if (session) {
          const saved = session.remote_id
            ? await updateRemoteSession(session.remote_id, remoteSessionPayload(session))
            : await createRemoteSession(remoteSessionPayload(session));
          await journalLocalRepository.putSession({ ...session, remote_id: saved.id, sync_state: 'synced' });
        }
      } else if (operation.entity === 'template') {
        const template = await journalLocalRepository.tables.templates.get(operation.local_id);
        if (template) {
          const saved = template.remote_id
            ? await updateRemoteTemplate(template.remote_id, remoteTemplatePayload(template))
            : await createRemoteTemplate(remoteTemplatePayload(template));
          await journalLocalRepository.putTemplate({ ...template, remote_id: saved.id, sync_state: 'synced' });
        }
      }
      await journalLocalRepository.removeOutbox(operation.id);
      synced += 1;
    } catch (error) {
      // Keep the operation ordered in the outbox for the next online attempt.
    }
  }
  return { synced, pending: operations.length - synced };
}

async function hydrateRemote(character) {
  const [eventsResult, sessionsResult, templatesResult] = await Promise.allSettled([
    fetchRemoteEntries(character.id),
    fetchRemoteSessions(character.id),
    fetchRemoteTemplates(character.user_id)
  ]);
  if (eventsResult.status === 'fulfilled') {
    const localEvents = await journalLocalRepository.listEvents(character.id);
    const localByRemoteId = new Map(localEvents.filter((entry) => entry.remote_id).map((entry) => [String(entry.remote_id), entry]));
    await journalLocalRepository.putEvents(eventsResult.value.map((entry) => normalizeJournalEvent({
      ...entry,
      local_id: entry.client_id || localByRemoteId.get(String(entry.id))?.local_id
    })));
  }
  if (sessionsResult.status === 'fulfilled') {
    await Promise.all(sessionsResult.value.map((session) => journalLocalRepository.putSession({
      ...session,
      local_id: session.client_id || `remote-session:${session.id}`,
      remote_id: session.id,
      sync_state: 'synced'
    })));
  }
  if (templatesResult.status === 'fulfilled') {
    await journalLocalRepository.putTemplates(templatesResult.value.map((template) => ({
      ...template,
      local_id: template.client_id || `remote-template:${template.id}`,
      remote_id: template.id,
      sentence: template.sentence_pattern,
      sync_state: 'synced'
    })));
  }
}

export async function ensureCurrentJournalSession(character, events = []) {
  const sessions = await journalLocalRepository.listSessions(character.id);
  const active = sessions.find((session) => session.status === 'active');
  if (active) return active;
  const sessionNo = deriveSessionNumber(events);
  const session = {
    local_id: createLocalId('session'),
    remote_id: null,
    user_id: character.user_id,
    character_id: String(character.id),
    session_no: sessionNo,
    title: `Sessione ${sessionNo}`,
    status: 'active',
    started_at: new Date().toISOString(),
    sync_state: 'pending'
  };
  await journalLocalRepository.putSession(session);
  await journalLocalRepository.enqueue({ entity: 'session', local_id: session.local_id, operation: 'create' });
  return session;
}

export async function loadJournalWorkspace(character, { online = onlineNow() } = {}) {
  if (online) {
    await syncJournalOutbox();
    await hydrateRemote(character);
  }
  const events = (await journalLocalRepository.listEvents(character.id)).map(normalizeJournalEvent);
  const session = await ensureCurrentJournalSession(character, events);
  const sessions = await journalLocalRepository.listSessions(character.id);
  const customTemplates = await journalLocalRepository.listTemplates(character.user_id);
  return {
    events,
    session,
    sessions,
    templates: [...BUILTIN_JOURNAL_TEMPLATES, ...customTemplates],
    pendingCount: (await journalLocalRepository.listOutbox()).length
  };
}

export async function saveJournalEvent(event) {
  const normalized = normalizeJournalEvent({ ...event, sync_state: 'pending' });
  await journalLocalRepository.putEvent(normalized);
  await journalLocalRepository.enqueue({ entity: 'event', local_id: normalized.local_id, operation: normalized.remote_id ? 'update' : 'create', remote_id: normalized.remote_id });
  if (onlineNow()) await syncJournalOutbox();
  return journalLocalRepository.getEvent(normalized.local_id);
}

export async function removeJournalEvent(event) {
  await journalLocalRepository.deleteEvent(event.local_id);
  await journalLocalRepository.enqueue({ entity: 'event', local_id: event.local_id, operation: 'delete', remote_id: event.remote_id });
  if (onlineNow()) await syncJournalOutbox();
}

export async function startNextJournalSession(character, currentSession, { title, campaignDate } = {}) {
  const normalizedCampaignDate = String(campaignDate || '').trim();
  if (currentSession) {
    const currentMetadata = currentSession.metadata || {};
    const closed = {
      ...currentSession,
      status: 'closed',
      ended_at: new Date().toISOString(),
      metadata: {
        ...currentMetadata,
        campaign_start_date: currentMetadata.campaign_start_date || currentMetadata.campaign_date || normalizedCampaignDate || null,
        campaign_end_date: normalizedCampaignDate || currentMetadata.campaign_end_date || currentMetadata.campaign_date || null
      },
      sync_state: 'pending'
    };
    await journalLocalRepository.putSession(closed);
    await journalLocalRepository.enqueue({ entity: 'session', local_id: closed.local_id, operation: closed.remote_id ? 'update' : 'create' });
  }
  const nextNo = Number(currentSession?.session_no || 0) + 1;
  const next = {
    local_id: createLocalId('session'), remote_id: null, user_id: character.user_id,
    character_id: String(character.id), session_no: nextNo, title: String(title || '').trim() || `Sessione ${nextNo}`,
    status: 'active', started_at: new Date().toISOString(),
    metadata: {
      campaign_date: normalizedCampaignDate || null,
      campaign_start_date: normalizedCampaignDate || null,
      campaign_end_date: null
    },
    sync_state: 'pending'
  };
  await journalLocalRepository.putSession(next);
  await journalLocalRepository.enqueue({ entity: 'session', local_id: next.local_id, operation: 'create' });
  if (onlineNow()) await syncJournalOutbox();
  return next;
}

export async function saveJournalTemplate(character, input) {
  const template = {
    local_id: input.local_id || createLocalId('template'), remote_id: input.remote_id || null,
    user_id: character.user_id, category: input.category || 'note', label: input.label,
    sentence: input.sentence, is_favorite: Boolean(input.is_favorite), usage_count: Number(input.usage_count) || 0,
    sync_state: 'pending', config: input.config || {}
  };
  await journalLocalRepository.putTemplate(template);
  await journalLocalRepository.enqueue({ entity: 'template', local_id: template.local_id, operation: template.remote_id ? 'update' : 'create' });
  if (onlineNow()) await syncJournalOutbox();
  return template;
}

export async function recordTemplateUse(template) {
  if (template.builtin) return template;
  return saveJournalTemplate({ user_id: template.user_id }, { ...template, usage_count: Number(template.usage_count || 0) + 1 });
}
