import { escapeHtml, sanitizeImageUrl } from '../../shared/utils/html.js';
import { catalogDescription, catalogName, catalogSourceLabel } from './catalogLocale.js';
import { FIELD_META } from './catalog.constants.js';
import { FULL_CASTER_SLOTS, CLASS_SUMMARY_LABELS, SKILL_LABELS, ABILITY_NAMES, EQUIPMENT_TYPE_LABELS } from './constants.js';

export function buildCatalogView(canManage, CATALOG_GROUPS) {
  return `<section class="auth-screen character-select-view library-view dnd-catalog-view">
    <div class="card character-select-card library-shell library-shell--refined dnd-catalog-shell">
    <header class="character-select-header library-hero library-hero--refined dnd-catalog-hero">
      <div class="library-hero__copy"><span class="library-hero__icon" aria-hidden="true">♜</span><div><span class="library-hero__eyebrow">Compendio condiviso</span><h1 class="title-car-select">Catalogo D&amp;D</h1><p>Contenuti 2014 e 2024 centralizzati, collegabili e senza duplicazioni.</p></div></div>
      <div class="library-hero__actions">${canManage ? '<a class="character-select-add" href="#/item-aliases">Associazioni oggetti</a><a class="character-select-add" href="#/spell-aliases">Associa incantesimi</a>' : ''}<span class="${canManage ? 'dnd-catalog-admin' : 'library-readonly-badge'}">${canManage ? 'Modalità amministrazione' : '<span aria-hidden="true">◈</span> Catalogo in consultazione'}</span></div>
    </header>
    <div class="dnd-catalog-layout">
      <aside class="dnd-catalog-nav" aria-label="Cataloghi D&D">
        ${CATALOG_GROUPS.map((group) => `<section><h2>${group.label}</h2>${group.entries.filter((entry) => !entry.hidden).map((entry, index) => `<button type="button" data-catalog-key="${entry.key}" ${group === CATALOG_GROUPS[0] && index === 0 ? 'class="is-active"' : ''}><span>${entry.icon}</span><strong>${entry.label}</strong></button>`).join('')}</section>`).join('')}
      </aside>
      <main class="dnd-catalog-main">
        <header class="dnd-catalog-section-header"><div><small data-catalog-kicker></small><h2 data-catalog-title></h2><p data-catalog-description></p></div><button type="button" class="primary" data-catalog-create ${canManage ? '' : 'hidden'}>＋ Nuovo</button></header>
        <div class="dnd-catalog-filters"><label><span>Cerca</span><input type="search" data-catalog-search placeholder="Cerca per nome…"></label><label><span>Versione</span><select data-catalog-version><option value="">2014 e 2024</option><option>2014</option><option>2024</option></select></label><label data-creature-filter hidden><span>Tipo</span><input data-catalog-creature-type placeholder="Es. Bestia"></label><label data-creature-filter hidden><span>Grado di sfida</span><input data-catalog-challenge-rating placeholder="Es. 1/2"></label><label data-feature-filter hidden><span>Categoria</span><select data-feature-category><option value="">Tutte</option></select></label><label data-feature-filter hidden><span>Attivazione</span><select data-feature-activation><option value="">Tutte</option></select></label><label data-feature-filter hidden><span>Classe</span><select data-feature-class><option value="">Tutte le classi</option></select></label><label data-feature-filter hidden><span>Sottoclasse</span><select data-feature-subclass disabled><option value="">Scegli prima una classe</option></select></label></div>
        <div class="dnd-catalog-status" data-catalog-status></div>
        <div class="dnd-catalog-grid" data-catalog-grid></div>
        <nav class="dnd-catalog-pagination" data-catalog-pagination aria-label="Paginazione"></nav>
      </main>
    </div></div>
  </section>`;
}

function fieldLabel(key) {
  return FIELD_META[key]?.label || key.replaceAll('_', ' ');
}

