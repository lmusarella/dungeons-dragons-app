export const JOURNAL_CATEGORIES = Object.freeze([
  { key: 'note', label: 'Appunto', icon: '✎' },
  { key: 'npc', label: 'NPC', icon: '♙' },
  { key: 'quest', label: 'Missione', icon: '◆' },
  { key: 'place', label: 'Luogo', icon: '⌖' },
  { key: 'clue', label: 'Indizio', icon: '◈' },
  { key: 'dialogue', label: 'Dialogo', icon: '❝' },
  { key: 'loot', label: 'Bottino', icon: '◇' },
  { key: 'combat', label: 'Combattimento', icon: '⚔' },
  { key: 'decision', label: 'Decisione', icon: '⇄' },
  { key: 'promise', label: 'Promessa', icon: '◎' }
]);

export const BUILTIN_JOURNAL_TEMPLATES = Object.freeze([
  ['npc-met', 'npc', 'Incontrato', 'Abbiamo incontrato un nuovo personaggio.'],
  ['npc-talked', 'npc', 'Parlato con', 'Abbiamo parlato con un personaggio conosciuto.'],
  ['npc-helped', 'npc', 'Aiutato', 'Abbiamo aiutato un personaggio.'],
  ['npc-threatened', 'npc', 'Minacciato', 'Abbiamo minacciato un personaggio.'],
  ['npc-saved', 'npc', 'Salvato', 'Abbiamo salvato un personaggio.'],
  ['quest-received', 'quest', 'Ricevuta', 'Ci è stata affidata una nuova missione.'],
  ['quest-reach', 'quest', 'Da raggiungere', 'Dobbiamo raggiungere una destinazione.'],
  ['quest-investigate', 'quest', 'Investigazione', 'Dobbiamo investigare su un nuovo elemento.'],
  ['place-arrived', 'place', 'Arrivati', 'Siamo arrivati in un nuovo luogo.'],
  ['place-left', 'place', 'Partiti', 'Siamo partiti dal luogo corrente.'],
  ['clue-discovered', 'clue', 'Scoperto', 'Abbiamo scoperto un nuovo indizio.'],
  ['clue-suspect', 'clue', 'Sospetto', 'Sospettiamo che un’informazione sia importante.'],
  ['loot-found', 'loot', 'Trovato', 'Abbiamo trovato un bottino.'],
  ['loot-received', 'loot', 'Ricevuto', 'Abbiamo ricevuto una ricompensa.'],
  ['combat-won', 'combat', 'Sconfitti', 'Abbiamo sconfitto i nostri avversari.'],
  ['decision-made', 'decision', 'Decisione', 'Il gruppo ha preso una decisione importante.'],
  ['promise-made', 'promise', 'Promessa', 'Abbiamo fatto una promessa da mantenere.'],
  ['note-remember', 'note', 'Da ricordare', 'Ricordarsi di approfondire questo elemento.'],
  ['dialogue-important', 'dialogue', 'Frase importante', 'Durante il dialogo è emersa un’informazione importante.'],
  ['dmpc-joined', 'npc', 'Si è unito', 'Un compagno si è unito al gruppo.']
].map(([key, category, label, sentence], index) => Object.freeze({
  local_id: `builtin:${key}`,
  key,
  category,
  label,
  sentence,
  builtin: true,
  usage_count: 0,
  is_favorite: index < 6
})));

export const categoryByKey = (key) => JOURNAL_CATEGORIES.find((category) => category.key === key)
  || JOURNAL_CATEGORIES[0];

