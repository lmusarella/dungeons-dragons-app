import { CATALOG_GROUPS, FIELD_META, PAGE_SIZE, RULES_VERSIONS } from './dndCatalog.constants.js';
import { buildCatalogView, fieldInput, card, renderClassSummary, renderClassEquipment, renderClassTables, renderChoiceGroups, renderFeatureTimeline } from './dndCatalog.view.js';
import { canManageSharedCatalog } from '../library/services/catalogPermissions.service.js';
import { createToast, openConfirmModal } from '../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { getCatalog } from './dndCatalog.model.js';
import { catalogDescription, catalogName, catalogSourceLabel } from '../../shared/domain/catalog.js';
import { fetchStartingEquipment } from '../startingEquipment/startingEquipment.controller.js';
import { bindStartingEquipmentDetails, renderStartingEquipment } from '../startingEquipment/startingEquipment.view.js';
import { labelIt, renderAsiSummary, renderCatalogAdvancedDetails, renderCatalogDescription } from './catalogDetail.view.js';
import {
  createCatalogRecord,
  deleteCatalogRecord,
  getCatalogRecord,
  getFeatureFacets,
  getFeatureOriginOptions,
  normalizeCatalogError,
  searchCatalog,
  updateCatalogRecord
} from './services/catalog.repository.js';
import {
  getCharacterProgression,
  getCatalogParent,
  getSpeciesAsiSources,
  clearCatalogRelationsCache,
  getClassDetails,
  getResolvedFeatureOrigins,
  getSubclassProgressions,
  getSpeciesDetails
} from './services/catalogRelations.repository.js';
import '../../../styles/features/library.css';
import '../../../styles/features/dndCatalog.css';


