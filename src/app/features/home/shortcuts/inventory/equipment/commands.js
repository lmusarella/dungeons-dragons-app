import { createToast } from '../../../../../shared/ui/components.js';
import { updateItem } from '../services/inventory.repository.js';
import { getEquipSlots } from '../utils.js';

export async function equipInventoryItem(character, item, equipSlots, currentItems) {
  const proficiencies = character.data?.proficiencies || {};
  if (item.category === 'weapon') {
    if (!item.weapon_type) { createToast('Definisci il tipo di arma prima di equipaggiarla', 'error'); return false; }
    const proficient = item.weapon_type === 'improvised' || (item.weapon_type === 'simple' ? Boolean(proficiencies.weapon_simple) : Boolean(proficiencies.weapon_martial));
    if (!proficient) { createToast('Non hai la competenza per equipaggiare questo oggetto', 'error'); return false; }
  }
  if (item.category === 'armor') {
    if (item.is_shield && !proficiencies.shield) { createToast('Non hai la competenza per equipaggiare questo oggetto', 'error'); return false; }
    if (!item.is_shield && !item.armor_type) { createToast('Definisci il tipo di armatura prima di equipaggiarla', 'error'); return false; }
    if (!item.is_shield) {
      const proficient = item.armor_type === 'light' ? Boolean(proficiencies.armor_light) : item.armor_type === 'medium' ? Boolean(proficiencies.armor_medium) : Boolean(proficiencies.armor_heavy);
      if (!proficient) { createToast('Non hai la competenza per equipaggiare questo oggetto', 'error'); return false; }
    }
  }
  const conflicting = currentItems.filter((entry) => String(entry.id) !== String(item.id) && !entry.sovrapponibile && getEquipSlots(entry).some((slot) => equipSlots.includes(slot)));
  if (conflicting.length) { createToast('Lo slot selezionato è già occupato', 'error'); return false; }
  try {
    const updated = await updateItem(item.id, { equip_slot: equipSlots[0] || null, equip_slots: equipSlots });
    createToast('Oggetto equipaggiato');
    return updated;
  } catch {
    createToast('Errore aggiornamento equipaggiamento', 'error');
    return false;
  }
}
