export function buildMannequinContent({ canEdit }) {
  const content = document.createElement('div');
  content.className = 'equipment-mannequin equipment-mannequin--studio';

  const viewer = document.createElement('div');
  viewer.className = 'equipment-mannequin__viewer';
  viewer.dataset.mannequinCanvas = '';
  const loading = document.createElement('div');
  loading.className = 'equipment-mannequin__loading';
  loading.textContent = 'Preparazione del manichino 3D…';
  const guidance = document.createElement('div');
  guidance.className = 'equipment-mannequin__guidance';
  guidance.dataset.mannequinGuidance = '';
  guidance.textContent = canEdit
    ? 'Scegli un oggetto, poi tocca una parte del corpo'
    : 'Tocca una parte del corpo per vedere cosa indossa';
  const focusControls = document.createElement('div');
  focusControls.className = 'equipment-mannequin__focus-controls';
  focusControls.setAttribute('aria-label', 'Inquadrature rapide');
  const headFocusButton = document.createElement('button');
  headFocusButton.type = 'button';
  headFocusButton.className = 'equipment-mannequin__focus-button';
  headFocusButton.dataset.mannequinFocus = 'head';
  headFocusButton.setAttribute('aria-pressed', 'false');
  headFocusButton.innerHTML = '<span aria-hidden="true">◯</span><strong>Testa</strong>';
  focusControls.appendChild(headFocusButton);
  viewer.append(loading, guidance, focusControls);

  const panel = document.createElement('aside');
  panel.className = 'equipment-mannequin__panel';

  const selected = document.createElement('section');
  selected.className = 'equipment-mannequin__selection';
  const selectionTitle = document.createElement('strong');
  selectionTitle.dataset.mannequinPartLabel = '';
  selectionTitle.textContent = 'Scegli una zona';
  const itemList = document.createElement('ul');
  itemList.className = 'equipment-mannequin__items';
  itemList.dataset.mannequinItems = '';
  const pendingParts = document.createElement('div');
  pendingParts.className = 'equipment-mannequin__pending-parts';
  pendingParts.dataset.mannequinPendingParts = '';
  pendingParts.hidden = true;
  selected.append(selectionTitle, pendingParts, itemList);
  panel.appendChild(selected);

  if (canEdit) {
    const wardrobe = document.createElement('section');
    wardrobe.className = 'equipment-mannequin__wardrobe';
    const wardrobeHeader = document.createElement('div');
    wardrobeHeader.className = 'equipment-mannequin__section-header';
    const wardrobeTitle = document.createElement('div');
    const wardrobeEyebrow = document.createElement('small');
    wardrobeEyebrow.textContent = 'Guardaroba';
    const wardrobeHeading = document.createElement('strong');
    wardrobeHeading.textContent = 'Pronti da equipaggiare';
    wardrobeTitle.append(wardrobeEyebrow, wardrobeHeading);
    const wardrobeCount = document.createElement('span');
    wardrobeCount.className = 'equipment-mannequin__wardrobe-count';
    wardrobeCount.dataset.mannequinWardrobeCount = '';
    wardrobeHeader.append(wardrobeTitle, wardrobeCount);

    const wardrobeList = document.createElement('div');
    wardrobeList.className = 'equipment-mannequin__wardrobe-list';
    wardrobeList.dataset.mannequinWardrobe = '';

    wardrobe.append(wardrobeHeader, wardrobeList);
    panel.appendChild(wardrobe);
  }

  const controls = document.createElement('div');
  controls.className = 'equipment-mannequin__controls';
  if (canEdit) {
    const equipAction = document.createElement('div');
    equipAction.className = 'equipment-mannequin__equip-action';
    equipAction.dataset.mannequinEquipAction = '';
    equipAction.hidden = true;
    const equipButton = document.createElement('button');
    equipButton.type = 'button';
    equipButton.className = 'equipment-mannequin__equip-button';
    equipButton.dataset.mannequinEquip = '';
    equipButton.innerHTML = `
      <strong data-mannequin-equip-button-label>Equipaggia</strong>
      <span class="equipment-mannequin__equip-button-arrow" aria-hidden="true">→</span>
    `;
    equipButton.disabled = true;
    equipAction.appendChild(equipButton);
    controls.appendChild(equipAction);
  }
  panel.appendChild(controls);

  const liveStatus = document.createElement('p');
  liveStatus.className = 'equipment-mannequin__status';
  liveStatus.dataset.mannequinStatus = '';
  liveStatus.setAttribute('aria-live', 'polite');
  content.append(viewer, panel, liveStatus);
  return content;
}

