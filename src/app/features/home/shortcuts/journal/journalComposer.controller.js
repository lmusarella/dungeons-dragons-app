import { openFormModal } from '../../../../shared/ui/components.js';
import { escapeHtml } from '../../../../shared/utils/html.js';
import { buildTemplateEvent } from './domain/journal.model.js';
import {
  ACTION_REGISTRY,
  CONNECTOR_REGISTRY,
  SEMANTIC_CATEGORIES,
  SLOT_REGISTRY,
  actionById,
  actionsForCategory,
  createSemanticSegment,
  entitySuggestions,
  renderSemanticJournal,
  semanticEntityReferences
} from './domain/journalSemantic.model.js';

export async function openJournalComposer({ character, session, contextWorkspace = {}, onCreateEntity = null }) {
  contextWorkspace.entities ||= [];
  const usage = readUsage();
  const state = {
    category: 'npc',
    segments: [createSemanticSegment(actionsForCategory('npc', usage)[0]?.id)],
    activeIndex: 0,
    optionalSlots: {},
    customText: '',
    history: []
  };
  const content = document.createElement('div');
  content.className = 'journal-semantic-composer';

  const activeSegment = () => state.segments[state.activeIndex];
  const remember = () => {
    state.history.push(JSON.stringify({ category: state.category, segments: state.segments, activeIndex: state.activeIndex, optionalSlots: state.optionalSlots, customText: state.customText }));
    if (state.history.length > 30) state.history.shift();
  };
  const restore = () => {
    const snapshot = state.history.pop();
    if (!snapshot) return;
    Object.assign(state, JSON.parse(snapshot));
    render();
  };
  const preview = () => renderSemanticJournal(state.segments, { customText: state.customText });
  const canSave = () => state.segments.some((segment) => {
    const action = actionById(segment.actionId);
    return action.primarySlots.some((key) => key !== 'subject' && slotHasValue(segment.slots[key]));
  });
  const updateFooter = () => {
    const modal = content.closest('[data-form-modal]');
    const submit = modal?.querySelector('[data-form-submit]');
    if (submit) submit.disabled = !canSave();
    const undo = modal?.querySelector('[data-semantic-undo]');
    if (undo) undo.disabled = !state.history.length;
  };
  const render = () => {
    const segment = activeSegment();
    const action = actionById(segment.actionId);
    const semanticPreview = preview();
    content.innerHTML = `${topMarkup(semanticPreview, contextWorkspace.active, state)}<div class="journal-semantic-layout"><nav class="journal-semantic-categories" aria-label="Categorie">${SEMANTIC_CATEGORIES.map((category) => `<button type="button" class="${category.key === state.category ? 'is-selected' : ''}" data-semantic-category="${category.key}"><i aria-hidden="true">${category.icon}</i><span>${escapeHtml(category.label)}</span></button>`).join('')}</nav><main class="journal-semantic-main"><section class="journal-semantic-actions"><header><small>Azione</small><strong>Che cosa è successo?</strong></header><div>${actionsForCategory(state.category, usage).map((entry) => `<button type="button" class="ui-choice-chip ${entry.id === action.id ? 'is-selected' : ''}" data-semantic-action="${escapeHtml(entry.id)}">${escapeHtml(entry.label)}</button>`).join('')}</div></section><section class="journal-semantic-slots">${action.primarySlots.map((key) => slotMarkup(key, segment, contextWorkspace, true)).join('')}</section></main><aside class="journal-semantic-optional"><header><small>Dettagli facoltativi</small><strong>Arricchisci l’evento</strong></header><div class="journal-semantic-optional__chips">${action.optionalSlots.map((key) => `<button type="button" class="ui-choice-chip ${state.optionalSlots[segment.id]?.includes(key) ? 'is-selected' : ''}" data-semantic-optional="${key}">＋ ${escapeHtml(SLOT_REGISTRY[key]?.label || key)}</button>`).join('')}</div><div class="journal-semantic-optional__fields">${(state.optionalSlots[segment.id] || []).map((key) => slotMarkup(key, segment, contextWorkspace, false)).join('')}</div></aside></div>`;
    updateFooter();
  };

  const onClick = async (event) => {
    const category = event.target.closest('[data-semantic-category]');
    if (category) {
      remember(); state.category = category.dataset.semanticCategory;
      activeSegment().actionId = actionsForCategory(state.category, usage)[0]?.id || ACTION_REGISTRY[0].id;
      render(); return;
    }
    const action = event.target.closest('[data-semantic-action]');
    if (action) { remember(); activeSegment().actionId = action.dataset.semanticAction; render(); return; }
    const optional = event.target.closest('[data-semantic-optional]');
    if (optional) {
      remember(); const id = activeSegment().id; const current = state.optionalSlots[id] || []; const key = optional.dataset.semanticOptional;
      state.optionalSlots[id] = current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]; render(); return;
    }
    const value = event.target.closest('[data-semantic-value]');
    if (value) {
      remember(); toggleSlotValue(activeSegment(), value.dataset.semanticSlot, JSON.parse(decodeURIComponent(value.dataset.semanticValue)), value.dataset.semanticMulti === 'true'); render(); return;
    }
    const segmentButton = event.target.closest('[data-semantic-segment]');
    if (segmentButton) { state.activeIndex = Number(segmentButton.dataset.semanticSegment); state.category = actionById(activeSegment().actionId).category; render(); return; }
    const remove = event.target.closest('[data-semantic-remove-segment]');
    if (remove && state.segments.length > 1) { remember(); state.segments.splice(Number(remove.dataset.semanticRemoveSegment), 1); state.activeIndex = Math.max(0, state.segments.length - 1); render(); return; }
    const duplicate = event.target.closest('[data-semantic-duplicate-segment]');
    if (duplicate) { remember(); const source = state.segments[Number(duplicate.dataset.semanticDuplicateSegment)]; state.segments.push({ ...structuredClone(source), id: createSemanticSegment().id }); state.activeIndex = state.segments.length - 1; render(); return; }
    const create = event.target.closest('[data-semantic-create-entity]');
    if (create && onCreateEntity) {
      const saved = await onCreateEntity(create.dataset.semanticCreateEntity);
      if (saved) { contextWorkspace.entities.push(saved); toggleSlotValue(activeSegment(), create.dataset.semanticSlot, entityValue(saved), false); render(); }
    }
  };
  const onInput = (event) => {
    if (event.target.matches('[data-semantic-custom]')) { state.customText = event.target.value; content.querySelector('[data-semantic-preview-text]').textContent = preview().finalText || 'Scegli un’azione e almeno un’informazione.'; updateFooter(); return; }
    if (!event.target.matches('[data-semantic-input]')) return;
    const key = event.target.dataset.semanticInput;
    activeSegment().slots[key] = event.target.value ? [{ type: 'text', name: event.target.value }] : [];
    content.querySelector('[data-semantic-preview-text]').textContent = preview().finalText || 'Scegli un’azione e almeno un’informazione.';
    updateFooter();
  };
  const onFocus = (event) => {
    if (event.target.matches('[data-semantic-input], [data-semantic-custom]')) remember();
  };
  const onChange = (event) => {
    if (event.target.matches('[data-semantic-manual]')) {
      remember();
      state.customText = event.target.checked ? preview().generatedText : '';
      render();
      return;
    }
    if (!event.target.matches('[data-semantic-connector]')) return;
    remember(); activeSegment().connector = event.target.value; render();
  };

  render();
  const formData = await openFormModal({
    title: 'Annotazione guidata', submitLabel: 'Salva appunto', content,
    cardClass: 'modal-card--wide modal-card--shortcut-size modal-card--journal-semantic', showCloseButton: true,
    onOpen: ({ modal }) => {
      const actions = modal.querySelector('.modal-actions');
      const center = document.createElement('div'); center.className = 'modal-actions__center journal-semantic-footer';
      center.innerHTML = '<button class="cb__ghost" type="button" data-semantic-undo>↶ Annulla ultima</button><button class="cb__ghost" type="button" data-semantic-add>＋ Aggiungi evento</button>';
      actions?.classList.add('modal-actions--with-center'); actions?.insertBefore(center, actions.querySelector('.modal-actions__right'));
      const add = () => { remember(); const next = createSemanticSegment(actionById(activeSegment().actionId).id); state.segments.push(next); state.activeIndex = state.segments.length - 1; render(); };
      center.querySelector('[data-semantic-undo]').addEventListener('click', restore);
      center.querySelector('[data-semantic-add]').addEventListener('click', add);
      content.addEventListener('click', onClick); content.addEventListener('input', onInput); content.addEventListener('change', onChange); content.addEventListener('focusin', onFocus); updateFooter();
      return () => { content.removeEventListener('click', onClick); content.removeEventListener('input', onInput); content.removeEventListener('change', onChange); content.removeEventListener('focusin', onFocus); center.remove(); actions?.classList.remove('modal-actions--with-center'); };
    }
  });
  if (!formData || !canSave()) return null;
  const rendered = preview();
  const references = semanticEntityReferences(state.segments);
  const entities = contextWorkspace.entities.filter((entry) => references.some((reference) => reference.local_id === entry.local_id));
  const firstAction = actionById(state.segments[0].actionId);
  const template = { local_id: `semantic:${firstAction.id}`, key: firstAction.id, label: firstAction.label, category: firstAction.category, sentence: rendered.finalText, builtin: true };
  incrementUsage(state.segments.map((segment) => segment.actionId));
  return {
    template,
    entities,
    event: buildTemplateEvent({ template, character, session, context: contextWorkspace.active, entities, semantic: { version: 1, actions: state.segments, generated_text: rendered.generatedText, custom_text: state.customText || null, entity_references: references } })
  };
}

