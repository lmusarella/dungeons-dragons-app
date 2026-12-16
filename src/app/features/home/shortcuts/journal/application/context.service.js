import { createLocalId } from '../domain/journal.model.js';
import {
  canEditContext,
  contextRoleFor,
  normalizeContext,
  normalizeContextEntity
} from '../domain/context.model.js';
import { contextRepository } from '../services/context.repository.js';
import { journalLocalRepository } from '../services/journal.local.repository.js';

const onlineNow = () => typeof navigator === 'undefined' || navigator.onLine !== false;
const associationKey = (characterId) => `character-context:${characterId}`;

function collapseAccidentalContextDuplicates(contexts, preferredLocalId = null) {
  const groups = new Map();
  contexts.forEach((context) => {
    const signature = [context.owner_user_id, context.name, context.description, context.campaign_name, context.dungeon_master_name]
      .map((value) => String(value || '').trim().toLocaleLowerCase('it')).join('|');
    const current = groups.get(signature);
    if (!current) {
      groups.set(signature, context);
      return;
    }
    const currentTime = new Date(current.created_at || 0).getTime();
    const candidateTime = new Date(context.created_at || 0).getTime();
    const looksAccidental = Boolean(current.created_at && context.created_at)
      && Number.isFinite(currentTime) && Number.isFinite(candidateTime)
      && Math.abs(candidateTime - currentTime) <= 15000;
    if (!looksAccidental) {
      groups.set(`${signature}|${context.local_id}`, context);
      return;
    }
    if (context.local_id === preferredLocalId) groups.set(signature, context);
  });
  return [...groups.values()];
}

const contextPayload = (context) => ({
  owner_user_id: context.owner_user_id,
  client_id: context.local_id,
  name: context.name,
  description: context.description || null,
  campaign_name: context.campaign_name || null,
  dungeon_master_name: context.dungeon_master_name || null,
  cover_image_url: context.cover_image_url || null,
  is_archived: Boolean(context.is_archived)
});

const entityPayload = (entity, context, userId) => ({
  context_id: context.remote_id,
  client_id: entity.local_id,
  category: entity.category,
  name: entity.name,
  nickname: entity.nickname || null,
  subtype: entity.subtype || null,
  species: entity.species || null,
  role: entity.role || null,
  description: entity.description || null,
  portrait_url: entity.portrait_url || null,
  linked_character_id: entity.linked_character_id || null,
  parent_entity_id: entity.parent_entity_id || null,
  attributes: entity.attributes || {},
  is_favorite: Boolean(entity.is_favorite),
  is_archived: Boolean(entity.is_archived),
  created_by: entity.created_by || userId,
  updated_by: userId,
  version: Number(entity.version) || 1
});

export async function syncContextOutbox(userId) {
  const operations = await journalLocalRepository.listContextOutbox();
  if (!onlineNow()) return { synced: 0, pending: operations.length };
  let synced = 0;
  for (const operation of operations) {
    try {
      if (operation.entity === 'context') {
        const context = await journalLocalRepository.getContext(operation.local_id);
        if (context) {
          const saved = context.remote_id
            ? await contextRepository.updateContext(context.remote_id, contextPayload(context))
            : await contextRepository.createContext(contextPayload(context));
          await journalLocalRepository.putContext(normalizeContext({ ...context, ...saved, local_id: context.local_id, remote_id: saved.id, role: 'owner', sync_state: 'synced' }, userId));
        }
      } else if (operation.entity === 'context-entity') {
        const entity = await journalLocalRepository.getContextEntity(operation.local_id);
        const context = entity && await journalLocalRepository.getContext(entity.context_local_id);
        if (entity && context?.remote_id) {
          const nextVersion = entity.remote_id ? Number(entity.version || 1) + 1 : Number(entity.version || 1);
          const payload = entityPayload({ ...entity, version: nextVersion }, context, userId);
          const saved = entity.remote_id
            ? await contextRepository.updateEntity(entity.remote_id, payload)
            : await contextRepository.createEntity(payload);
          await journalLocalRepository.putContextEntity(normalizeContextEntity({ ...entity, ...saved, local_id: entity.local_id, remote_id: saved.id, sync_state: 'synced' }));
        } else if (entity) {
          continue;
        }
      } else if (operation.entity === 'context-relation') {
        const relations = await journalLocalRepository.listContextRelations(operation.context_local_id);
        const relation = relations.find((entry) => entry.local_id === operation.local_id);
        const context = relation && await journalLocalRepository.getContext(relation.context_local_id);
        const source = relation && await journalLocalRepository.getContextEntity(relation.source_local_id);
        const target = relation && await journalLocalRepository.getContextEntity(relation.target_local_id);
        if (!relation || !context?.remote_id || !source?.remote_id || !target?.remote_id) continue;
        const saved = await contextRepository.createRelation({
          context_id: context.remote_id,
          source_entity_id: source.remote_id,
          target_entity_id: target.remote_id,
          relation_type: relation.relation_type || 'related',
          metadata: relation.metadata || {},
          created_by: userId
        });
        await journalLocalRepository.putContextRelation({ ...relation, ...saved, remote_id: saved.id, sync_state: 'synced' });
      }
      await journalLocalRepository.removeContextOutbox(operation.id);
      synced += 1;
    } catch (error) {
      // L'operazione resta nella outbox; un conflitto di versione non sovrascrive silenziosamente il remoto.
    }
  }
  return { synced, pending: operations.length - synced };
}

