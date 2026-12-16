const group = (category, defaults, labels) => labels.map((label) => ({
  id: `${category}:${slug(label)}`,
  category,
  label,
  icon: defaults.icon,
  auxiliary: defaults.auxiliary || 'avere',
  primarySlots: defaults.primarySlots || ['subject', 'object'],
  optionalSlots: defaults.optionalSlots || ['place', 'time', 'reason', 'outcome', 'reliability', 'detail'],
  entityCategories: defaults.entityCategories || [],
  objectSlot: defaults.objectSlot || 'object'
}));

export const SEMANTIC_CATEGORIES = Object.freeze([
  ['note', 'Appunto libero', '✎'], ['npc', 'Personaggi e PNG', '♙'], ['party', 'Party', '⚑'],
  ['place', 'Luoghi e viaggi', '⌖'], ['quest', 'Missioni', '◆'], ['dialogue', 'Dialoghi', '❝'],
  ['clue', 'Indizi e scoperte', '◈'], ['loot', 'Bottino e risorse', '◇'], ['combat', 'Combattimento', '⚔'],
  ['relation', 'Relazioni', '◎'], ['organization', 'Fazioni', '⚜'], ['promise', 'Promesse e accordi', '⌘'],
  ['magic', 'Divinità e magia', '✦'], ['decision', 'Decisioni e piani', '⇄'], ['reminder', 'Promemoria', '◷']
].map(([key, label, icon]) => Object.freeze({ key, label, icon })));

