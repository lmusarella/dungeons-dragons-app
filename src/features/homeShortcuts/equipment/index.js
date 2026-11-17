export const equipmentShortcut = {
  key: 'equipment', icon: '♙', title: 'Equipaggiamento', hint: 'Oggetti e dotazioni',
  panelSelector: '.home-column--center > :nth-child(2)'
};

export { openEquipmentPicker } from './equipmentPicker.js';
export {
  buildEquipmentCompatibilityPicker3D,
  getAvailableCompatibleMannequinPartIds,
  getCompatibleMannequinPartIds,
  getItemsForMannequinPart,
  getMannequinEquipSlot,
  mountEquipmentMannequin,
  openEquipmentMannequin
} from './equipmentMannequin.js';