export function createLocalId(prefix = 'journal') {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `${prefix}:${uuid || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
}

export function normalizeJournalEvent(entry = {}) {
  const occurredAt = entry.occurred_at || entry.created_at || (entry.entry_date ? `${entry.entry_date}T12:00:00` : new Date().toISOString());
  const normalizedCategory = entry.category === 'dmpc'
    ? 'npc'
    : ['attachment', 'voice'].includes(entry.category) ? 'note' : entry.category || 'note';
  return {
    ...entry,
    local_id: entry.local_id || entry.client_id || (entry.id ? `remote:${entry.id}` : createLocalId('event')),
    remote_id: entry.remote_id || entry.id || null,
    category: normalizedCategory,
    action_key: entry.action_key || null,
    occurred_at: occurredAt,
    entry_date: entry.entry_date || String(occurredAt).slice(0, 10),
    structured_data: entry.structured_data || {},
    sync_state: entry.sync_state || 'synced',
    is_pinned: Boolean(entry.is_pinned)
  };
}

export function buildTemplateEvent({ template, character, session, extra = '', context = null, entities = [], relatedEvent = null, guided = null, semantic = null }) {
  const entityNames = entities.map((entry) => entry.name).filter(Boolean).join(', ');
  const sentence = semantic
    ? String(semantic.custom_text || semantic.generated_text || template.sentence || '').trim()
    : guided
    ? composeGuidedJournalSentence({ template, entities, ...guided })
    : [template.sentence, entityNames, String(extra || '').trim()].filter(Boolean).join(' ');
  const now = new Date().toISOString();
  return normalizeJournalEvent({
    local_id: createLocalId('event'),
    user_id: character.user_id,
    character_id: character.id,
    session_local_id: session?.local_id || null,
    session_id: session?.remote_id || null,
    session_no: session?.session_no || 1,
    title: template.label,
    content: sentence,
    category: template.category,
    action_key: template.key,
    occurred_at: now,
    entry_date: now.slice(0, 10),
    context_id: context?.remote_id || null,
    structured_data: {
      template_key: template.key,
      context_local_id: context?.local_id || null,
      entity_references: semantic?.entity_references || entities.map((entry) => ({
        local_id: entry.local_id,
        remote_id: entry.remote_id || null,
        name: entry.name,
        category: entry.category,
        subtype: entry.subtype || null,
        role: entry.role || null
      })),
      related_event: relatedEvent ? {
        local_id: relatedEvent.local_id,
        remote_id: relatedEvent.remote_id || null,
        title: relatedEvent.title,
        category: relatedEvent.category
      } : null,
      guided_answers: guided,
      semantic_version: semantic?.version || null,
      actions: semantic?.actions || [],
      generated_text: semantic?.generated_text || null,
      custom_text: semantic?.custom_text || null
    },
    source: semantic ? 'semantic-composer' : 'quick-template',
    sync_state: 'pending'
  });
}

export function composeGuidedJournalSentence({ template, entities = [], when = 'now', reason = '', detail = '' } = {}) {
  const people = entities.filter((entry) => ['characters', 'party', 'organizations', 'deities'].includes(entry.category)).map((entry) => entry.name).filter(Boolean);
  const places = entities.filter((entry) => entry.category === 'places').map((entry) => entry.name).filter(Boolean);
  const clauses = [ensureSentence(template?.sentence || 'È successo qualcosa di importante.')];
  if (people.length) clauses.push(`Sono coinvolti ${formatItalianList(people)}.`);
  if (places.length) clauses.push(`È successo presso ${formatItalianList(places)}.`);
  const whenText = ({ now: 'È accaduto poco fa.', session: 'È accaduto durante questa sessione.', before: 'È accaduto prima della sessione corrente.' })[when];
  if (whenText) clauses.push(whenText);
  if (String(reason || '').trim()) clauses.push(`È importante perché ${stripFinalPunctuation(reason)}.`);
  if (String(detail || '').trim()) clauses.push(ensureSentence(detail));
  return clauses.join(' ');
}

function formatItalianList(values = []) {
  if (values.length < 2) return values[0] || '';
  return `${values.slice(0, -1).join(', ')} e ${values.at(-1)}`;
}

function stripFinalPunctuation(value) {
  return String(value || '').trim().replace(/[.!?;:,]+$/u, '');
}

function ensureSentence(value) {
  const text = stripFinalPunctuation(value);
  return text ? `${text}.` : '';
}

export function sortJournalEvents(events = []) {
  return [...events].sort((a, b) => {
    const pinned = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
    return pinned || new Date(b.occurred_at || b.entry_date || 0) - new Date(a.occurred_at || a.entry_date || 0);
  });
}

export function filterJournalEvents(events = [], { tab = 'current', sessionNo, query = '', category = 'all' } = {}) {
  const normalizedQuery = String(query).trim().toLocaleLowerCase('it');
  return sortJournalEvents(events).filter((entry) => {
    if (tab === 'current' && Number(entry.session_no) !== Number(sessionNo)) return false;
    if (category !== 'all' && entry.category !== category) return false;
    if (!normalizedQuery) return true;
    return `${entry.title || ''} ${entry.content || ''}`.toLocaleLowerCase('it').includes(normalizedQuery);
  });
}

export function deriveSessionNumber(events = []) {
  const values = events.map((entry) => Number(entry.session_no)).filter((value) => Number.isFinite(value) && value > 0);
  return values.length ? Math.max(...values) : 1;
}