const ACTION_GROUPS = [
  ...group('note', { icon: '✎', primarySlots: ['detail'], optionalSlots: ['place', 'time', 'reliability'] }, ['Annotato', 'Ricordato', 'Registrato']),
  ...group('npc', { icon: '♙', entityCategories: ['characters', 'party'] }, ['Incontrato', 'Conosciuto', 'Ritrovato', 'Parlato con', 'Aiutato', 'Salvato', 'Protetto', 'Seguito', 'Interrogato', 'Minacciato', 'Tradito', 'Ingannato', 'Convinto', 'Assoldato', 'Reclutato', 'Accompagnato', 'Perso di vista', 'Catturato', 'Liberato', 'Sconfitto', 'Ucciso']),
  ...group('party', { icon: '⚑', entityCategories: ['party', 'characters'] }, ['Si è unito', 'Ha lasciato', 'Ci siamo separati', 'Ci siamo riuniti', 'Nominato responsabile', 'Diviso il bottino', 'Perso un compagno', 'Reclutato', 'Affidato un incarico', 'Affidato un oggetto', 'Raggiunto un accordo']),
  ...group('place', { icon: '⌖', auxiliary: 'essere', entityCategories: ['places'], objectSlot: 'destination', primarySlots: ['subject', 'destination'], optionalSlots: ['origin', 'companions', 'time', 'duration', 'reason', 'mission', 'detail'] }, ['Arrivati a', 'Partiti da', 'Diretti verso', 'Attraversato', 'Visitato', 'Esplorato', 'Scoperto', 'Ritornati a', 'Fuggiti da', 'Pernottato presso', 'Accampati presso', 'Entrati in', 'Usciti da', 'Da raggiungere', 'Da evitare']),
  ...group('quest', { icon: '◆', primarySlots: ['subject', 'object'], optionalSlots: ['source', 'beneficiary', 'place', 'deadline', 'outcome', 'reward', 'detail'], entityCategories: ['organizations', 'characters', 'places'] }, ['Ricevuto', 'Assegnato', 'Accettato', 'Rifiutato', 'Iniziato', 'Proseguito', 'Completato', 'Fallito', 'Abbandonato', 'Sospeso', 'Riattivato', 'Scoperto nuovo obiettivo', 'Raggiunto obiettivo', 'Ricevuto ricompensa']),
  ...group('dialogue', { icon: '❝', primarySlots: ['subject', 'interlocutor', 'detail'], optionalSlots: ['source', 'topic', 'request', 'response', 'place', 'reliability', 'consequence'], entityCategories: ['characters', 'party', 'organizations'] }, ['Parlato con', 'Ci ha raccontato', 'Ci ha avvertito', 'Ci ha chiesto', 'Ci ha ordinato', 'Ci ha consigliato', 'Ci ha minacciato', 'Ci ha rivelato', 'Ci ha informato', 'Ci ha mentito', 'Abbiamo confessato', 'Abbiamo negoziato', 'Abbiamo mentito', 'Abbiamo interrogato', 'Abbiamo origliato', 'Abbiamo convinto', 'Abbiamo chiesto informazioni', 'Abbiamo ricevuto una risposta']),
  ...group('clue', { icon: '◈', primarySlots: ['subject', 'object'], optionalSlots: ['source', 'place', 'mission', 'reliability', 'consequence', 'detail'] }, ['Scoperto', 'Trovato', 'Identificato', 'Confermato', 'Smentito', 'Sospettato', 'Collegato', 'Decifrato', 'Investigato', 'Interpretato', 'Rivelato', 'Da approfondire']),
  ...group('loot', { icon: '◇', primarySlots: ['subject', 'object'], optionalSlots: ['source', 'recipient', 'quantity', 'value', 'place', 'mission', 'condition', 'detail'], entityCategories: ['characters', 'organizations'] }, ['Ricevuto', 'Trovato', 'Comprato', 'Venduto', 'Rubato', 'Perso', 'Donato', 'Prestato', 'Restituito', 'Consegnato', 'Scambiato', 'Diviso', 'Recuperato', 'Distrutto', 'Identificato', 'Nascosto', 'Depositato']),
  ...group('combat', { icon: '⚔', primarySlots: ['subject', 'adversary'], optionalSlots: ['participants', 'place', 'reason', 'outcome', 'losses', 'reward', 'consequence', 'detail'], entityCategories: ['characters', 'party', 'organizations'] }, ['Attaccato', 'Aggrediti da', 'Teso un’imboscata', 'Subito un’imboscata', 'Sconfitto', 'Siamo stati sconfitti', 'Ferito', 'Catturato', 'Salvato', 'Difeso', 'Fuggiti', 'Costretto alla resa', 'Risparmiato', 'Protetto', 'Evitato lo scontro']),
  ...group('relation', { icon: '◎', entityCategories: ['characters', 'party', 'organizations'] }, ['Diventato alleato', 'Diventato ostile', 'Guadagnato fiducia', 'Perso fiducia', 'Creato rivalità', 'Riconciliato', 'Contratto un debito', 'Estinto un debito', 'Ottenuto un favore', 'Fatto un favore', 'Dichiarato nemico', 'Scoperto tradimento', 'Cambiato atteggiamento', 'Migliorato rapporto', 'Peggiorato rapporto']),
  ...group('organization', { icon: '⚜', entityCategories: ['organizations'] }, ['Scoperto', 'Incontrato membri', 'Entrati a far parte', 'Abbandonato', 'Collaborato', 'Ostacolato', 'Stipulato alleanza', 'Entrati in conflitto', 'Scoperto affiliazione', 'Ottenuto reputazione', 'Perso reputazione', 'Infiltrato', 'Ricevuto incarico']),
  ...group('promise', { icon: '⌘', primarySlots: ['subject', 'object'], optionalSlots: ['recipient', 'condition', 'counterpart', 'deadline', 'place', 'detail'] }, ['Promesso', 'Accettato accordo', 'Rifiutato accordo', 'Stipulato patto', 'Mantenuto promessa', 'Infranto promessa', 'Ricevuto incarico', 'Garantito protezione', 'Accettato condizioni', 'Rinegoziato accordo']),
  ...group('magic', { icon: '✦', entityCategories: ['deities', 'organizations', 'places'] }, ['Pregato', 'Invocato', 'Ricevuto benedizione', 'Ricevuto maledizione', 'Avuto una visione', 'Interpretato profezia', 'Compiuto rituale', 'Visitato tempio', 'Ricevuto segno divino', 'Scoperto culto', 'Spezzato maledizione']),
  ...group('decision', { icon: '⇄', primarySlots: ['subject', 'detail'], optionalSlots: ['objective', 'destination', 'reason', 'time', 'consequence'] }, ['Deciso di', 'Pianificato', 'Rinunciato a', 'Votato', 'Cambiato strategia', 'Rimandato', 'Organizzato', 'Preparato', 'Scelto destinazione', 'Deciso di investigare', 'Deciso di aspettare']),
  ...group('reminder', { icon: '◷', primarySlots: ['detail'], optionalSlots: ['object', 'recipient', 'destination', 'deadline', 'mission'], auxiliary: 'none' }, ['Ricordarsi di', 'Verificare', 'Chiedere a', 'Tornare da', 'Visitare', 'Recuperare', 'Consegnare', 'Parlare con', 'Investigare', 'Controllare', 'Preparare', 'Evitare'])
];

export const ACTION_REGISTRY = Object.freeze(ACTION_GROUPS.map(Object.freeze));