function slugify(value = '') {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function modalShell(content, className = '', onClose = null) {
  const backdrop = document.createElement('div');
  backdrop.className = `dnd-catalog-modal ui-modal-host ${className}`;
  backdrop.innerHTML = `<div class="dnd-catalog-modal__backdrop ui-modal__backdrop" data-modal-close></div><section class="dnd-catalog-modal__panel ui-modal ui-modal--lg" role="dialog" aria-modal="true">${content}</section>`;
  document.body.appendChild(backdrop);
  const close = () => { if (!backdrop.isConnected) return; backdrop.remove(); onClose?.(); };
  backdrop.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', close));
  const onKey = (event) => {
    if (event.key !== 'Escape') return;
    document.removeEventListener('keydown', onKey);
    close();
  };
  document.addEventListener('keydown', onKey);
  return { backdrop, close };
}

async function openRecordDetail(catalog, item, canManage, callbacks, nav = {}) {
  const image = sanitizeImageUrl(item.image_url);
  const relationsSection = `<section class="dnd-catalog-detail__relations"><h3>${catalog.key === 'features' ? 'Concesso da' : catalog.key === 'classes' ? 'Progressione della classe' : catalog.key === 'subclasses' ? 'Abilità della sottoclasse' : catalog.key === 'species' ? 'Abilità della specie' : catalog.key === 'backgrounds' ? 'Abilità del background' : 'Privilegi e abilità collegate'}</h3><div data-record-relations><div class="dnd-catalog-inline-loader"><span></span>Caricamento collegamenti…</div></div></section>`;
  const { backdrop, close } = modalShell(`
    <header class="dnd-catalog-detail__header ui-modal__header">
      <div>${image ? `<img src="${image}" alt="">` : `<span class="dnd-catalog-detail__icon">${catalog.icon}</span>`}</div>
      <section><small>${escapeHtml(catalog.singular)} · Regole ${escapeHtml(item.rules_version || '—')}</small><h2>${escapeHtml(catalogName(item, 'Senza nome'))}</h2><p>${escapeHtml(catalogSourceLabel(item.source) || 'Fonte non indicata')}</p></section>
      <div class="dnd-catalog-detail__tools">${canManage ? '<button type="button" class="dnd-catalog-detail__delete ui-button" data-record-delete title="Elimina" aria-label="Elimina">🗑</button>' : ''}<button type="button" class="dnd-catalog-modal__close ui-button" data-modal-close aria-label="Chiudi">×</button></div>
    </header>
    <div class="dnd-catalog-detail__content ui-modal__body">
      ${renderCatalogAdvancedDetails(catalog, item)}
      ${['species', 'species-variants'].includes(catalog.key) ? '<div data-record-asi></div>' : ''}
      ${catalog.key === 'classes' ? renderClassSummary(item) : ''}
      ${['classes', 'backgrounds'].includes(catalog.key) ? '<div data-record-equipment></div>' : ''}
      ${['subclasses', 'species', 'backgrounds'].includes(catalog.key) ? `${renderCatalogDescription(item)}${relationsSection}` : `${relationsSection}${renderCatalogDescription(item)}`}
    </div>
    <footer class="dnd-catalog-modal__actions ui-modal__footer ui-cluster"><button type="button" class="ui-button ui-button--secondary" data-record-back>← Indietro</button>${canManage ? '<button type="button" data-record-edit class="primary ui-button ui-button--primary">Modifica</button>' : ''}</footer>
  `, 'dnd-catalog-detail');
  let currentTab = nav.tab || 'progression';
  const reopenSelf = () => openRecordDetail(catalog, item, canManage, callbacks, { ...nav, tab: currentTab });
  const openChild = (childCatalog, entity) => {
    close();
    void openRecordDetail(childCatalog, entity, canManage, callbacks, { back: reopenSelf });
  };
  backdrop.querySelector('[data-record-back]')?.addEventListener('click', () => { close(); nav.back?.(); });
  backdrop.querySelector('[data-record-edit]')?.addEventListener('click', () => { close(); callbacks.edit(item, catalog, () => nav.back?.()); });
  backdrop.querySelector('[data-record-delete]')?.addEventListener('click', async () => {
    close();
    const removed = await callbacks.remove(item, catalog);
    if (removed) nav.back?.();
    else void reopenSelf();
  });
  const relations = backdrop.querySelector('[data-record-relations]');
  const asiSlot = backdrop.querySelector('[data-record-asi]');
  const equipmentSlot = backdrop.querySelector('[data-record-equipment]');
  if (equipmentSlot) {
    void (async () => {
      let html = '';
      try {
        const sources = await fetchStartingEquipment(catalog.key === 'classes' ? { classId: item.id } : { backgroundId: item.id });
        html = renderStartingEquipment(sources);
      } catch { html = ''; }
      equipmentSlot.innerHTML = html || (catalog.key === 'classes' ? renderClassEquipment(item) : '');
      bindStartingEquipmentDetails(equipmentSlot);
    })();
  }
  if (asiSlot) {
    void (async () => {
      try {
        const speciesId = catalog.key === 'species' ? item.id : item.shared_species_id;
        const sources = await getSpeciesAsiSources(speciesId, catalog.key === 'species' ? null : item.id, item.rules_version);
        asiSlot.innerHTML = sources ? renderAsiSummary({ ...sources, rulesVersion: item.rules_version }) : '';
      } catch { asiSlot.innerHTML = ''; }
    })();
  }
  const bindTabs = () => {
    const tabs = [...relations.querySelectorAll('[data-class-detail-tab]')].map((entry) => entry.dataset.classDetailTab);
    const activateTab = (tab) => {
      currentTab = tab;
      relations.querySelectorAll('[data-class-detail-tab]').forEach((entry) => {
        const active = entry.dataset.classDetailTab === tab;
        entry.classList.toggle('is-active', active);
        entry.setAttribute('aria-selected', String(active));
      });
      relations.querySelectorAll('[data-class-detail-panel]').forEach((panel) => {
        const active = panel.dataset.classDetailPanel === tab;
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      });
    };
    relations.querySelectorAll('[data-class-detail-tab]').forEach((button) => button.addEventListener('click', () => activateTab(button.dataset.classDetailTab)));
    activateTab(tabs.includes(currentTab) ? currentTab : tabs[0]);
  };
  try {
    if (catalog.key === 'classes') {
      const details = await getClassDetails(item.id, item.rules_version);
      const [progression, subclassProgressions] = await Promise.all([
        getCharacterProgression({ classId: item.id, level: 20, classLevel: 20, rulesVersion: item.rules_version }),
        getSubclassProgressions((details?.subclasses || []).map((subclass) => subclass.id), item.rules_version)
      ]);
      const grants = progression.automaticGrants;
      const subclassGrantMap = new Map(subclassProgressions.map((entry) => [String(entry.subclassId), entry.grants]));
      const subclassGrants = subclassProgressions.flatMap((entry) => entry.grants);
      const allFeatureGrants = [...grants, ...subclassGrants];
      relations.innerHTML = `
        <nav class="dnd-class-detail-tabs" role="tablist" aria-label="Dettaglio classe">
          <button type="button" class="is-active" role="tab" aria-selected="true" data-class-detail-tab="progression">Progressione <span>${grants.length}</span></button>
          <button type="button" role="tab" aria-selected="false" data-class-detail-tab="overview">Statistiche e tabelle</button>
          <button type="button" role="tab" aria-selected="false" data-class-detail-tab="subclasses">Sottoclassi <span>${details?.subclasses?.length || 0}</span></button>
        </nav>
        <div class="dnd-class-detail-panels">
          <section class="dnd-class-detail-panel is-active" role="tabpanel" data-class-detail-panel="progression">
            <section class="dnd-catalog-relation-block dnd-class-features"><header><div><small>Progressione completa 1–20</small><h4>Abilità della classe</h4></div><span>${grants.length} collegate</span></header>${renderFeatureTimeline(grants)}</section>
            ${progression.choiceGroups.length ? `<section class="dnd-catalog-relation-block dnd-class-choices"><header><div><small>Decisioni del giocatore</small><h4>Scelte per livello</h4></div></header>${progression.choiceGroups.map((group) => `<article class="dnd-catalog-choice-summary"><strong>${escapeHtml(catalogName(group))}</strong><small>${group.required ? 'Obbligatoria' : 'Facoltativa'} · ${group.allow_duplicates ? 'duplicati ammessi' : 'senza duplicati'}</small><div>${group.progression.map((step) => `<span>Livello ${escapeHtml(step.level)}: +${escapeHtml(step.choices_granted ?? step.new_choices)}</span>`).join('')}</div><p>${group.options.map((option) => escapeHtml(option.label_override_it || catalogName(option.entity) || option.label_override || option.static_code || 'Opzione')).join(' · ')}</p></article>`).join('')}</section>` : ''}
            ${progression.errors?.length ? '<p class="dnd-class-partial-warning">Alcune informazioni sulle scelte non sono disponibili, ma abilità e progressione restano consultabili.</p>' : ''}
          </section>
          <section class="dnd-class-detail-panel" role="tabpanel" data-class-detail-panel="overview" hidden>
            <section class="dnd-catalog-relation-block dnd-class-tables"><header><div><small>Incantesimi e risorse</small><h4>Tabelle di progressione</h4></div></header>${renderClassTables(item)}</section>
          </section>
          <section class="dnd-class-detail-panel" role="tabpanel" data-class-detail-panel="subclasses" hidden>
            ${details?.subclasses?.length ? `<section class="dnd-catalog-relation-block dnd-class-subclasses"><header><div><small>Disponibili dal livello ${escapeHtml(details.subclass_selection_level)}</small><h4>Sottoclassi e relative abilità</h4></div><span>${details.subclasses.length}</span></header><div>${details.subclasses.map((subclass, index) => { const linked = subclassGrantMap.get(String(subclass.id)) || []; return `<details ${index === 0 ? 'open' : ''}><summary><span><strong>${escapeHtml(catalogName(subclass))}</strong><small>${linked.length} abilità collegate</small></span><b>＋</b></summary><div><button type="button" class="dnd-class-subclass-open" data-linked-subclass="${escapeHtml(subclass.id)}">Apri dettaglio sottoclasse →</button>${renderFeatureTimeline(linked)}</div></details>`; }).join('')}</div></section>` : '<p class="dnd-catalog-no-relations">Nessuna sottoclasse collegata.</p>'}
          </section>
        </div>`;
      relations.querySelectorAll('[data-linked-feature]').forEach((button) => button.addEventListener('click', () => {
        const grant = allFeatureGrants.find((entry) => String(entry.entity?.id) === button.dataset.linkedFeature);
        if (!grant?.entity || grant.target_type !== 'feature') return;
        openChild(getCatalog('features'), grant.entity);
      }));
      relations.querySelectorAll('[data-linked-subclass]').forEach((button) => button.addEventListener('click', () => {
        const subclass = (details?.subclasses || []).find((entry) => String(entry.id) === button.dataset.linkedSubclass);
        if (subclass) openChild(getCatalog('subclasses'), subclass);
      }));
      bindTabs();
    } else if (catalog.key === 'features') {
      const origins = await getResolvedFeatureOrigins(item.id, item.rules_version);
      relations.innerHTML = origins.length ? `<div class="dnd-catalog-origin-list">${origins.map((grant) => `<div><span>${escapeHtml(grant.origin?.type || 'Origine')}</span><strong>${escapeHtml(catalogName(grant.origin, 'Record non disponibile'))}</strong><small>${grant.unlock_level ? `Livello ${escapeHtml(grant.unlock_level)} · ` : ''}${escapeHtml(grant.level_scope === 'class' ? 'livello di classe' : 'livello personaggio')}</small></div>`).join('')}</div>` : '<p class="dnd-catalog-no-relations">Questa abilità non è ancora collegata a classi o altre origini.</p>';
    } else {
      const contextKey = {
        subclasses: 'subclassId', species: 'speciesId', 'species-variants': 'speciesVariantId', backgrounds: 'backgroundId',
        feats: 'featIds', 'fighting-styles': 'fightingStyleIds'
      }[catalog.key];
      const context = contextKey ? { [contextKey]: contextKey.endsWith('Ids') ? [item.id] : item.id, level: 20, classLevel: 20, rulesVersion: item.rules_version } : null;
      const [progression, speciesDetails, parent] = await Promise.all([
        context ? getCharacterProgression(context) : Promise.resolve({ automaticGrants: [], choiceGroups: [] }),
        catalog.key === 'species' ? getSpeciesDetails(item.id, null, item.rules_version) : Promise.resolve(null),
        getCatalogParent(catalog.key, item)
      ]);
      const variants = speciesDetails?.variants || [];
      if (['subclasses', 'species', 'backgrounds'].includes(catalog.key)) {
        const grants = progression.automaticGrants.filter((grant) => grant.target_type === 'feature');
        const isSpecies = catalog.key === 'species';
        const label = isSpecies ? 'specie' : catalog.key === 'backgrounds' ? 'background' : 'sottoclasse';
        const parentBlock = parent ? `<section class="dnd-catalog-relation-block"><h4>${escapeHtml(parent.relation_type)}</h4><div class="dnd-catalog-relation-chips"><span>${escapeHtml(catalogName(parent))} <small>${escapeHtml(parent.rules_version || '')}</small></span></div></section>` : '';
        const featuresBlock = `<section class="dnd-catalog-relation-block dnd-class-features"><header><div><small>Progressione completa 1–20</small><h4>Abilità della ${label}</h4></div><span>${grants.length} collegate</span></header>${renderFeatureTimeline(grants, `Nessuna abilità della ${label} collegata.`)}</section>`;
        const choicesBlock = catalog.key !== 'subclasses' && progression.choiceGroups.length ? `<section class="dnd-catalog-relation-block dnd-class-choices"><header><div><small>Decisioni del giocatore</small><h4>Scelte collegate</h4></div></header>${renderChoiceGroups(progression.choiceGroups)}</section>` : '';
        if (isSpecies) {
          const variantsBlock = variants.length
            ? `<section class="dnd-catalog-relation-block dnd-class-subclasses"><header><div><small>Varianti e sottospecie</small><h4>Varianti della specie</h4></div><span>${variants.length}</span></header><div class="dnd-species-variant-list">${variants.map((variant) => `<button type="button" data-linked-variant="${escapeHtml(variant.id)}"><strong>${escapeHtml(catalogName(variant))}</strong><small>${escapeHtml(catalogDescription(variant, 'Apri il dettaglio della variante'))}</small></button>`).join('')}</div></section>`
            : '<p class="dnd-catalog-no-relations">Nessuna variante collegata.</p>';
          relations.innerHTML = `${parentBlock}
            <nav class="dnd-class-detail-tabs" role="tablist" aria-label="Dettaglio specie">
              <button type="button" role="tab" data-class-detail-tab="progression">Abilità <span>${grants.length}</span></button>
              <button type="button" role="tab" data-class-detail-tab="variants">Varianti <span>${variants.length}</span></button>
            </nav>
            <div class="dnd-class-detail-panels">
              <section class="dnd-class-detail-panel" role="tabpanel" data-class-detail-panel="progression" hidden>${featuresBlock}${choicesBlock}</section>
              <section class="dnd-class-detail-panel" role="tabpanel" data-class-detail-panel="variants" hidden>${variantsBlock}</section>
            </div>`;
          relations.querySelectorAll('[data-linked-variant]').forEach((button) => button.addEventListener('click', () => {
            const variant = variants.find((entry) => String(entry.id) === button.dataset.linkedVariant);
            if (variant) openChild(getCatalog('species-variants'), variant);
          }));
          bindTabs();
        } else relations.innerHTML = `${parentBlock}${featuresBlock}`;
        relations.querySelectorAll('[data-linked-feature]').forEach((button) => button.addEventListener('click', () => {
          const grant = grants.find((entry) => String(entry.entity?.id) === button.dataset.linkedFeature);
          if (grant?.entity) openChild(getCatalog('features'), grant.entity);
        }));
        return;
      }
      relations.innerHTML = `${parent ? `<section class="dnd-catalog-relation-block"><h4>${escapeHtml(parent.relation_type)}</h4><div class="dnd-catalog-relation-chips"><span>${escapeHtml(catalogName(parent))} <small>${escapeHtml(parent.rules_version || '')}</small></span></div></section>` : ''}${variants.length ? `<section class="dnd-catalog-relation-block"><h4>Varianti della specie</h4><div class="dnd-catalog-relation-chips">${variants.map((variant) => `<span>${escapeHtml(catalogName(variant))} <small>${escapeHtml(variant.rules_version)}</small></span>`).join('')}</div></section>` : ''}${progression.automaticGrants.length ? `<div class="dnd-catalog-level-list">${progression.automaticGrants.map((grant) => `<${grant.target_type === 'feature' && grant.entity?.id ? `button type="button" data-linked-feature="${escapeHtml(grant.entity.id)}"` : 'div'}><span class="dnd-catalog-level-badge">Livello ${escapeHtml(grant.unlock_level || 1)}</span><span><strong>${escapeHtml(catalogName(grant.entity, 'Contenuto non disponibile'))}</strong><small>${escapeHtml(grant.target_type)}</small></span></${grant.target_type === 'feature' && grant.entity?.id ? 'button' : 'div'}>`).join('')}</div>` : ''}${progression.choiceGroups.length ? `<section class="dnd-catalog-relation-block"><h4>Scelte collegate</h4>${progression.choiceGroups.map((group) => `<article class="dnd-catalog-choice-summary"><strong>${escapeHtml(catalogName(group))}</strong><small>${group.required ? 'Obbligatoria' : 'Facoltativa'}</small><p>${group.options.map((option) => escapeHtml(option.label_override_it || catalogName(option.entity) || option.label_override || option.static_code || 'Opzione')).join(' · ')}</p></article>`).join('')}</section>` : ''}${!parent && !variants.length && !progression.automaticGrants.length && !progression.choiceGroups.length ? '<p class="dnd-catalog-no-relations">Nessun collegamento disponibile nei dati.</p>' : ''}`;
      relations.querySelectorAll('[data-linked-feature]').forEach((button) => button.addEventListener('click', () => {
        const grant = progression.automaticGrants.find((entry) => String(entry.entity?.id) === button.dataset.linkedFeature);
        if (grant?.entity) openChild(getCatalog('features'), grant.entity);
      }));
    }
  } catch (error) {
    relations.innerHTML = `<p class="dnd-catalog-relations-error">${escapeHtml(normalizeCatalogError(error))}</p>`;
  }
}

function openRecordForm(catalog, item, onSave, onClose = null) {
  const editing = Boolean(item?.id);
  const fields = catalog.fields || [];
  const { backdrop, close } = modalShell(`
    <form class="dnd-catalog-form ui-stack">
      <header class="ui-modal__header"><div><small>${editing ? 'Modifica' : 'Nuovo contenuto'}</small><h2>${escapeHtml(catalog.singular)}</h2></div><button type="button" class="dnd-catalog-modal__close ui-button" data-modal-close aria-label="Chiudi">×</button></header>
      <div class="dnd-catalog-form__grid">
        <label class="ui-field"><span class="ui-field__label">Nome *</span><input class="ui-control" name="name" value="${escapeHtml(item?.name || '')}" required autocomplete="off"></label>
        <label class="ui-field"><span class="ui-field__label">Nome italiano</span><input class="ui-control" name="name_it" value="${escapeHtml(item?.name_it || '')}" autocomplete="off"></label>
        <label class="ui-field"><span class="ui-field__label">Versione *</span><select class="ui-control" name="rules_version" required>${RULES_VERSIONS.map((version) => `<option value="${version}" ${String(item?.rules_version || '2024') === version ? 'selected' : ''}>${version}</option>`).join('')}</select></label>
        <label class="dnd-catalog-form__wide ui-field"><span class="ui-field__label">Descrizione italiana</span><textarea class="ui-control" name="description_it" rows="5">${escapeHtml(item?.description_it || '')}</textarea></label>
        ${fields.map((key) => fieldInput(key, item?.[key])).join('')}
      </div>
      <p class="dnd-catalog-form__error" data-form-error hidden></p>
      <footer class="ui-modal__footer ui-cluster"><button type="button" class="ui-button ui-button--secondary" data-modal-close>Annulla</button><button class="primary ui-button ui-button--primary" type="submit">${editing ? 'Salva modifiche' : 'Crea elemento'}</button></footer>
    </form>`, '', onClose);
  const form = backdrop.querySelector('form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const errorBox = form.querySelector('[data-form-error]');
    submit.disabled = true;
    errorBox.hidden = true;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      name_it: String(data.get('name_it') || '').trim() || null,
      description_it: String(data.get('description_it') || '').trim() || null,
      rules_version: data.get('rules_version')
    };
    payload.slug = slugify(payload.name);
    let invalidJson = false;
    fields.forEach((key) => {
      const meta = FIELD_META[key] || {};
      if (meta.type === 'checkbox') payload[key] = form.elements[key].checked;
      else if (meta.type === 'number') payload[key] = data.get(key) === '' ? null : Number(data.get(key));
      else if (meta.type === 'json') {
        const raw = String(data.get(key) || '').trim();
        if (!raw) payload[key] = {};
        else {
          try { payload[key] = JSON.parse(raw); }
          catch { invalidJson = true; }
        }
      }
      else payload[key] = String(data.get(key) || '').trim() || null;
    });
    if (invalidJson) {
      errorBox.textContent = 'Il campo Meccaniche non contiene un JSON valido.';
      errorBox.hidden = false;
      submit.disabled = false;
      return;
    }
    try {
      await onSave(payload);
      close();
    } catch (error) {
      errorBox.textContent = normalizeCatalogError(error);
      errorBox.hidden = false;
      submit.disabled = false;
    }
  });
  form.elements.name?.focus();
}

