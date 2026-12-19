import { CATALOGS, FULL_CASTER_SLOTS, PACT_CASTER_SLOTS } from './dndCatalog.constants.js';

export function getCatalog(key) {
  return CATALOGS.find((catalog) => catalog.key === key) || CATALOGS[0];
}

export function derivedSlotProgression(spellcasting = {}) {
  const kind = String(spellcasting.casterProgression || spellcasting.caster_progression || '').trim().toLowerCase();
  if (!kind || ['none', 'null'].includes(kind)) return null;
  if (['pact', 'pact_magic', 'pact magic'].includes(kind)) return PACT_CASTER_SLOTS.slice(1);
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
  const progressionHasSlots = (progression) => {
    if (Array.isArray(progression)) return progression.some((row) => progressionHasSlots(row));
    if (progression && typeof progression === 'object') return Object.values(progression).some((row) => progressionHasSlots(row));
    return Number(progression) > 0;
  };
  const derivedSlots = derivedSlotProgression(spellcasting);
  const slotProgression = progressionHasSlots(explicitSlots) ? explicitSlots : (derivedSlots || explicitSlots);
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