export const SLOT_REGISTRY = Object.freeze({
  subject: slot('Chi compie l’azione?', 'entity-multi', ['party', 'characters', 'organizations'], true),
  object: slot('Che cosa?', 'hybrid', [], true), destination: slot('Destinazione', 'hybrid', ['places'], true),
  origin: slot('Provenienza', 'hybrid', ['places']), place: slot('Luogo', 'hybrid', ['places']),
  participants: slot('Presenti', 'entity-multi', ['party', 'characters', 'organizations']), companions: slot('Compagni', 'entity-multi', ['party', 'characters']),
  interlocutor: slot('Con chi?', 'hybrid', ['characters', 'party', 'organizations'], true), source: slot('Fonte / da chi?', 'hybrid', ['characters', 'organizations']),
  recipient: slot('Destinatario', 'hybrid', ['characters', 'party', 'organizations']), beneficiary: slot('Beneficiario', 'hybrid', ['characters', 'party']),
  adversary: slot('Contro chi?', 'hybrid', ['characters', 'organizations'], true), mission: slot('Missione associata', 'text'),
  quantity: slot('Quantità', 'quantity'), value: slot('Valore', 'quantity'), reward: slot('Ricompensa', 'text'),
  time: slot('Quando?', 'choice', [], false, ['Adesso', 'Stamattina', 'Oggi', 'Ieri', 'Domani', 'Durante la sessione', 'In precedenza']),
  duration: slot('Durata', 'text'), deadline: slot('Scadenza', 'text'), reason: slot('Motivazione', 'text'), objective: slot('Obiettivo', 'text'),
  outcome: slot('Esito', 'choice', [], false, ['Positivo', 'Parziale', 'Negativo', 'Incerto']), consequence: slot('Conseguenza', 'text'),
  condition: slot('Condizione', 'text'), counterpart: slot('Contropartita', 'text'), topic: slot('Argomento', 'text'), request: slot('Richiesta', 'text'), response: slot('Risposta', 'text'),
  losses: slot('Perdite o feriti', 'text'), detail: slot('Testo aggiuntivo', 'text'),
  reliability: slot('Attendibilità', 'choice', [], false, ['Fatto confermato', 'Informazione riferita', 'Voce', 'Sospetto', 'Ipotesi', 'Da verificare'])
});

export const CONNECTOR_REGISTRY = Object.freeze(['E', 'E poi', 'Inoltre', 'Ma', 'Perché', 'Per poter', 'In cambio di', 'A condizione che', 'Di conseguenza', 'Prima di', 'Dopo aver', 'Mentre', 'Che ci ha', 'Secondo quanto riferito da', 'Con lo scopo di', 'Senza che']);

export function createSemanticSegment(actionId = ACTION_REGISTRY[0].id, connector = 'E poi') {
  return { id: `segment:${globalThis.crypto?.randomUUID?.() || Date.now()}`, actionId, connector, slots: { subject: [{ type: 'preset', id: 'party', name: 'Il party' }] } };
}

export function actionById(id) { return ACTION_REGISTRY.find((entry) => entry.id === id) || ACTION_REGISTRY[0]; }
export function actionsForCategory(category, usage = {}) {
  return ACTION_REGISTRY.filter((entry) => entry.category === category)
    .sort((a, b) => Number(usage[b.id] || 0) - Number(usage[a.id] || 0) || a.label.localeCompare(b.label, 'it'));
}

export function entitySuggestions(entities = [], slotKey, selected = []) {
  const allowed = SLOT_REGISTRY[slotKey]?.entityCategories || [];
  const selectedIds = new Set(selected.map((entry) => entry.id));
  return entities.filter((entry) => !entry.is_archived && (!allowed.length || allowed.includes(entry.category)))
    .sort((a, b) => Number(selectedIds.has(b.local_id)) - Number(selectedIds.has(a.local_id)) || Number(b.is_favorite) - Number(a.is_favorite) || Number(b.attributes?.usage_count || 0) - Number(a.attributes?.usage_count || 0) || String(a.name).localeCompare(String(b.name), 'it'));
}

export function renderSemanticJournal(segments = [], { customText = '' } = {}) {
  const generated = segments.map((segment, index) => {
    const text = renderSegment(segment);
    if (!text) return '';
    return index ? `${segment.connector || 'E poi'} ${lowerFirst(text)}` : text;
  }).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  return { generatedText: ensureSentence(generated), finalText: String(customText || '').trim() || ensureSentence(generated) };
}

export function semanticEntityReferences(segments = []) {
  const unique = new Map();
  segments.forEach((segment) => Object.values(segment.slots || {}).flat().forEach((value) => {
    if (value?.type !== 'entity') return;
    unique.set(value.id, { local_id: value.id, remote_id: value.remote_id || null, name: value.name, category: value.category, role: value.role || null, subtype: value.subtype || null });
  }));
  return [...unique.values()];
}

