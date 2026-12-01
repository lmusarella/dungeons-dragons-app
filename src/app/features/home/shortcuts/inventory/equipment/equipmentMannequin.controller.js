import { PART_DEFINITIONS, BASE_COLOR, EQUIPPED_COLOR, HOVER_COLOR, SELECTED_COLOR, COMPATIBLE_COLOR, INACTIVE_COLOR, CATEGORY_COMPATIBLE_PARTS } from './constants.js';
import { openFormModal } from '../../../../../shared/ui/components.js';
import { buildMannequinContent } from './equipmentMannequin.view.js';
import { bodyPartLabels } from '../inventory.constants.js';
import { getCategoryLabel, getCompatibleEquipSlots } from '../utils.js';
import { ensureLegacyThree } from './legacyThree.js';
import { getEquipSlots } from '../utils.js';





export function getItemsForMannequinPart(items, part) {
  if (!part) return [];
  return (items || []).filter((item) => {
    const itemSlots = getEquipSlots(item);
    return itemSlots.some((slot) => part.slots.includes(slot));
  });
}

export function getMannequinEquipSlot(item, partId) {
  if (partId === 'hand-right') {
    if (item?.category === 'weapon' || item?.is_shield) return 'main-hand';
    if (item?.category === 'jewelry') return 'ring-right';
  }
  if (partId === 'hand-left') {
    if (item?.category === 'weapon' || item?.is_shield) return 'off-hand';
    if (item?.category === 'jewelry') return 'ring-left';
  }
  return partId;
}

export function getCompatibleMannequinPartIds(item) {
  const explicitSlots = getCompatibleEquipSlots(item);
  if (explicitSlots.length) {
    return PART_DEFINITIONS
      .filter((part) => part.slots.some((slot) => explicitSlots.includes(slot)))
      .map((part) => part.id);
  }
  if (item?.is_shield) return ['hand-left', 'hand-right'];
  return [...(CATEGORY_COMPATIBLE_PARTS[item?.category] || PART_DEFINITIONS.map((part) => part.id))];
}

export function getAvailableCompatibleMannequinPartIds(item, items = []) {
  const compatiblePartIds = getCompatibleMannequinPartIds(item);
  return compatiblePartIds.filter((partId) => {
    const part = PART_DEFINITIONS.find((definition) => definition.id === partId);
    const equippedItems = getItemsForMannequinPart(items, part)
      .filter((entry) => String(entry.id) !== String(item?.id));
    return equippedItems.length === 0 || equippedItems.every((entry) => Boolean(entry.sovrapponibile));
  });
}

function createGeometry(THREE, definition) {
  const [a, b, c] = definition.size;
  if (definition.shape === 'box') return new THREE.BoxGeometry(a, b, c);
  if (definition.shape === 'cylinder') return new THREE.CylinderGeometry(a, b, c, 24);
  const geometry = new THREE.SphereGeometry(1, 28, 20);
  geometry.applyMatrix(new THREE.Matrix4().makeScale(a, b, c));
  return geometry;
}

function applyTransform(mesh, definition) {
  mesh.position.set(...definition.position);
  if (definition.rotation) mesh.rotation.set(...definition.rotation);
}

function setPartMaterialState(mesh, state) {
  if (!mesh?.material) return;
  const baseColor = mesh.userData.baseColor || BASE_COLOR;
  const color = state === 'compatible-on'
    ? COMPATIBLE_COLOR
    : state === 'compatible-off'
      ? 0x397a5d
      : state === 'compatible-static'
        ? COMPATIBLE_COLOR
      : state === 'inactive'
        ? INACTIVE_COLOR
        : state === 'blocked-static'
          ? 0xc7424f
        : state === 'selected-on'
          ? SELECTED_COLOR
          : state === 'selected-off'
            ? 0x536f8e
          : state === 'hover'
            ? HOVER_COLOR
            : mesh.userData.itemCount > 0 ? EQUIPPED_COLOR : baseColor;
  const emissive = state === 'compatible-on'
    ? 0x082719
    : state === 'compatible-off'
      ? 0x000000
      : state === 'selected-on'
        ? 0x0b1622
        : state === 'hover' ? 0x0b1117 : 0x000000;
  mesh.material.color.setHex(color);
  mesh.material.emissive.setHex(emissive);
}