async function hydrateRemoteContexts(userId) {
  const remoteContexts = await contextRepository.listContexts();
  const localContexts = await journalLocalRepository.listContexts(userId);
  const byRemoteId = new Map(localContexts.filter((entry) => entry.remote_id).map((entry) => [String(entry.remote_id), entry]));
  for (const remote of remoteContexts) {
    const previous = byRemoteId.get(String(remote.id));
    const localId = remote.client_id || previous?.local_id || `remote-context:${remote.id}`;
    const members = await contextRepository.listMembers(remote.id);
    const role = contextRoleFor(remote, userId, members);
    await journalLocalRepository.putContext(normalizeContext({ ...remote, local_id: localId, remote_id: remote.id, role, sync_state: 'synced' }, userId));
    await journalLocalRepository.putContextMembers(members.map((member) => ({ ...member, context_local_id: localId })));
    const [entities, relations] = await Promise.all([
      contextRepository.listEntities(remote.id),
      contextRepository.listRelations(remote.id)
    ]);
    const localEntities = await journalLocalRepository.listContextEntities(localId);
    const entityByRemote = new Map(localEntities.filter((entry) => entry.remote_id).map((entry) => [String(entry.remote_id), entry]));
    const normalizedEntities = entities.map((entity) => normalizeContextEntity({
      ...entity,
      local_id: entity.client_id || entityByRemote.get(String(entity.id))?.local_id || `remote-entity:${entity.id}`,
      remote_id: entity.id,
      context_local_id: localId,
      sync_state: 'synced'
    }));
    await journalLocalRepository.putContextEntities(normalizedEntities);
    const entityLocalByRemote = new Map(normalizedEntities.map((entity) => [String(entity.remote_id), entity.local_id]));
    await journalLocalRepository.putContextRelations(relations.map((relation) => ({
      ...relation,
      local_id: relation.id,
      remote_id: relation.id,
      context_local_id: localId,
      source_local_id: entityLocalByRemote.get(String(relation.source_entity_id)),
      target_local_id: entityLocalByRemote.get(String(relation.target_entity_id)),
      sync_state: 'synced'
    })));
  }
  return journalLocalRepository.listContexts(userId);
}

export async function loadContextWorkspace(character, { online = onlineNow(), userId = character.user_id } = {}) {
  let contexts = [];
  if (online) {
    await syncContextOutbox(userId);
    try { contexts = await hydrateRemoteContexts(userId); } catch (error) { contexts = await journalLocalRepository.listContexts(userId); }
  } else {
    contexts = await journalLocalRepository.listContexts(userId);
  }

  let associatedLocalId = (await journalLocalRepository.getMeta(associationKey(character.id)))?.value || null;
  contexts = collapseAccidentalContextDuplicates(contexts, associatedLocalId);
  let active = contexts.find((entry) => entry.local_id === associatedLocalId)
    || contexts.find((entry) => String(entry.remote_id) === String(character.context_id || ''));

  if (online && active?.remote_id && String(character.context_id || '') !== String(active.remote_id)) {
    try { await contextRepository.setCharacterContext(character.id, active.remote_id); } catch (error) { /* riprova al prossimo accesso */ }
  }

  const entities = active ? await journalLocalRepository.listContextEntities(active.local_id) : [];
  const members = active ? await journalLocalRepository.listContextMembers(active.local_id) : [];
  const relations = active ? await journalLocalRepository.listContextRelations(active.local_id) : [];
  return { contexts, active, entities, members, relations, canEdit: canEditContext(active?.role), pendingCount: (await journalLocalRepository.listContextOutbox()).length };
}