function renderSegment(segment) {
  const action = actionById(segment.actionId);
  const slots = segment.slots || {};
  const subject = values(slots.subject);
  const subjectText = subject.length ? formatList(subject.map((entry) => entry.name)) : 'Il party';
  const isParty = subject.some((entry) => entry.id === 'party') || !subject.length;
  const singular = subject.length === 1 && !isParty;
  const auxiliary = action.auxiliary === 'none' ? '' : action.auxiliary === 'essere'
    ? (isParty ? 'Siamo' : singular ? 'è' : 'sono')
    : (isParty ? 'Abbiamo' : singular ? 'ha' : 'hanno');
  const explicitSubject = isParty ? '' : `${subjectText} `;
  const verb = action.label.toLocaleLowerCase('it');
  const object = slotText(slots[action.objectSlot]) || primaryRemainder(action, slots);
  const selfContained = /^(abbiamo|siamo|ci siamo|siamo stati)\b/iu.test(action.label);
  const subjectContained = /^(si è|ha)\b/iu.test(action.label);
  let sentence = action.auxiliary === 'none'
    ? `${action.label} ${object}`
    : selfContained
      ? `${action.label} ${object}`
      : subjectContained
        ? `${isParty ? subjectText : explicitSubject.trim()} ${verb} ${object}`
        : `${explicitSubject}${/^aggrediti da$/iu.test(action.label) && isParty ? 'Siamo stati' : auxiliary} ${verb} ${object}`;
  sentence += renderSecondarySlots(action, slots);
  const reliability = slotText(slots.reliability);
  if (reliability === 'Sospetto' || reliability === 'Ipotesi') sentence = `Sospettiamo che ${lowerFirst(sentence)}`;
  if (reliability === 'Informazione riferita' || reliability === 'Voce') sentence = `Secondo quanto riferito, ${lowerFirst(sentence)}`;
  return stripPunctuation(sentence.trim());
}

function primaryRemainder(action, slots) {
  const values = action.primarySlots.filter((key) => !['subject', action.objectSlot, 'detail'].includes(key)).map((key) => slotText(slots[key])).filter(Boolean);
  const detail = action.primarySlots.includes('detail') ? slotText(slots.detail) : '';
  return [values.join(' '), detail ? `${values.length ? ': ' : ''}${detail}` : ''].join('').trim();
}
function renderSecondarySlots(action, slots) {
  const primary = new Set(action.primarySlots);
  const append = (key, prefix, transform = (value) => value) => {
    if (primary.has(key)) return '';
    const value = slotText(slots[key]);
    return value ? `${prefix}${transform(value)}` : '';
  };
  return [
    append('origin', ' da '), append('destination', ' verso '), append('place', ' presso '),
    append('participants', ' con '), append('companions', ' insieme a '), append('interlocutor', ' con '),
    append('source', ' da '), append('recipient', ' a '), append('beneficiary', ' per '), append('adversary', ' contro '),
    append('quantity', ' (' , (value) => `${value})`), append('value', ', per un valore di '), append('reward', ', con ricompensa '),
    append('mission', ', per la missione '), append('duration', ' per '), append('deadline', ' entro '),
    append('reason', ' per '), append('objective', ' con l’obiettivo di '), append('outcome', ', con esito '),
    append('consequence', '; di conseguenza '), append('condition', ' a condizione che '), append('counterpart', ' in cambio di '),
    append('topic', ' riguardo '), append('request', ', chiedendo '), append('response', ', ottenendo '), append('losses', ', con perdite: '),
    append('time', ' ', timePhrase), append('detail', ': ')
  ].join('');
}
function slot(label, type, entityCategories = [], required = false, choices = []) { return Object.freeze({ label, type, entityCategories, required, choices }); }
function values(value) { return Array.isArray(value) ? value.filter(Boolean) : value ? [value] : []; }
function slotText(value) { return formatList(values(value).map((entry) => typeof entry === 'string' ? entry : entry.name || entry.value).filter(Boolean)); }
function formatList(items) { return items.length < 2 ? items[0] || '' : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`; }
function timePhrase(value) { return ({ Adesso: 'adesso', Stamattina: 'stamattina', Oggi: 'oggi', Ieri: 'ieri', Domani: 'domani', 'Durante la sessione': 'durante questa sessione', 'In precedenza': 'in precedenza' })[value] || value; }
function ensureSentence(value) { const text = stripPunctuation(value); return text ? `${text}.` : ''; }
function stripPunctuation(value) { return String(value || '').trim().replace(/[.!?;:,]+$/u, ''); }
function lowerFirst(value) { return value ? value[0].toLocaleLowerCase('it') + value.slice(1) : ''; }
function slug(value) { return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