function topMarkup(preview, context, state) {
  return `<section class="journal-semantic-preview"><header><span><small>Contesto</small><strong>${escapeHtml(context?.name || 'Nessun contesto associato')}</strong></span><label class="ui-choice-chip"><input type="checkbox" data-semantic-manual ${state.customText ? 'checked' : ''}><span>Correggi testo</span></label></header><p data-semantic-preview-text>${escapeHtml(preview.finalText || 'Scegli un’azione e almeno un’informazione.')}</p>${state.customText ? `<textarea class="ui-control ui-textarea" rows="2" data-semantic-custom aria-label="Testo personalizzato">${escapeHtml(state.customText)}</textarea>` : ''}<div class="journal-semantic-segments">${state.segments.map((segment, index) => `<button type="button" class="${index === state.activeIndex ? 'is-selected' : ''}" data-semantic-segment="${index}"><b>${index + 1}</b><span>${escapeHtml(actionById(segment.actionId).label)}</span></button>${state.segments.length > 1 ? `<button type="button" class="icon-button" data-semantic-duplicate-segment="${index}" aria-label="Duplica">⧉</button><button type="button" class="icon-button icon-button--danger" data-semantic-remove-segment="${index}" aria-label="Elimina">×</button>` : ''}`).join('')}</div>${state.activeIndex ? `<label class="journal-semantic-connector"><span>Connettore</span><select class="ui-control ui-select" data-semantic-connector>${CONNECTOR_REGISTRY.map((entry) => `<option ${entry === state.segments[state.activeIndex].connector ? 'selected' : ''}>${escapeHtml(entry)}</option>`).join('')}</select></label>` : ''}</section>`;
}