export async function renderDndCatalog(container) {
  const canManage = await canManageSharedCatalog();
  container.innerHTML = buildCatalogView(canManage, CATALOG_GROUPS);

  const state = { key: 'classes', page: 1, total: 0, items: [], request: 0 };
  const grid = container.querySelector('[data-catalog-grid]');
  const status = container.querySelector('[data-catalog-status]');
  const pagination = container.querySelector('[data-catalog-pagination]');
  const searchInput = container.querySelector('[data-catalog-search]');
  const versionInput = container.querySelector('[data-catalog-version]');
  const creatureTypeInput = container.querySelector('[data-catalog-creature-type]');
  const challengeRatingInput = container.querySelector('[data-catalog-challenge-rating]');
  const featureCategoryInput = container.querySelector('[data-feature-category]');
  const featureActivationInput = container.querySelector('[data-feature-activation]');
  const featureClassInput = container.querySelector('[data-feature-class]');
  const featureSubclassInput = container.querySelector('[data-feature-subclass]');
  const featureFilterData = { loaded: false, loading: false, classes: [], subclasses: [] };
  const originLabel = (row) => `${catalogName(row)}${versionInput.value ? '' : ` (${row.rules_version})`}`;
  const fillSelect = (select, entries, placeholder) => {
    const previous = select.value;
    select.replaceChildren(new Option(placeholder, ''));
    entries.forEach(([value, label]) => select.add(new Option(label, value)));
    select.value = entries.some(([value]) => value === previous) ? previous : '';
  };
  const visibleClasses = () => featureFilterData.classes.filter((row) => !versionInput.value || row.rules_version === versionInput.value);
  const fillOriginSelects = () => {
    fillSelect(featureClassInput, visibleClasses().map((row) => [String(row.id), originLabel(row)]), 'Tutte le classi');
    const subclasses = featureClassInput.value ? featureFilterData.subclasses.filter((row) => String(row.shared_class_id) === featureClassInput.value) : [];
    fillSelect(featureSubclassInput, subclasses.map((row) => [String(row.id), originLabel(row)]), featureClassInput.value ? 'Tutte le sottoclassi' : 'Scegli prima una classe');
    featureSubclassInput.disabled = !featureClassInput.value;
  };
  const mergeSelectOptions = (select, values, placeholder) => {
    const known = [...select.options].map((option) => option.value).filter(Boolean);
    const merged = [...new Set([...known, ...values.filter(Boolean)])].sort();
    if (merged.length === known.length) return;
    fillSelect(select, merged.map((value) => [value, labelIt(value)]), placeholder);
  };
  const mergeFacetsFromItems = (items) => {
    mergeSelectOptions(featureCategoryInput, items.map((entry) => entry.feature_category || entry.category), 'Tutte');
    mergeSelectOptions(featureActivationInput, items.map((entry) => entry.activation_type), 'Tutte');
  };
  const loadFeatureFilters = async () => {
    if (featureFilterData.loaded || featureFilterData.loading) return;
    featureFilterData.loading = true;
    const [facets, origins] = await Promise.allSettled([getFeatureFacets(), getFeatureOriginOptions()]);
    if (facets.status === 'fulfilled') {
      mergeSelectOptions(featureCategoryInput, facets.value.categories, 'Tutte');
      mergeSelectOptions(featureActivationInput, facets.value.activations, 'Tutte');
    } else console.warn('Filtri categoria/attivazione non disponibili', facets.reason);
    if (origins.status === 'fulfilled') {
      featureFilterData.classes = origins.value.classes;
      featureFilterData.subclasses = origins.value.subclasses;
      fillOriginSelects();
    } else console.warn('Filtri classe/sottoclasse non disponibili', origins.reason);
    featureFilterData.loaded = facets.status === 'fulfilled' && origins.status === 'fulfilled';
    featureFilterData.loading = false;
  };
  const resetFeatureFilters = () => {
    [featureCategoryInput, featureActivationInput, featureClassInput].forEach((select) => { select.value = ''; });
    fillOriginSelects();
  };

  const activeCatalog = () => getCatalog(state.key);
  const renderHeader = () => {
    const catalog = activeCatalog();
    container.querySelector('[data-catalog-kicker]').textContent = CATALOG_GROUPS.find((group) => group.entries.includes(catalog))?.label || '';
    container.querySelector('[data-catalog-title]').textContent = catalog.label;
    container.querySelector('[data-catalog-description]').textContent = catalog.description;
    container.querySelector('[data-catalog-create]').hidden = !canManage || Boolean(catalog.existingRoute);
    container.querySelectorAll('[data-creature-filter]').forEach((field) => { field.hidden = catalog.key !== 'creatures'; });
    container.querySelectorAll('[data-feature-filter]').forEach((field) => { field.hidden = catalog.key !== 'features'; });
    if (catalog.key === 'features') void loadFeatureFilters();
  };
  const renderPagination = () => {
    const pages = Math.max(1, Math.ceil(state.total / PAGE_SIZE));
    pagination.innerHTML = pages <= 1 ? '' : `<button type="button" data-page="prev" ${state.page <= 1 ? 'disabled' : ''}>← Precedente</button><span>Pagina ${state.page} di ${pages}</span><button type="button" data-page="next" ${state.page >= pages ? 'disabled' : ''}>Successiva →</button>`;
  };
  const bindCards = () => {
    grid.querySelectorAll('[data-catalog-record]').forEach((element) => {
      const open = () => {
        const item = state.items.find((entry) => String(entry.id) === element.dataset.catalogRecord);
        if (item) void openRecordDetail(activeCatalog(), item, canManage, { edit: editRecord, remove: removeRecord });
      };
      element.addEventListener('click', open);
      element.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
    });
  };
  const load = async () => {
    const catalog = activeCatalog();
    const requestId = ++state.request;
    renderHeader();
    grid.innerHTML = '<div class="dnd-catalog-loading"><span></span>Caricamento catalogo…</div>';
    status.textContent = '';
    pagination.innerHTML = '';
    if (catalog.existingRoute) {
      grid.innerHTML = `<a class="dnd-catalog-existing" href="#/${catalog.existingRoute}"><span>${catalog.icon}</span><div><strong>Apri ${catalog.label}</strong><p>Questo catalogo usa l’editor condiviso già presente, mantenendo tutte le funzioni esistenti.</p></div><b>Apri →</b></a>`;
      return;
    }
    try {
      const result = await searchCatalog(catalog, { query: searchInput.value, rulesVersion: versionInput.value, creatureType: creatureTypeInput.value, challengeRating: challengeRatingInput.value, featureCategory: featureCategoryInput.value, activationType: featureActivationInput.value, classId: featureClassInput.value, subclassId: featureSubclassInput.value, classSubclassIds: featureFilterData.subclasses.filter((row) => String(row.shared_class_id) === featureClassInput.value).map((row) => row.id), page: state.page, pageSize: PAGE_SIZE });
      if (requestId !== state.request) return;
      state.items = result.items;
      if (catalog.key === 'features') mergeFacetsFromItems(result.items);
      state.total = result.total;
      status.textContent = `${result.total} ${result.total === 1 ? 'elemento' : 'elementi'}`;
      grid.innerHTML = state.items.length ? state.items.map((item) => card(catalog, item)).join('') : `<div class="dnd-catalog-empty"><span>${catalog.icon}</span><h3>Nessun contenuto trovato</h3><p>Modifica i filtri${canManage ? ' oppure crea il primo elemento' : ''}.</p></div>`;
      bindCards();
      renderPagination();
    } catch (error) {
      if (requestId !== state.request) return;
      grid.innerHTML = `<div class="dnd-catalog-empty dnd-catalog-empty--error"><span>!</span><h3>Catalogo non disponibile</h3><p>${escapeHtml(normalizeCatalogError(error))}</p><small>Applica la migrazione db/dnd_shared_catalogs.sql se la tabella non è ancora installata.</small></div>`;
    }
  };
  const saveRecord = async (item, payload, catalog = activeCatalog()) => {
    if (item?.id) await updateCatalogRecord(catalog, item.id, payload);
    else await createCatalogRecord(catalog, payload);
    clearCatalogRelationsCache();
    createToast(item?.id ? 'Elemento aggiornato' : 'Elemento creato', 'success');
    await load();
  };
  const editRecord = (item, catalog = activeCatalog(), onClose = null) => openRecordForm(catalog, item, (payload) => saveRecord(item, payload, catalog), onClose);
  const removeRecord = async (item, catalog = activeCatalog()) => {
    const confirmed = await openConfirmModal({ title: `Elimina ${catalog.singular.toLowerCase()}`, message: `Eliminare “${catalogName(item)}”? Le relazioni esistenti impediranno la cancellazione.`, confirmLabel: 'Elimina' });
    if (!confirmed) return false;
    try { await deleteCatalogRecord(catalog, item.id); clearCatalogRelationsCache(); createToast('Elemento eliminato', 'success'); await load(); return true; }
    catch (error) { createToast(normalizeCatalogError(error), 'error'); return false; }
  };

  container.querySelectorAll('[data-catalog-key]').forEach((button) => button.addEventListener('click', () => {
    state.key = button.dataset.catalogKey; state.page = 1; searchInput.value = ''; versionInput.value = ''; creatureTypeInput.value = ''; challengeRatingInput.value = ''; resetFeatureFilters();
    container.querySelectorAll('[data-catalog-key]').forEach((entry) => entry.classList.toggle('is-active', entry === button));
    void load();
  }));
  let searchTimer;
  searchInput.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.page = 1; void load(); }, 250); });
  versionInput.addEventListener('change', () => { state.page = 1; fillOriginSelects(); void load(); });
  [featureCategoryInput, featureActivationInput, featureSubclassInput].forEach((select) => select.addEventListener('change', () => { state.page = 1; void load(); }));
  featureClassInput.addEventListener('change', () => { state.page = 1; featureSubclassInput.value = ''; fillOriginSelects(); void load(); });
  creatureTypeInput.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.page = 1; void load(); }, 250); });
  challengeRatingInput.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.page = 1; void load(); }, 250); });
  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]'); if (!button) return;
    state.page += button.dataset.page === 'next' ? 1 : -1; void load();
  });
  container.querySelector('[data-catalog-create]').addEventListener('click', () => openRecordForm(activeCatalog(), null, (payload) => saveRecord(null, payload)));
  await load();
}

/** Dettaglio di sola lettura di un record del catalogo, riutilizzato dal Character Builder. */
export async function openCatalogDetailById(catalogKey, id) {
  const catalog = getCatalog(catalogKey);
  const record = await getCatalogRecord(catalog, id);
  await openRecordDetail(catalog, record, false, { edit: () => {}, remove: async () => false });
}

export { renderClassSummary, renderClassEquipment } from './dndCatalog.view.js';
export { classProgressionTables } from './dndCatalog.model.js';
