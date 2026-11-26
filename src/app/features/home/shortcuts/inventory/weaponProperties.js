import { weaponPropertyOptions, weaponMasteries2024 } from './weapon.constants.js';
export { weaponMasteryOptions } from './weapon.constants.js';
export { weaponPropertyOptions };

export const weaponPropertyMap = new Map(weaponPropertyOptions.map((property) => [property.value, property]));

export function normalizeWeaponProperties(item = {}) {
  const source = item?.item_data && typeof item.item_data === 'object'
    ? { ...item.item_data, ...item }
    : (item || {});
  const rawValue = source.weapon_properties;
  let raw = [];
  if (Array.isArray(rawValue)) {
    raw = rawValue;
  } else if (typeof rawValue === 'string' && rawValue.trim()) {
    try {
      const parsed = JSON.parse(rawValue);
      raw = Array.isArray(parsed) ? parsed : rawValue.split(',');
    } catch {
      raw = rawValue.split(',');
    }
  }
  const properties = new Set(raw.map((value) => String(value).trim().toLowerCase()).filter(Boolean));
  if (source.is_thrown) properties.add('lancio');
  if (source.consumes_ammunition) properties.add('munizioni');
  if (source.grip_type === 'two_handed') properties.add('due_mani');
  if (source.grip_type === 'versatile') properties.add('versatile');
  return [...properties];
}

export { weaponMasteries2024 };


const weaponMasteryByKey = new Map(weaponMasteries2024.map((mastery) => [mastery.key, mastery]));

export function getWeaponMasteryLabel(key) {
  return weaponMasteryByKey.get(key)?.label || key || '';
}

export function getWeaponMasterySummary(key) {
  return weaponMasteryByKey.get(key)?.summary || '';
}