export async function saveContext(context, userId) {
  const normalized = normalizeContext({ ...context, updated_at: new Date().toISOString(), sync_state: 'pending' }, userId);
  await journalLocalRepository.putContext(normalized);
  await journalLocalRepository.enqueueContext({ entity: 'context', local_id: normalized.local_id, operation: normalized.remote_id ? 'update' : 'create' });
  if (onlineNow()) await syncContextOutbox(userId);
  return journalLocalRepository.getContext(normalized.local_id);
}

export async function saveContextEntity(entity, context, userId) {
  const normalized = normalizeContextEntity({
    ...entity,
    context_local_id: context.local_id,
    context_id: context.remote_id || null,
    created_by: entity.created_by || userId,
    updated_by: userId,
    updated_at: new Date().toISOString(),
    sync_state: 'pending'
  });
  await journalLocalRepository.putContextEntity(normalized);
  await journalLocalRepository.enqueueContext({ entity: 'context-entity', local_id: normalized.local_id, operation: normalized.remote_id ? 'update' : 'create' });
  if (onlineNow()) await syncContextOutbox(userId);
  return journalLocalRepository.getContextEntity(normalized.local_id);
}

export async function associateContext(character, context) {
  await journalLocalRepository.putMeta(associationKey(character.id), context?.local_id || null);
  await journalLocalRepository.putMeta(`character-context-configured:${character.id}`, true);
  if (onlineNow()) {
    try { await contextRepository.setCharacterContext(character.id, context?.remote_id || null); } catch (error) { /* associazione locale conservata */ }
  }
}

export async function recordContextEntityUse(entities = []) {
  const now = new Date().toISOString();
  const updated = [];
  for (const entity of entities) {
    const next = normalizeContextEntity({
      ...entity,
      attributes: {
        ...(entity.attributes || {}),
        last_used_at: now,
        usage_count: Number(entity.attributes?.usage_count || 0) + 1
      }
    });
    await journalLocalRepository.putContextEntity(next);
    updated.push(next);
  }
  return updated;
}

export async function saveContextRelation({ context, source, target, relationType = 'related', userId }) {
  const existing = (await journalLocalRepository.listContextRelations(context.local_id)).find((entry) =>
    entry.source_local_id === source.local_id && entry.target_local_id === target.local_id && entry.relation_type === relationType);
  const relation = {
    ...existing,
    local_id: existing?.local_id || createLocalId('context-relation'),
    remote_id: existing?.remote_id || null,
    context_local_id: context.local_id,
    source_local_id: source.local_id,
    target_local_id: target.local_id,
    source_entity_id: source.remote_id || null,
    target_entity_id: target.remote_id || null,
    relation_type: relationType,
    metadata: existing?.metadata || {},
    created_by: userId,
    sync_state: 'pending'
  };
  await journalLocalRepository.putContextRelation(relation);
  await journalLocalRepository.enqueueContext({ entity: 'context-relation', local_id: relation.local_id, context_local_id: context.local_id, operation: existing ? 'update' : 'create' });
  if (onlineNow()) await syncContextOutbox(userId);
  return relation;
}

export async function deleteContext(context, character) {
  if (onlineNow() && context.remote_id) await contextRepository.deleteContext(context.remote_id);
  await journalLocalRepository.removeContext(context.local_id);
  await journalLocalRepository.putMeta(associationKey(character.id), null);
  await journalLocalRepository.putMeta(`character-context-configured:${character.id}`, true);
  if (onlineNow()) {
    try { await contextRepository.setCharacterContext(character.id, null); } catch (error) { /* già disassociato dalla FK on delete */ }
  }
}