function progressionCell(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.map(progressionCell).join(' · ');
  if (typeof value === 'object') {
    if (value.type === 'bonus' && value.value !== undefined) return `${Number(value.value) >= 0 ? '+' : ''}${value.value}`;
    if (value.type === 'dice') return value.toRoll || value.dice || `${value.number || 1}d${value.faces || '?'}`;
    if (value.type === 'cell') return progressionCell(value.entry ?? value.value ?? value.roll ?? '—');
    if (value.value !== undefined && Object.keys(value).every((key) => ['type', 'value'].includes(key))) return progressionCell(value.value);
    return Object.entries(value).filter(([key]) => key !== 'type')
      .map(([key, entry]) => `${fieldLabel(key)}: ${progressionCell(entry)}`).join(' · ');
  }
  return String(value);
}


function derivedSlotProgression(spellcasting = {}) {
  const kind = String(spellcasting.casterProgression || spellcasting.caster_progression || '').trim().toLowerCase();
  if (!kind || ['none', 'null', 'pact'].includes(kind)) return null;
  const effectiveLevel = (level) => {
    if (['full', '1', '1/1'].includes(kind)) return level;
    if (['half', '1/2'].includes(kind)) return Math.floor(level / 2);
    if (['artificer', 'half-up', '1/2-up'].includes(kind)) return Math.ceil(level / 2);
    if (['third', '1/3'].includes(kind)) return Math.floor(level / 3);
    return 0;
  };
  const rows = Array.from({ length: 20 }, (_, index) => {
    const level = index + 1;
    const slots = FULL_CASTER_SLOTS[effectiveLevel(level)] || [];
    return Array.from({ length: 9 }, (_, slotIndex) => slots[slotIndex] ?? 0);
  });
  return rows.some((row) => row.some(Boolean)) ? rows : null;
}

