/** Normalizza gli slot equipaggiati salvati come array, JSON o valore singolo. */
export function getEquipSlots(item) {
  if (!item) return [];
  if (Array.isArray(item.equip_slots)) return item.equip_slots.filter(Boolean);
  if (typeof item.equip_slots === 'string' && item.equip_slots.trim()) {
    try {
      const parsed = JSON.parse(item.equip_slots);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return [item.equip_slots];
    }
  }
  return item.equip_slot ? [item.equip_slot] : [];
}