export function buildEquipmentCompatibilityPicker3D(selectedSlots = []) {
  const field = document.createElement('fieldset');
  field.className = 'equip-slot-field item-equip-3d';
  field.innerHTML = `
    <legend>Zone consentite</legend>
    <div class="item-equip-3d__intro">
      <div><strong>Seleziona sul manichino</strong></div>
      <span class="item-equip-3d__count" data-equip-3d-count>0 selezionate</span>
    </div>
  `;

  const layout = document.createElement('div');
  layout.className = 'item-equip-3d__layout';
  const viewer = document.createElement('div');
  viewer.className = 'item-equip-3d__viewer';
  viewer.dataset.equip3dCanvas = '';
  const loading = document.createElement('div');
  loading.className = 'item-equip-3d__loading';
  loading.textContent = 'Preparazione del manichino 3D…';
  const guidance = document.createElement('div');
  guidance.className = 'item-equip-3d__guidance';
  guidance.textContent = 'Tocca direttamente una parte del corpo per selezionarla';
  const viewControls = document.createElement('div');
  viewControls.className = 'item-equip-3d__views';
  viewControls.setAttribute('aria-label', 'Viste rapide del manichino');
  [
    ['front', 'Fronte'],
    ['back', 'Schiena'],
    ['head', 'Volto']
  ].forEach(([view, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.equip3dView = view;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(view === 'front'));
    viewControls.appendChild(button);
  });
  viewer.append(loading, guidance, viewControls);

  const summary = document.createElement('aside');
  summary.className = 'item-equip-3d__summary';
  summary.innerHTML = `
    <strong class="item-equip-3d__summary-title">Parti selezionate</strong>
    <div class="item-equip-3d__selected" data-equip-3d-selected></div>
  `;
  layout.append(viewer, summary);
  field.appendChild(layout);

  const initiallySelectedPartIds = new Set(
    PART_DEFINITIONS
      .filter((part) => part.slots.some((slot) => selectedSlots.includes(slot)))
      .map((part) => part.id)
  );
  const inputByPartId = new Map();
  PART_DEFINITIONS.forEach((part) => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'compatible_equip_slots';
    input.value = part.id;
    input.checked = initiallySelectedPartIds.has(part.id);
    input.className = 'item-equip-3d__native-input';
    field.appendChild(input);
    inputByPartId.set(part.id, input);
  });

  const count = field.querySelector('[data-equip-3d-count]');
  const selectedList = field.querySelector('[data-equip-3d-selected]');
  let renderScene = () => {};
  const sync = () => {
    const selectedParts = PART_DEFINITIONS.filter((part) => inputByPartId.get(part.id)?.checked);
    if (count) count.textContent = `${selectedParts.length} ${selectedParts.length === 1 ? 'selezionata' : 'selezionate'}`;
    if (selectedList) {
      selectedList.innerHTML = '';
      PART_DEFINITIONS.forEach((part) => {
        const input = inputByPartId.get(part.id);
        const selected = Boolean(input?.checked);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ui-choice-card ui-choice-card--compact item-equip-3d__selected-chip';
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-pressed', String(selected));
        card.innerHTML = `<span class="ui-choice-card__text"><strong>${part.label}</strong></span><span class="ui-choice-card__check" aria-hidden="true">✓</span>`;
        card.setAttribute('aria-label', `${selected ? 'Deseleziona' : 'Seleziona'} ${part.label}`);
        card.addEventListener('click', () => {
          if (!input || input.disabled) return;
          input.checked = !input.checked;
          sync();
        });
        selectedList.appendChild(card);
      });
    }
    renderScene();
  };

  const togglePart = (partId) => {
    const input = inputByPartId.get(partId);
    if (!input || input.disabled) return;
    input.checked = !input.checked;
    sync();
  };
  inputByPartId.forEach((input) => input.addEventListener('change', sync));
  sync();

  const mount = () => {
    let cancelled = false;
    let dispose = () => {};
    ensureLegacyThree()
      .then((THREE) => {
        if (cancelled) return;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 0.24, 8.35);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.domElement.setAttribute('aria-label', 'Manichino 3D per definire le parti del corpo consentite');
        viewer.insertBefore(renderer.domElement, loading);

        scene.add(new THREE.HemisphereLight(0xfff1dc, 0x34484b, 1.08));
        const keyLight = new THREE.DirectionalLight(0xfff8ed, 0.76);
        keyLight.position.set(3.5, 5.5, 5);
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xb9d7d8, 0.43);
        fillLight.position.set(-4, 2.5, 3);
        scene.add(fillLight);
        const rimLight = new THREE.DirectionalLight(0xe7c995, 0.34);
        rimLight.position.set(2, 3, -4);
        scene.add(rimLight);

        const mannequin = new THREE.Object3D();
        mannequin.position.y = -0.72;
        scene.add(mannequin);
        const partMeshes = [];
        const meshesById = new Map();
        PART_DEFINITIONS.forEach((part) => {
          const meshes = [];
          part.nodes.forEach((partNode) => {
            const mesh = new THREE.Mesh(
              createGeometry(THREE, partNode),
              new THREE.MeshPhongMaterial({ color: BASE_COLOR, emissive: 0x000000, shininess: part.detail ? 72 : 34 })
            );
            applyTransform(mesh, partNode);
            mesh.userData.partId = part.id;
            mesh.userData.itemCount = 0;
            mesh.userData.baseColor = BASE_COLOR;
            mannequin.add(mesh);
            partMeshes.push(mesh);
            meshes.push(mesh);
          });
          meshesById.set(part.id, meshes);
        });
        const ground = new THREE.Mesh(
          new THREE.CylinderGeometry(1.18, 1.32, 0.1, 40),
          new THREE.MeshPhongMaterial({ color: 0x5a4a38, shininess: 26 })
        );
        ground.position.y = -1.59;
        scene.add(ground);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        let hoveredId = null;
        let rotating = false;
        let dragDistance = 0;
        let lastPointer = null;
        let cameraDistance = camera.position.z;
        let viewMode = 'front';
        let frame = null;
        let disposed = false;

        const updateMeshStates = () => {
          PART_DEFINITIONS.forEach((part) => {
            const state = inputByPartId.get(part.id)?.checked
              ? 'selected-on'
              : part.id === hoveredId ? 'hover' : 'default';
            (meshesById.get(part.id) || []).forEach((mesh) => setPartMaterialState(mesh, state));
          });
        };
        renderScene = () => {
          if (disposed || frame) return;
          updateMeshStates();
          frame = window.requestAnimationFrame(() => {
            frame = null;
            renderer.render(scene, camera);
          });
        };

        const hitTest = (event) => {
          const rect = renderer.domElement.getBoundingClientRect();
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          return raycaster.intersectObjects(partMeshes, false)[0]?.object || null;
        };
        const onPointerMove = (event) => {
          if (rotating && lastPointer) {
            const dx = event.clientX - lastPointer.x;
            const dy = event.clientY - lastPointer.y;
            dragDistance += Math.abs(dx) + Math.abs(dy);
            mannequin.rotation.y += dx * 0.012;
            mannequin.rotation.x = Math.max(-0.2, Math.min(0.2, mannequin.rotation.x + dy * 0.004));
            lastPointer = { x: event.clientX, y: event.clientY };
            viewMode = 'free';
            viewControls.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', 'false'));
            renderScene();
            return;
          }
          const nextHoveredId = hitTest(event)?.userData.partId || null;
          if (nextHoveredId === hoveredId) return;
          hoveredId = nextHoveredId;
          renderScene();
        };
        const onPointerDown = (event) => {
          rotating = true;
          dragDistance = 0;
          lastPointer = { x: event.clientX, y: event.clientY };
          renderer.domElement.setPointerCapture?.(event.pointerId);
        };
        const onPointerUp = (event) => {
          if (dragDistance < 8) {
            const hit = hitTest(event);
            if (hit?.userData.partId) togglePart(hit.userData.partId);
          }
          rotating = false;
          lastPointer = null;
          renderer.domElement.releasePointerCapture?.(event.pointerId);
        };
        const onWheel = (event) => {
          event.preventDefault();
          const limits = viewMode === 'head' ? [2.35, 4.7] : [6.5, 10.2];
          cameraDistance = Math.max(limits[0], Math.min(limits[1], cameraDistance + event.deltaY * 0.006));
          camera.position.z = cameraDistance;
          renderScene();
        };
        const setView = (mode) => {
          viewMode = mode;
          mannequin.rotation.set(0, mode === 'back' ? Math.PI : 0, 0);
          cameraDistance = mode === 'head' ? 3.1 : 8.35;
          camera.position.set(0, mode === 'head' ? 1.9 : 0.24, cameraDistance);
          viewControls.querySelectorAll('button').forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.equip3dView === mode));
          });
          renderScene();
        };
        const resize = () => {
          const width = Math.max(280, viewer.clientWidth);
          const height = Math.max(400, viewer.clientHeight);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderScene();
        };
        const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
        resizeObserver?.observe(viewer);
        renderer.domElement.addEventListener('pointermove', onPointerMove);
        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        renderer.domElement.addEventListener('pointerup', onPointerUp);
        renderer.domElement.addEventListener('pointercancel', onPointerUp);
        renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
        viewControls.querySelectorAll('button').forEach((button) => {
          button.addEventListener('click', () => setView(button.dataset.equip3dView));
        });
        field.classList.add('is-ready');
        loading.hidden = true;
        sync();
        resize();

        dispose = () => {
          disposed = true;
          renderScene = () => {};
          if (frame) window.cancelAnimationFrame(frame);
          resizeObserver?.disconnect();
          renderer.domElement.removeEventListener('pointermove', onPointerMove);
          renderer.domElement.removeEventListener('pointerdown', onPointerDown);
          renderer.domElement.removeEventListener('pointerup', onPointerUp);
          renderer.domElement.removeEventListener('pointercancel', onPointerUp);
          renderer.domElement.removeEventListener('wheel', onWheel);
          scene.traverse((object) => {
            object.geometry?.dispose?.();
            if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose?.());
            else object.material?.dispose?.();
          });
          renderer.dispose?.();
          renderer.domElement.remove();
        };
      })
      .catch(() => {
        loading.textContent = 'Impossibile avviare il manichino 3D su questo dispositivo.';
      });
    return () => {
      cancelled = true;
      dispose();
    };
  };

  return { field, inputs: [...inputByPartId.values()], sync, mount };
}