export function classProgressionTables(item) {
  const data = item?.class_data && typeof item.class_data === 'object'
    ? item.class_data
    : item?.data && typeof item.data === 'object' ? item.data : {};
  const tables = [];
  const seen = new Set();
  const addTable = (title, labels, rows) => {
    if (!Array.isArray(rows) || !rows.length) return;
    const signature = JSON.stringify(rows);
    if (seen.has(signature)) return;
    seen.add(signature);
    const normalizedRows = rows.map((row, index) => {
      if (Array.isArray(row)) return [index + 1, ...row];
      if (row && typeof row === 'object') {
        const level = row.level ?? row.livello ?? index + 1;
        return [level, ...labels.map((label) => row[label] ?? row[label.replaceAll(' ', '_')] ?? '—')];
      }
      return [index + 1, row];
    });
    const width = Math.max(...normalizedRows.map((row) => row.length));
    const columns = ['Livello', ...labels];
    while (columns.length < width) columns.push(`Valore ${columns.length}`);
    tables.push({ title, columns: columns.slice(0, width), rows: normalizedRows });
  };
  const groups = data.classTableGroups || data.class_table_groups || data.subclassTableGroups || data.subclass_table_groups || data.tableGroups || [];
  if (Array.isArray(groups)) groups.forEach((group, index) => addTable(
    group.title_it || group.name_it || group.title || group.name || group.caption || `Progressione ${index + 1}`,
    group.colLabels || group.columns || group.labels || [],
    group.rows || group.data || []
  ));
  const spellcasting = item.spellcasting_data || data.spellcasting_data || {};
  const explicitSlots = spellcasting.spell_slots || spellcasting.spellSlots || spellcasting.slots
    || data.spell_slots || data.spellSlots || data.spell_slot_progression || data.spellSlotProgression;
  const slotProgression = explicitSlots || derivedSlotProgression(spellcasting);
  const preparedProgression = spellcasting.prepared_spells_progression || spellcasting.preparedSpellsProgression
    || data.prepared_spells_progression || data.preparedSpellsProgression;
  const cantripProgression = spellcasting.cantrip_progression || spellcasting.cantripProgression
    || data.cantrip_progression || data.cantripProgression;
  const progressionAt = (progression, level) => {
    if (Array.isArray(progression)) return progression[level - 1];
    if (progression && typeof progression === 'object') return progression[level] ?? progression[String(level)];
    return undefined;
  };
  const progressionLength = (progression) => {
    if (Array.isArray(progression)) return progression.length;
    if (progression && typeof progression === 'object') return Math.max(0, ...Object.keys(progression).map(Number).filter(Number.isFinite));
    return 0;
  };
  const spellProgressionLevels = Math.max(
    progressionLength(slotProgression), progressionLength(preparedProgression), progressionLength(cantripProgression)
  );
  if (spellProgressionLevels) {
    const rows = Array.from({ length: spellProgressionLevels }, (_, index) => {
      const level = index + 1;
      const rawSlots = progressionAt(slotProgression, level);
      const slots = Array.isArray(rawSlots)
        ? rawSlots
        : rawSlots && typeof rawSlots === 'object'
          ? Array.from({ length: 9 }, (__, slotIndex) => rawSlots[slotIndex + 1] ?? rawSlots[String(slotIndex + 1)] ?? 0)
          : [];
      return [
        progressionAt(preparedProgression, level) ?? '—',
        progressionAt(cantripProgression, level) ?? '—',
        ...Array.from({ length: 9 }, (__, slotIndex) => slots[slotIndex] ?? 0)
      ];
    });
    addTable(
      'Progressione incantesimi',
      ['Preparati', 'Trucchetti', ...Array.from({ length: 9 }, (_, index) => `Slot ${index + 1}°`)],
      rows
    );
  }
  const candidates = [
    ['Progressione di classe', data.progression || data.level_progression || data.class_progression],
    ['Incantesimi conosciuti', spellcasting.spells_known_progression || spellcasting.spellsKnownProgression || data.spells_known_progression || data.spellsKnownProgression]
  ];
  candidates.forEach(([title, value]) => {
    if (Array.isArray(value)) {
      const first = value.find((entry) => entry && typeof entry === 'object' && !Array.isArray(entry));
      const labels = title === 'Slot incantesimo' && value.some((entry) => Array.isArray(entry))
        ? Array.from({ length: 9 }, (_, index) => `Slot ${index + 1}°`)
        : first ? Object.keys(first).filter((key) => !['level', 'livello'].includes(key)) : [];
      addTable(title, labels, value);
    } else if (value && typeof value === 'object') {
      const entries = Object.entries(value).sort(([a], [b]) => Number(a) - Number(b));
      if (entries.length) {
        const sample = entries.find(([, entry]) => entry && typeof entry === 'object' && !Array.isArray(entry))?.[1];
        const labels = Array.isArray(entries[0][1])
          ? entries[0][1].map((_, index) => `Slot ${index + 1}`)
          : sample ? Object.keys(sample) : ['Valore'];
        const rows = entries.map(([level, entry]) => Array.isArray(entry)
          ? [level, ...entry]
          : [level, ...(sample ? labels.map((label) => entry?.[label]) : [entry])]);
        const previousCount = tables.length;
        addTable(title, labels, rows.map((row) => row.slice(1)));
        if (tables.length > previousCount) tables.at(-1).rows = rows;
      }
    }
  });
  return tables;
}

export function renderChoiceGroups(groups) {
  return groups.map((group) => `<article class="dnd-catalog-choice-summary"><strong>${escapeHtml(catalogName(group))}</strong><small>${group.required ? 'Obbligatoria' : 'Facoltativa'} · ${group.allow_duplicates ? 'duplicati ammessi' : 'senza duplicati'}</small><div>${group.progression.map((step) => `<span>Livello ${escapeHtml(step.level)}: +${escapeHtml(step.choices_granted ?? step.new_choices)}</span>`).join('')}</div><p>${group.options.map((option) => escapeHtml(option.label_override_it || catalogName(option.entity) || option.label_override || option.static_code || 'Opzione')).join(' · ')}</p></article>`).join('');
}