function slotMarkup(key, segment, workspace, primary) {
  const slot = SLOT_REGISTRY[key]; if (!slot) return '';
  const selected = segment.slots[key] || [];
  const choices = slot.type === 'choice' ? slot.choices.map((name) => ({ type: 'choice', id: name, name })) : [];
  const presets = key === 'subject' ? [{ type: 'preset', id: 'me', name: 'Io' }, { type: 'preset', id: 'party', name: 'Il party' }] : [];
  const entities = ['entity-multi', 'hybrid'].includes(slot.type) ? entitySuggestions(workspace.entities, key, selected).slice(0, 10).map(entityValue) : [];
  const values = [...presets, ...choices, ...entities];
  const multi = slot.type === 'entity-multi';
  return `<article class="journal-semantic-slot ${primary ? 'is-primary' : ''}"><header><strong>${escapeHtml(slot.label)}</strong>${slot.required ? '<small>Necessario</small>' : ''}</header>${values.length ? `<div class="journal-semantic-slot__choices">${values.map((value) => `<button type="button" class="ui-choice-chip ${selected.some((entry) => entry.id === value.id) ? 'is-selected' : ''}" data-semantic-slot="${key}" data-semantic-multi="${multi}" data-semantic-value="${encodeURIComponent(JSON.stringify(value))}">${escapeHtml(value.name)}</button>`).join('')}</div>` : ''}${['text', 'hybrid'].includes(slot.type) ? `<input class="ui-control" data-semantic-input="${key}" value="${escapeHtml(selected.find((entry) => entry.type === 'text')?.name || '')}" placeholder="Inserisci testo libero">` : ''}${slot.type === 'quantity' ? `<div class="journal-semantic-numpad">${[1, 5, 10, 25, 50, 100, 250, 500, 1000].map((number) => `<button type="button" data-semantic-slot="${key}" data-semantic-multi="false" data-semantic-value="${encodeURIComponent(JSON.stringify({ type: 'number', id: String(number), name: String(number) }))}">${number}</button>`).join('')}<input class="ui-control" type="number" inputmode="numeric" data-semantic-input="${key}" value="${escapeHtml(selected[0]?.name || '')}" placeholder="Altro"></div>` : ''}${workspace.canEdit && slot.entityCategories?.length ? `<button class="journal-semantic-create" type="button" data-semantic-create-entity="${slot.entityCategories[0]}" data-semantic-slot="${key}">＋ Crea rapidamente</button>` : ''}</article>`;
}

function toggleSlotValue(segment, key, value, multi) { const current = segment.slots[key] || []; segment.slots[key] = current.some((entry) => entry.id === value.id) ? current.filter((entry) => entry.id !== value.id) : multi ? [...current.filter((entry) => entry.type !== 'text'), value] : [value]; }
function entityValue(entity) { return { type: 'entity', id: entity.local_id, remote_id: entity.remote_id || null, name: entity.name, category: entity.category, role: entity.role || null, subtype: entity.subtype || null }; }
function slotHasValue(value) { return Array.isArray(value) ? value.some((entry) => String(entry?.name || '').trim()) : Boolean(value); }
function readUsage() { try { return JSON.parse(localStorage.getItem('journal-semantic-action-usage') || '{}'); } catch { return {}; } }
function incrementUsage(ids) { const usage = readUsage(); ids.forEach((id) => { usage[id] = Number(usage[id] || 0) + 1; }); try { localStorage.setItem('journal-semantic-action-usage', JSON.stringify(usage)); } catch {} }