function initializeEquipmentManager(root, workingItems, THREE, options) {
  const {
    canEdit = false,
    onEquip,
    onUnequip,
    onChanged,
    resetButton = root.querySelector('[data-mannequin-reset]')
  } = options;
  const canvasHost = root.querySelector('[data-mannequin-canvas]');
  const detailLabel = root.querySelector('[data-mannequin-part-label]');
  const detailItems = root.querySelector('[data-mannequin-items]');
  const pendingParts = root.querySelector('[data-mannequin-pending-parts]');
  const wardrobe = root.querySelector('[data-mannequin-wardrobe]');
  const wardrobeCount = root.querySelector('[data-mannequin-wardrobe-count]');
  const guidance = root.querySelector('[data-mannequin-guidance]');
  const status = root.querySelector('[data-mannequin-status]');
  const equipButton = root.querySelector('[data-mannequin-equip]');
  const equipAction = root.querySelector('[data-mannequin-equip-action]');
  const equipButtonLabel = root.querySelector('[data-mannequin-equip-button-label]');
  const focusButtons = [...root.querySelectorAll('[data-mannequin-focus]')];
  if (!canvasHost || !detailLabel || !detailItems || !guidance || !status) return () => {};

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.24, options.focusItemId != null ? 9.4 : 8.35);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-label', 'Manichino umano 3D interattivo con parti del corpo selezionabili');
  renderer.domElement.setAttribute('role', 'img');
  canvasHost.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x34484b, 1.08));
  const keyLight = new THREE.DirectionalLight(0xfff8ed, 0.76);
  keyLight.position.set(3.5, 5.5, 5);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xb9d7d8, 0.43);
  fillLight.position.set(-4, 2.5, 3);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xe7c995, 0.34);
  rimLight.position.set(2, 3, -4);
  scene.add(rimLight);

  const mannequin = new THREE.Object3D();
  mannequin.position.y = -0.72;
  scene.add(mannequin);

  const partMeshes = [];
  const meshesById = new Map();
  const itemMap = new Map();

  PART_DEFINITIONS.forEach((part) => {
    const meshes = [];
    part.nodes.forEach((partNode) => {
      const baseColor = BASE_COLOR;
      const mesh = new THREE.Mesh(
        createGeometry(THREE, partNode),
        new THREE.MeshPhongMaterial({ color: baseColor, emissive: 0x000000, shininess: part.detail ? 72 : 34 })
      );
      applyTransform(mesh, partNode);
      mesh.userData.partId = part.id;
      mesh.userData.itemCount = 0;
      mesh.userData.baseColor = baseColor;
      mannequin.add(mesh);
      partMeshes.push(mesh);
      meshes.push(mesh);
    });
    meshesById.set(part.id, meshes);
  });

  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.32, 0.1, 40),
    new THREE.MeshPhongMaterial({ color: 0x5a4a38, shininess: 26 })
  );
  ground.position.y = -1.59;
  scene.add(ground);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selectedId = null;
  let hoveredId = null;
  let pendingItemId = options.initialItemId == null ? null : String(options.initialItemId);
  const pendingPartIds = new Set();
  let rotating = false;
  let dragDistance = 0;
  let lastPointer = null;
  let cameraDistance = camera.position.z;
  let viewMode = 'body';
  let frame = null;
  let disposed = false;
  let busy = false;
  let compatibilityPulseTimer = null;
  let compatibilityPulseOn = true;

  const getItem = (itemId) => workingItems.find((item) => String(item.id) === String(itemId));
  const getPart = (partId) => PART_DEFINITIONS.find((part) => part.id === partId);
  const getPartItems = (partId, pendingItem = null) => getItemsForMannequinPart(workingItems, getPart(partId))
    .filter((entry) => String(entry.id) !== String(pendingItem?.id));
  const render = () => {
    if (disposed || frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      renderer.render(scene, camera);
    });
  };

  const setBusy = (nextBusy) => {
    busy = nextBusy;
    root.classList.toggle('is-busy', busy);
    root.querySelectorAll('button, input, select').forEach((control) => {
      if (control.dataset.mannequinReset !== undefined) return;
      control.disabled = busy;
    });
  };

  const rebuildItemMap = () => {
    itemMap.clear();
    PART_DEFINITIONS.forEach((part) => itemMap.set(part.id, getItemsForMannequinPart(workingItems, part)));
  };

  const renderSlotCounts = () => {
    root.querySelectorAll('[data-mannequin-part]').forEach((button) => {
      const count = itemMap.get(button.dataset.mannequinPart)?.length || 0;
      const countEl = button.querySelector('[data-mannequin-count]');
      if (countEl) {
        countEl.textContent = count ? 'Equip.' : 'Libero';
        countEl.setAttribute('aria-label', `${count} ${count === 1 ? 'oggetto equipaggiato' : 'oggetti equipaggiati'}`);
      }
    });
  };

  const updatePartStates = () => {
    const pendingItem = getItem(pendingItemId);
    const compatibleIds = new Set(pendingItem ? getCompatibleMannequinPartIds(pendingItem) : []);
    const availableIds = new Set(pendingItem ? getAvailableCompatibleMannequinPartIds(pendingItem, workingItems) : []);
    partMeshes.forEach((mesh) => {
      const partId = mesh.userData.partId;
      const isCompatible = compatibleIds.has(partId);
      const isAvailable = availableIds.has(partId);
      const occupants = pendingItem ? getPartItems(partId, pendingItem) : [];
      const isBlocked = Boolean(pendingItem && isCompatible && occupants.length && !isAvailable);
      const isPendingSelection = pendingItem && pendingPartIds.has(mesh.userData.partId);
      const state = pendingItem
        ? isBlocked
          ? 'blocked-static'
          : isPendingSelection
            ? compatibilityPulseOn ? 'compatible-on' : 'compatible-off'
            : isAvailable
              ? 'compatible-static'
          : 'inactive'
        : options.focusItemId != null
          ? (itemMap.get(mesh.userData.partId) || []).some(item => String(item.id) === String(options.focusItemId))
            ? compatibilityPulseOn ? 'selected-on' : 'selected-off'
            : 'inactive'
          : mesh.userData.partId === selectedId
          ? compatibilityPulseOn ? 'selected-on' : 'selected-off'
          : mesh.userData.partId === hoveredId ? 'hover' : 'default';
      setPartMaterialState(mesh, state);
    });
    root.querySelectorAll('[data-mannequin-part]').forEach((button) => {
      const partId = button.dataset.mannequinPart;
      const isSelected = pendingItem ? pendingPartIds.has(partId) : partId === selectedId;
      const isCompatible = compatibleIds.has(partId);
      const isAvailable = availableIds.has(partId);
      const isEquipped = Boolean(itemMap.get(partId)?.length);
      const occupants = pendingItem ? getPartItems(partId, pendingItem) : [];
      const isBlocked = Boolean(pendingItem && isCompatible && occupants.length && !isAvailable);
      const isOverlayCompatible = Boolean(pendingItem && isAvailable && occupants.length);
      button.classList.toggle('is-selected', isSelected);
      button.classList.toggle('is-blocked-compatible', isBlocked);
      button.classList.toggle('is-overlay-compatible', isOverlayCompatible);
      button.classList.toggle('is-compatible', Boolean(pendingItem && isAvailable));
      button.classList.toggle('is-incompatible', Boolean(pendingItem && !isCompatible));
      button.classList.toggle('is-equipped', isEquipped);
      button.classList.toggle('is-free', !isEquipped);
      button.classList.toggle('is-drop-target', Boolean(pendingItem && isCompatible && partId === hoveredId));
      button.setAttribute('aria-pressed', String(isSelected));
    });
    root.classList.toggle('has-pending-item', Boolean(pendingItem));
    if (pendingParts) {
      pendingParts.hidden = !pendingItem;
      pendingParts.replaceChildren();
      const visiblePartIds = [...compatibleIds];
      visiblePartIds.forEach((partId) => {
        const occupants = getPartItems(partId, pendingItem);
        const isAvailable = availableIds.has(partId);
        const isBlocked = occupants.length > 0 && !isAvailable;
        const card = document.createElement('article');
        card.className = `equipment-mannequin__pending-part ${isBlocked ? 'is-blocked' : occupants.length ? 'is-overlayable' : ''} ${pendingPartIds.has(partId) ? 'is-selected' : ''}`;

        const heading = document.createElement('button');
        heading.type = 'button';
        heading.className = 'equipment-mannequin__pending-part-heading';
        heading.setAttribute('aria-pressed', String(pendingPartIds.has(partId)));
        if (isAvailable) heading.dataset.pendingPart = partId;
        else heading.disabled = true;
        const label = document.createElement('strong');
        label.textContent = getPart(partId)?.label || partId;
        const state = document.createElement('small');
        state.textContent = isBlocked ? 'Da liberare' : pendingPartIds.has(partId) ? '✓ Selezionata' : 'Seleziona';
        heading.append(label, state);
        card.appendChild(heading);

        occupants.forEach((item) => {
          const row = document.createElement('div');
          row.className = 'equipment-mannequin__pending-item';
          if (item.image_url) {
            row.classList.add('has-image');
            const image = document.createElement('img');
            image.src = item.image_url;
            image.alt = '';
            row.appendChild(image);
          }
          const name = document.createElement('span');
          name.textContent = item.name || 'Oggetto senza nome';
          row.appendChild(name);
          if (canEdit && onUnequip) {
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'equipment-mannequin__pending-remove';
            remove.textContent = 'Rimuovi';
            remove.setAttribute('aria-label', `Rimuovi ${item.name || 'oggetto'} da ${getPart(partId)?.label || partId}`);
            remove.addEventListener('click', () => void removeEquippedItem(item, {
              preservePending: true,
              freedPartId: partId
            }));
            row.appendChild(remove);
          }
          card.appendChild(row);
        });
        pendingParts.appendChild(card);
      });
      if (!visiblePartIds.length) {
        const empty = document.createElement('span');
        empty.className = 'equipment-mannequin__pending-empty';
        empty.textContent = 'Nessuna zona selezionata';
        pendingParts.appendChild(empty);
      }
      pendingParts.querySelectorAll('[data-pending-part]').forEach((control) => {
        control.addEventListener('click', () => togglePendingPart(control.dataset.pendingPart));
      });
    }
    if (equipAction) equipAction.hidden = !pendingItem;
    if (equipButton) {
      equipButton.disabled = busy || !pendingPartIds.size;
    }
    if (equipButtonLabel) {
      equipButtonLabel.textContent = pendingPartIds.size
        ? `Equipaggia ${pendingPartIds.size === 1 ? 'qui' : `in ${pendingPartIds.size} zone`}`
        : 'Seleziona una zona';
    }
    guidance.textContent = options.focusItemId != null ? 'La parte evidenziata indica dove è equipaggiato questo oggetto. Trascina per ruotare.' : pendingItem
      ? 'Tocca una zona verde per equipaggiare'
      : canEdit
        ? 'Scegli un oggetto, poi tocca una parte del corpo'
        : 'Tocca una parte del corpo per vedere cosa indossa';
    render();
  };

  const syncCompatibilityPulse = () => {
    if (compatibilityPulseTimer) {
      window.clearInterval(compatibilityPulseTimer);
      compatibilityPulseTimer = null;
    }
    compatibilityPulseOn = true;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if ((selectedId || pendingItemId || options.focusItemId != null) && !reduceMotion) {
      compatibilityPulseTimer = window.setInterval(() => {
        compatibilityPulseOn = !compatibilityPulseOn;
        updatePartStates();
      }, 620);
    }
    updatePartStates();
  };

  const removeEquippedItem = async (item, { preservePending = false, freedPartId = null } = {}) => {
    if (!canEdit || !onUnequip || busy) return;
    const preservedPendingId = preservePending ? pendingItemId : null;
    setBusy(true);
    status.textContent = `Rimozione di ${item.name}…`;
    try {
      const updated = await onUnequip(item);
      if (updated === false || updated === null) return;
      Object.assign(item, updated || {}, { equip_slot: null, equip_slots: [] });
      pendingPartIds.clear();
      if (preservedPendingId && String(preservedPendingId) !== String(item.id)) {
        pendingItemId = String(preservedPendingId);
        const pendingItem = getItem(pendingItemId);
        if (pendingItem && freedPartId && getAvailableCompatibleMannequinPartIds(pendingItem, workingItems).includes(freedPartId)) {
          pendingPartIds.add(freedPartId);
          selectedId = freedPartId;
        }
      } else {
        pendingItemId = String(item.id);
      }
      onChanged?.({ close: false });
      refreshEquipment();
      syncCompatibilityPulse();
      status.textContent = preservedPendingId
        ? `${item.name} rimosso. La zona è pronta per l’oggetto che stavi equipaggiando.`
        : `${item.name} rimosso: scegli una nuova destinazione se vuoi riequipaggiarlo.`;
    } finally {
      setBusy(false);
    }
  };

  const renderDetail = () => {
    const definition = getPart(selectedId);
    const selectedItems = itemMap.get(selectedId) || [];
    const pendingItem = getItem(pendingItemId);
    detailLabel.textContent = pendingItem
      ? `Dove vuoi equipaggiare ${pendingItem.name}?`
      : (definition?.label || 'Nessuna parte selezionata');
    detailItems.hidden = Boolean(pendingItem);
    detailItems.innerHTML = '';
    if (!definition) {
      const empty = document.createElement('li');
      empty.className = 'equipment-mannequin__empty';
      empty.textContent = 'Tocca una parte del manichino per vedere gli oggetti equipaggiati.';
      detailItems.appendChild(empty);
      status.textContent = 'Nessuna parte del corpo selezionata.';
      return;
    }
    if (!selectedItems.length) {
      const empty = document.createElement('li');
      empty.className = 'equipment-mannequin__empty';
      empty.textContent = pendingItemId
        ? 'Punto libero: selezionalo per equipaggiare.'
        : 'Nessun oggetto equipaggiato in questo punto.';
      detailItems.appendChild(empty);
    } else {
      selectedItems.forEach((item) => {
        const row = document.createElement('li');
        row.className = 'equipment-mannequin__item';
        if (item.image_url) {
          row.classList.add('has-image');
          const image = document.createElement('img');
          image.className = 'equipment-mannequin__item-image';
          image.src = item.image_url;
          image.alt = `Immagine di ${item.name || 'oggetto equipaggiato'}`;
          row.appendChild(image);
        }
        const info = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = item.name || 'Oggetto senza nome';
        const meta = document.createElement('span');
        const slots = getEquipSlots(item).map((slot) => bodyPartLabels.get(slot) || slot).join(', ');
        meta.textContent = `${getCategoryLabel(item.category)} · ${slots}`;
        info.append(name, meta);
        row.appendChild(info);
        if (canEdit && onUnequip) {
          const removeButton = document.createElement('button');
          removeButton.type = 'button';
          removeButton.className = 'equipment-mannequin__remove';
          removeButton.textContent = 'Rimuovi';
          removeButton.setAttribute('aria-label', `Rimuovi ${item.name}`);
          removeButton.addEventListener('click', () => void removeEquippedItem(item));
          row.appendChild(removeButton);
        }
        detailItems.appendChild(row);
      });
    }
    status.textContent = selectedItems.length
      ? `${definition.label}: ${selectedItems.length} ${selectedItems.length === 1 ? 'oggetto equipaggiato' : 'oggetti equipaggiati'}`
      : `${definition.label}: nessun oggetto equipaggiato`;
  };

  const setPendingItem = (itemId) => {
    if (!canEdit || busy) return;
    const nextItemId = itemId ? String(itemId) : null;
    pendingItemId = nextItemId && nextItemId !== String(pendingItemId) ? nextItemId : null;
    pendingPartIds.clear();
    renderWardrobe();
    renderDetail();
    syncCompatibilityPulse();
    const item = getItem(pendingItemId);
    status.textContent = item
      ? `${item.name} selezionato. Puoi scegliere una o più parti compatibili.`
      : 'Oggetto deselezionato.';
  };

  const renderWardrobe = () => {
    if (!wardrobe) return;
    const availableItems = workingItems.filter((item) => item.equipable && !getEquipSlots(item).length);
    wardrobe.innerHTML = '';
    if (wardrobeCount) wardrobeCount.textContent = String(availableItems.length);
    if (!availableItems.length) {
      const empty = document.createElement('p');
      empty.className = 'equipment-mannequin__wardrobe-empty';
      empty.textContent = 'Tutti gli oggetti equipaggiabili sono già assegnati.';
      wardrobe.appendChild(empty);
      return;
    }
    availableItems.forEach((item) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'equipment-mannequin__wardrobe-item';
      card.dataset.mannequinItem = String(item.id);
      card.draggable = true;
      card.setAttribute('aria-pressed', String(String(item.id) === String(pendingItemId)));
      card.classList.toggle('is-selected', String(item.id) === String(pendingItemId));
      const visual = document.createElement('span');
      visual.className = 'equipment-mannequin__wardrobe-visual';
      if (item.image_url) {
        const image = document.createElement('img');
        image.src = item.image_url;
        image.alt = '';
        visual.appendChild(image);
      } else {
        visual.textContent = '◇';
      }
      const info = document.createElement('span');
      info.className = 'equipment-mannequin__wardrobe-info';
      const name = document.createElement('strong');
      name.textContent = item.name || 'Oggetto senza nome';
      const category = document.createElement('small');
      category.textContent = getCategoryLabel(item.category);
      info.append(name, category);
      const handle = document.createElement('span');
      handle.className = 'equipment-mannequin__drag-handle';
      handle.textContent = '⋮⋮';
      handle.setAttribute('aria-hidden', 'true');
      card.append(visual, info, handle);
      card.addEventListener('click', () => setPendingItem(item.id));
      card.addEventListener('dragstart', (event) => {
        if (String(pendingItemId) !== String(item.id)) pendingPartIds.clear();
        pendingItemId = String(item.id);
        renderDetail();
        event.dataTransfer?.setData('text/plain', String(item.id));
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
        card.classList.add('is-dragging');
        syncCompatibilityPulse();
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('is-dragging');
        hoveredId = null;
        updatePartStates();
      });
      wardrobe.appendChild(card);
    });
  };

  const togglePendingPart = (partId, itemId = pendingItemId) => {
    const item = getItem(itemId);
    if (!canEdit || !item || busy) return;
    if (String(item.id) !== String(pendingItemId)) {
      pendingItemId = String(item.id);
      pendingPartIds.clear();
      renderWardrobe();
    }
    if (!getAvailableCompatibleMannequinPartIds(item, workingItems).includes(partId)) {
      selectedId = partId;
      renderDetail();
      updatePartStates();
      status.textContent = `${getPart(partId)?.label || partId} non è compatibile con ${item.name}.`;
      return;
    }
    selectedId = partId;
    if (pendingPartIds.has(partId)) pendingPartIds.delete(partId);
    else pendingPartIds.add(partId);
    renderDetail();
    updatePartStates();
    status.textContent = pendingPartIds.size
      ? `${pendingPartIds.size} ${pendingPartIds.size === 1 ? 'parte selezionata' : 'parti selezionate'} per ${item.name}.`
      : `Nessuna parte selezionata per ${item.name}.`;
  };

  const equipPendingItem = async () => {
    const item = getItem(pendingItemId);
    if (!canEdit || !onEquip || !item || busy || !pendingPartIds.size) return;
    const availableIds = new Set(getAvailableCompatibleMannequinPartIds(item, workingItems));
    const partIds = [...pendingPartIds].filter((partId) => availableIds.has(partId));
    if (!partIds.length || partIds.length !== pendingPartIds.size) {
      status.textContent = 'Una delle parti selezionate non è più disponibile.';
      return;
    }
    const equipSlots = [...new Set(partIds.map((partId) => getMannequinEquipSlot(item, partId)))];
    setBusy(true);
    status.textContent = `Equipaggiamento di ${item.name}...`;
    try {
      const updated = await onEquip(item, equipSlots, workingItems);
      if (updated === false || updated === null) return;
      Object.assign(item, updated || {}, { equip_slot: equipSlots[0] || null, equip_slots: equipSlots });
      pendingItemId = null;
      pendingPartIds.clear();
      selectedId = partIds[partIds.length - 1] || null;
      hoveredId = null;
      syncCompatibilityPulse();
      onChanged?.({ close: true });
      refreshEquipment();
      const labels = partIds.map((partId) => getPart(partId)?.label || partId).join(', ');
      status.textContent = `${item.name} equipaggiato su: ${labels}.`;
    } finally {
      setBusy(false);
    }
  };

  const selectPart = (partId) => {
    if (options.focusItemId != null) return;
    if (!meshesById.has(partId) || busy) return;
    if (pendingItemId && canEdit) {
      togglePendingPart(partId);
      return;
    }
    selectedId = selectedId === partId ? null : partId;
    renderDetail();
    updatePartStates();
  };

  const refreshEquipment = () => {
    rebuildItemMap();
    PART_DEFINITIONS.forEach((part) => {
      const count = itemMap.get(part.id)?.length || 0;
      (meshesById.get(part.id) || []).forEach((mesh) => { mesh.userData.itemCount = count; });
    });
    renderSlotCounts();
    renderDetail();
    renderWardrobe();
    updatePartStates();
  };

  const hitTest = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(partMeshes, false)[0]?.object || null;
  };

  const onPointerMove = (event) => {
    if (rotating && lastPointer) {
      const dx = event.clientX - lastPointer.x;
      const dy = event.clientY - lastPointer.y;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      mannequin.rotation.y += dx * 0.012;
      mannequin.rotation.x = Math.max(-0.2, Math.min(0.2, mannequin.rotation.x + dy * 0.004));
      lastPointer = { x: event.clientX, y: event.clientY };
      render();
      return;
    }
    const hit = hitTest(event);
    const nextHovered = hit?.userData.partId || null;
    if (nextHovered === hoveredId) return;
    hoveredId = nextHovered;
    renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
    updatePartStates();
  };

  const onPointerDown = (event) => {
    rotating = true;
    dragDistance = 0;
    lastPointer = { x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture?.(event.pointerId);
    renderer.domElement.style.cursor = 'grabbing';
  };

  const onPointerUp = (event) => {
    if (dragDistance < 8) {
      const hit = hitTest(event);
      if (hit?.userData.partId) selectPart(hit.userData.partId);
    }
    rotating = false;
    lastPointer = null;
    renderer.domElement.releasePointerCapture?.(event.pointerId);
    renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
  };

  const onPointerLeave = () => {
    if (rotating) return;
    hoveredId = null;
    updatePartStates();
  };

  const onWheel = (event) => {
    event.preventDefault();
    const [minDistance, maxDistance] = viewMode === 'head' ? [2.35, 4.7] : [6.5, 10.2];
    cameraDistance = Math.max(minDistance, Math.min(maxDistance, cameraDistance + event.deltaY * 0.006));
    camera.position.z = cameraDistance;
    render();
  };

  const setViewMode = (mode) => {
    viewMode = mode === 'head' ? 'head' : 'body';
    mannequin.rotation.set(0, 0, 0);
    cameraDistance = viewMode === 'head' ? 3.1 : 8.35;
    camera.position.set(0, viewMode === 'head' ? 1.9 : 0.24, cameraDistance);
    focusButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.mannequinFocus === viewMode));
    });
    render();
  };

  const onCanvasDragOver = (event) => {
    if (!canEdit || !pendingItemId) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    const hit = hitTest(event);
    hoveredId = hit?.userData.partId || null;
    updatePartStates();
  };

  const onCanvasDrop = (event) => {
    if (!canEdit) return;
    event.preventDefault();
    const itemId = event.dataTransfer?.getData('text/plain') || pendingItemId;
    const hit = hitTest(event);
    if (hit?.userData.partId && itemId) togglePendingPart(hit.userData.partId, itemId);
  };

  const resize = () => {
    const width = Math.max(280, canvasHost.clientWidth);
    const height = Math.max(options.focusItemId != null ? 280 : 360, canvasHost.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(canvasHost);
  window.addEventListener('resize', resize);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('dragover', onCanvasDragOver);
  renderer.domElement.addEventListener('drop', onCanvasDrop);

  root.querySelectorAll('[data-mannequin-part]').forEach((button) => {
    const partId = button.dataset.mannequinPart;
    button.addEventListener('click', () => selectPart(partId));
    button.addEventListener('pointerenter', () => {
      hoveredId = partId;
      updatePartStates();
    });
    button.addEventListener('pointerleave', () => {
      hoveredId = null;
      updatePartStates();
    });
    button.addEventListener('dragover', (event) => {
      if (!canEdit || !pendingItemId) return;
      event.preventDefault();
      hoveredId = partId;
      updatePartStates();
    });
    button.addEventListener('drop', (event) => {
      event.preventDefault();
      const itemId = event.dataTransfer?.getData('text/plain') || pendingItemId;
      if (itemId) togglePendingPart(partId, itemId);
    });
  });

  focusButtons.forEach((button) => {
    button.addEventListener('click', () => setViewMode(button.dataset.mannequinFocus));
  });

  equipButton?.addEventListener('click', () => void equipPendingItem());

  resetButton?.addEventListener('click', () => {
    setViewMode('body');
  });

  rebuildItemMap();
  selectedId = options.focusItemId == null ? null : PART_DEFINITIONS.find(part =>
    getItemsForMannequinPart(workingItems, part).some(item => String(item.id) === String(options.focusItemId)))?.id || null;
  root.classList.add('is-ready');
  refreshEquipment();
  syncCompatibilityPulse();
  resize();

  return () => {
    disposed = true;
    if (compatibilityPulseTimer) window.clearInterval(compatibilityPulseTimer);
    if (frame) window.cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('pointercancel', onPointerUp);
    renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
    renderer.domElement.removeEventListener('wheel', onWheel);
    renderer.domElement.removeEventListener('dragover', onCanvasDragOver);
    renderer.domElement.removeEventListener('drop', onCanvasDrop);
    scene.traverse((object) => {
      object.geometry?.dispose?.();
      if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose?.());
      else object.material?.dispose?.();
    });
    renderer.dispose?.();
    renderer.domElement.remove();
  };
}