export function renderClassTables(item, emptyMessage = 'Nessuna tabella di slot o risorse presente nei dati della classe.') {
  const tables = classProgressionTables(item);
  if (!tables.length) return `<p class="dnd-catalog-no-relations">${escapeHtml(emptyMessage)}</p>`;
  return tables.map((table) => `<section class="dnd-class-progression-table"><header><h4>${escapeHtml(table.title)}</h4><small>${table.rows.length} livelli</small></header><div><table><thead><tr>${table.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell, index) => `<${index ? 'td' : 'th'}>${escapeHtml(progressionCell(cell))}</${index ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('');
}

export function renderFeatureTimeline(grants, emptyMessage = 'Nessuna abilità di classe collegata.') {
  const byLevel = new Map();
  grants.forEach((grant) => {
    const level = Number(grant.unlock_level) || 1;
    if (!byLevel.has(level)) byLevel.set(level, []);
    byLevel.get(level).push(grant);
  });
  if (!byLevel.size) return `<p class="dnd-catalog-no-relations">${escapeHtml(emptyMessage)}</p>`;
  return `<div class="dnd-class-level-timeline">${[...byLevel.entries()].sort(([a], [b]) => a - b).map(([level, entries]) => `<article><span class="dnd-class-level-timeline__level"><small>Livello</small><strong>${level}</strong></span><div>${entries.map((grant) => `<button type="button" data-linked-feature="${escapeHtml(grant.entity?.id || '')}"><strong>${escapeHtml(catalogName(grant.entity, 'Contenuto non disponibile'))}</strong><small>${escapeHtml(catalogDescription(grant.entity, grant.notes || 'Beneficio automatico'))}</small></button>`).join('')}</div></article>`).join('')}</div>`;
}



function summaryLabel(value) {
  const raw = String(value || '').replace(/\{@\w+\s+([^|}]*)[^}]*\}/g, '$1').trim();
  const key = raw.replace(/[\s-]+/g, '_').toLowerCase();
  if (SKILL_LABELS[key] || CLASS_SUMMARY_LABELS[key]) return SKILL_LABELS[key] || CLASS_SUMMARY_LABELS[key];
  if (/[A-Z]/.test(raw)) return raw.replaceAll('_', ' ');
  return raw.replaceAll('_', ' ').replace(/(^|\s)\w/g, (letter) => letter.toUpperCase());
}


function summaryList(value) {
  if (value === null || value === undefined || value === '' || value === false) return [];
  if (Array.isArray(value)) return value.flatMap(summaryList);
  if (typeof value === 'object') {
    if (value.proficiency) return summaryList(value.proficiency);
    if (value.choose !== undefined || value.from !== undefined) return [summaryValue(value)];
    return Object.entries(value).filter(([key, entry]) => entry && !(typeof entry === 'number' && /^any/i.test(key))).map(([key, entry]) => (typeof entry === 'boolean' ? summaryLabel(key) : `${summaryLabel(key)}: ${summaryValue(entry)}`));
  }
  return [summaryValue(value)].filter(Boolean);
}

function chips(list, tone = '') {
  return list.map((entry) => `<span class="dnd-class-chip ${tone}">${escapeHtml(entry)}</span>`).join('');
}

function proficiencyGroups(proficiencies) {
  if (!proficiencies || typeof proficiencies !== 'object' || Array.isArray(proficiencies)) return summaryList(proficiencies).length ? [['Competenze', summaryList(proficiencies)]] : [];
  const seen = new Set();
  const groups = [['Armature', ['armor', 'armour', 'armorProficiencies']], ['Armi', ['weapons', 'weapon', 'weaponProficiencies']], ['Strumenti', ['tools', 'tool', 'toolProficiencies']]]
    .map(([label, keys]) => {
      const list = keys.flatMap((key) => { seen.add(key); return summaryList(proficiencies[key]); });
      return [label, [...new Set(list)]];
    });
  const others = Object.entries(proficiencies).filter(([key]) => !seen.has(key)).flatMap(([key, entry]) => (/^(any|armor|weapon|tool)/i.test(key) ? [] : summaryList({ [key]: entry })));
  if (others.length) groups.push(['Altro', others]);
  return groups.filter(([, list]) => list.length);
}

function summaryValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string' || typeof value === 'number') return summaryLabel(value);
  if (typeof value === 'boolean') return value ? 'Sì' : '';
  if (Array.isArray(value)) return value.map(summaryValue).filter(Boolean).join(', ');
  if (typeof value !== 'object') return '';
  if (value.choose !== undefined) {
    const choice = value.choose;
    const options = choice?.from ?? choice?.options ?? choice;
    const count = Number(choice?.count ?? choice?.amount ?? value.count ?? value.amount) || 1;
    return `Scegline ${count}: ${summaryValue(options)}`;
  }
  if (value.from !== undefined) {
    const count = Number(value.count ?? value.amount) || 1;
    return `Scegline ${count}: ${summaryValue(value.from)}`;
  }
  return Object.entries(value).map(([key, entry]) => {
    const formatted = summaryValue(entry);
    return formatted ? `${summaryLabel(key)}: ${formatted}` : '';
  }).filter(Boolean).join(' · ');
}

function firstClassValue(item, ...paths) {
  for (const path of paths) {
    const value = path.split('.').reduce((current, key) => current?.[key], item);
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return null;
}

export function renderClassSummary(item) {
  const data = item?.class_data && typeof item.class_data === 'object' ? item.class_data
    : item?.data && typeof item.data === 'object' ? item.data : {};
  const source = { ...item, resolved_data: data, rules: data['5etools'] || data };
  const spellcasting = item.spellcasting_data || data.spellcasting_data || {};
  const starting = firstClassValue(source, 'rules.startingProficiencies', 'rules.starting_proficiencies', 'resolved_data.startingProficiencies', 'resolved_data.starting_proficiencies') || {};
  const skills = firstClassValue(source,
    'skill_proficiencies', 'resolved_data.skill_proficiencies', 'resolved_data.skillProficiencies',
    'rules.skillProficiencies', 'rules.skill_proficiencies', 'rules.startingProficiencies.skills', 'rules.starting_proficiencies.skills'
  ) ?? starting.skills;
  const proficiencySource = firstClassValue(source, 'proficiencies', 'resolved_data.proficiencies') || starting;
  const proficiencies = proficiencySource && typeof proficiencySource === 'object' && !Array.isArray(proficiencySource)
    ? Object.fromEntries(Object.entries(proficiencySource).filter(([key]) => !['skills', 'skillProficiencies', 'skill_proficiencies', 'savingThrows', 'saving_throws'].includes(key)))
    : proficiencySource;
  const hitDie = item.hit_die ? (String(item.hit_die).toLowerCase().startsWith('d') ? String(item.hit_die).toLowerCase() : `d${item.hit_die}`) : '';
  const castAbility = String(spellcasting.spellcastingAbility || spellcasting.spellcasting_ability || spellcasting.ability || '').trim();
  const saves = summaryList(firstClassValue(source, 'saving_throw_proficiencies', 'resolved_data.saving_throw_proficiencies', 'resolved_data.savingThrows', 'rules.proficiency', 'rules.savingThrows'));
  const abilityName = (code) => ABILITY_NAMES[String(code).toLowerCase()] || code;
  const stat = (tone, icon, label, value, hint = '') => `<article class="dnd-class-stat dnd-class-stat--${tone}"><span class="dnd-class-stat__icon" aria-hidden="true">${icon}</span><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong>${hint ? `<em>${escapeHtml(hint)}</em>` : ''}</article>`;
  const top = [
    hitDie ? stat('life', '❤', 'Dado vita', hitDie.toUpperCase(), 'Per livello') : '',
    castAbility ? stat('magic', '✦', 'Caratteristica incantatore', castAbility.toUpperCase(), abilityName(castAbility) !== castAbility ? abilityName(castAbility) : '') : '',
    saves.length ? `<article class="dnd-class-stat dnd-class-stat--save"><span class="dnd-class-stat__icon" aria-hidden="true">🛡</span><small>Tiri salvezza</small><div class="dnd-class-chips">${saves.map((entry) => `<span class="dnd-class-chip dnd-class-chip--save" title="${escapeHtml(abilityName(entry))}">${escapeHtml(entry.toUpperCase())}</span>`).join('')}</div></article>` : ''
  ].join('');
  const groups = proficiencyGroups(proficiencies);
  const skillList = summaryList(skills);
  const skillChoice = skillList.length === 1 && /^Scegline/.test(skillList[0]) ? skillList[0].match(/^Scegline (\d+): (.*)$/) : null;
  const skillBlock = skillList.length ? `<article class="dnd-class-panel dnd-class-panel--skills"><small>Abilità selezionabili</small>${skillChoice ? `<p>Scegline <b>${escapeHtml(skillChoice[1])}</b> tra:</p><div class="dnd-class-chips">${chips(skillChoice[2].split(', '), 'dnd-class-chip--skill')}</div>` : `<div class="dnd-class-chips">${chips(skillList, 'dnd-class-chip--skill')}</div>`}</article>` : '';
  const profBlock = groups.length ? `<article class="dnd-class-panel dnd-class-panel--prof"><small>Competenze</small>${groups.map(([label, list]) => `<div class="dnd-class-prof-row"><span>${escapeHtml(label)}</span><div class="dnd-class-chips">${chips(list)}</div></div>`).join('')}</article>` : '';
  if (!top && !profBlock && !skillBlock) return '';
  return `<section class="dnd-class-summary"><header><small>Profilo della classe</small><h3>Statistiche e competenze</h3></header>${top ? `<div class="dnd-class-stats">${top}</div>` : ''}${profBlock || skillBlock ? `<div class="dnd-class-panels">${profBlock}${skillBlock}</div>` : ''}</section>`;
}


function cleanEquipmentText(value) {
  return String(value ?? '').replace(/\{@\w+\s+([^|}]*)[^}]*\}/g, '$1').replace(/\s+/g, ' ').trim();
}

function equipmentEntryLabel(entry) {
  if (entry === null || entry === undefined) return '';
  if (typeof entry === 'string' || typeof entry === 'number') return cleanEquipmentText(entry);
  const quantity = Number(entry.quantity) > 1 ? ` ×${entry.quantity}` : '';
  if (entry.item) {
    const name = String(entry.displayName || entry.item).split('|')[0];
    return `${name.charAt(0).toUpperCase()}${name.slice(1)}${quantity}`;
  }
  if (entry.equipmentType) return `${EQUIPMENT_TYPE_LABELS[entry.equipmentType] || String(entry.equipmentType).replace(/([A-Z])/g, ' $1').toLowerCase()}${quantity}`;
  if (entry.special) return `${cleanEquipmentText(entry.special)}${quantity}`;
  if (entry.value !== undefined) return `${Number(entry.value) / 100} mo`;
  if (entry.containsValue !== undefined) return `${entry.item || 'Contenitore'} (${Number(entry.containsValue) / 100} mo)`;
  return '';
}

function parseEquipmentGroups(equipment) {
  const groups = [];
  if (Array.isArray(equipment.defaultData) && equipment.defaultData.length) {
    equipment.defaultData.forEach((group) => {
      if (!group || typeof group !== 'object') return;
      const options = Object.entries(group).map(([key, entries]) => ({ key, items: (Array.isArray(entries) ? entries : [entries]).map(equipmentEntryLabel).filter(Boolean) })).filter((option) => option.items.length);
      if (!options.length) return;
      if (options.length === 1 && options[0].key === '_') groups.push({ fixed: options[0].items });
      else groups.push({ choices: options.map((option) => ({ ...option, key: option.key === '_' ? '' : option.key })) });
    });
    return groups;
  }
  (Array.isArray(equipment.default) ? equipment.default : []).forEach((line) => {
    const text = cleanEquipmentText(line);
    if (!text) return;
    const parts = text.split(/\(([a-z])\)/i);
    if (parts.length < 3) { groups.push({ fixed: [text] }); return; }
    const options = [];
    for (let index = 1; index < parts.length; index += 2) {
      const label = parts[index + 1].replace(/\s*,?\s*\bor\b\s*$/i, '').replace(/[,;\s]+$/, '').trim();
      if (label) options.push({ key: parts[index], items: [label] });
    }
    if (options.length) groups.push({ choices: options });
  });
  return groups;
}