export function openEquipmentMannequin(configuration = {}) {
  const options = Array.isArray(configuration) ? { items: configuration } : configuration;
  const workingItems = [...(options.items || [])];
  const content = buildMannequinContent(options);
  if (options.singleItem) content.classList.add('equipment-mannequin--assign');
  let changed = false;
  return openFormModal({
    title: options.title || (options.canEdit ? 'Gestisci equipaggiamento' : 'Manichino equipaggiamento'),
    content,
    submitLabel: 'Chiudi',
    cancelLabel: null,
    cardClass: 'modal-card--equipment-mannequin',
    closeOnOverlay: true,
    onOpen: ({ modal, formEl }) => {
      let closed = false;
      let dispose = () => {};
      const resetButton = document.createElement('button');
      resetButton.type = 'button';
      resetButton.className = 'cb__ghost';
      resetButton.dataset.mannequinReset = '';
      resetButton.textContent = 'Reimposta vista';
      resetButton.hidden = Boolean(options.singleItem);
      modal.querySelector('.modal-actions__left')?.appendChild(resetButton);
      ensureLegacyThree()
        .then((THREE) => {
          if (closed) return;
          dispose = initializeEquipmentManager(content, workingItems, THREE, {
            ...options,
            resetButton,
            onChanged: ({ close = false } = {}) => {
              changed = true;
              if (options.singleItem && close) formEl?.requestSubmit();
            }
          });
          if (options.singleItem) {
            const equipButton = content.querySelector('[data-mannequin-equip]');
            if (equipButton) modal.querySelector('.modal-footer .modal-actions__right')?.append(equipButton);
          }
        })
        .catch(() => {
          const loading = content.querySelector('.equipment-mannequin__loading');
          if (loading) loading.textContent = 'Impossibile avviare la visualizzazione 3D su questo dispositivo.';
        });
      return () => {
        closed = true;
        dispose();
        resetButton.remove();
      };
    }
  }).then(() => ({ changed }));
}

export function mountEquipmentMannequin(host, options = {}) {
  const content = buildMannequinContent({ ...options, canEdit: false });
  host.append(content);
  let closed = false;
  let dispose = () => {};
  ensureLegacyThree().then(THREE => {
    if (closed) return;
    dispose = initializeEquipmentManager(content, [...(options.items || [])], THREE, { ...options, canEdit: false });
  }).catch(() => {
    const loading = content.querySelector('.equipment-mannequin__loading');
    if (loading) loading.textContent = 'Vista 3D non disponibile. Gli slot equipaggiati sono indicati nei dettagli.';
  });
  return () => { closed = true; dispose(); content.remove(); };
}