export function renderClassEquipment(item) {
  const data = item?.class_data && typeof item.class_data === 'object' ? item.class_data
    : item?.data && typeof item.data === 'object' ? item.data : {};
  const rules = data['5etools'] || data;
  const equipment = [item?.starting_equipment, data.starting_equipment, data.startingEquipment, rules.startingEquipment, rules.starting_equipment]
    .find((value) => value && typeof value === 'object' && !Array.isArray(value));
  if (!equipment) return '';
  const groups = parseEquipmentGroups(equipment);
  const gold = cleanEquipmentText(equipment.goldAlternative);
  if (!groups.length && !gold) return '';
  const fixed = groups.filter((group) => group.fixed).flatMap((group) => group.fixed);
  const choices = groups.filter((group) => group.choices);
  const fixedBlock = fixed.length ? `<article class="dnd-class-equipment__fixed"><small>Sempre inclusi</small><div class="dnd-class-chips">${fixed.map((entry) => `<span class="dnd-class-chip">${escapeHtml(entry)}</span>`).join('')}</div></article>` : '';
  const choiceBlocks = choices.map((group, index) => `<article class="dnd-class-equipment__choice"><small>Scelta ${index + 1}</small><div>${group.choices.map((option) => `<div class="dnd-class-equipment__option">${option.key ? `<b>${escapeHtml(option.key.toUpperCase())}</b>` : ''}<span>${option.items.map(escapeHtml).join(' · ')}</span></div>`).join('')}</div></article>`).join('');
  const extra = [equipment.additionalFromBackground ? 'Più l’equipaggiamento del background.' : '', gold ? `In alternativa: ${gold} mo di ricchezza iniziale.` : ''].filter(Boolean);
  return `<section class="dnd-class-summary dnd-class-equipment"><header><small>Punto di partenza</small><h3>Equipaggiamento iniziale</h3></header>${fixedBlock}${choices.length ? `<div class="dnd-class-equipment__choices">${choiceBlocks}</div>` : ''}${extra.length ? `<p class="dnd-class-equipment__note">${escapeHtml(extra.join(' '))}</p>` : ''}</section>`;
}

export function fieldInput(key, value = '') {
  const meta = FIELD_META[key] || {};
  const safeValue = escapeHtml(value ?? '');
  if (meta.type === 'textarea') {
    return `<label class="dnd-catalog-form__wide"><span>${escapeHtml(meta.label)}</span><textarea name="${key}" rows="5" placeholder="${escapeHtml(meta.placeholder || '')}">${safeValue}</textarea></label>`;
  }
  if (meta.type === 'json') {
    const jsonValue = value && typeof value === 'object' ? JSON.stringify(value, null, 2) : value || '';
    return `<label class="dnd-catalog-form__wide"><span>${escapeHtml(meta.label)}</span><textarea name="${key}" rows="7" spellcheck="false" placeholder="${escapeHtml(meta.placeholder || '')}">${escapeHtml(jsonValue)}</textarea><small>JSON avanzato opzionale; lascia vuoto per nessuna meccanica aggiuntiva.</small></label>`;
  }
  if (meta.type === 'checkbox') {
    return `<label class="dnd-catalog-check"><input type="checkbox" name="${key}" ${value ? 'checked' : ''}><span>${escapeHtml(meta.label)}</span></label>`;
  }
  return `<label><span>${escapeHtml(meta.label || key)}</span><input name="${key}" type="${meta.type || 'text'}" value="${safeValue}" placeholder="${escapeHtml(meta.placeholder || '')}"></label>`;
}

export function card(catalog, item) {
  const image = sanitizeImageUrl(item.image_url);
  const subtitle = item.category || item.creature_type || catalogSourceLabel(item.source) || catalog.singular;
  return `<article class="dnd-catalog-card" data-catalog-record="${escapeHtml(item.id)}" tabindex="0" role="button">
    <div class="dnd-catalog-card__media">${image ? `<img src="${image}" alt="">` : `<span aria-hidden="true">${catalog.icon}</span>`}</div>
    <div class="dnd-catalog-card__body">
      <div class="dnd-catalog-card__meta"><span>${escapeHtml(subtitle)}</span><b>${escapeHtml(item.rules_version || '—')}</b></div>
      <h3>${escapeHtml(catalogName(item, 'Senza nome'))}</h3>
      <p>${escapeHtml(catalogDescription(item, catalog.description))}</p>
    </div>
  </article>`;
}
