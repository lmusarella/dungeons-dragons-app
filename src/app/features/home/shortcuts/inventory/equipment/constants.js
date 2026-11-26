export const BASE_COLOR = 0x86a88d;

export const EQUIPPED_COLOR = 0xb66f67;

export const HOVER_COLOR = 0x8291a0;

export const SELECTED_COLOR = 0x6d8fb6;

export const COMPATIBLE_COLOR = 0x45a477;

export const INACTIVE_COLOR = 0xa4a19b;

export const CATEGORY_COMPATIBLE_PARTS = {
  weapon: ['hand-left', 'hand-right'],
  jewelry: [
    'head', 'eyes-left', 'eyes-right', 'nose', 'mouth', 'ears-left', 'ears-right', 'neck',
    'wrist-left', 'wrist-right', 'hand-left', 'hand-right', 'waist'
  ],
  armor: [
    'head', 'chest', 'back', 'shoulder-left', 'shoulder-right', 'arm-left', 'arm-right',
    'elbow-left', 'elbow-right', 'forearm-left', 'forearm-right', 'hand-left', 'hand-right',
    'waist', 'leg-left', 'leg-right', 'knee-left', 'knee-right', 'shin-left', 'shin-right',
    'foot-left', 'foot-right'
  ],
  container: ['back', 'waist', 'hand-left', 'hand-right'],
  gear: [
    'head', 'neck', 'chest', 'back', 'shoulder-left', 'shoulder-right', 'arm-left', 'arm-right',
    'elbow-left', 'elbow-right', 'forearm-left', 'forearm-right', 'wrist-left', 'wrist-right',
    'hand-left', 'hand-right', 'waist', 'leg-left', 'leg-right', 'knee-left', 'knee-right',
    'shin-left', 'shin-right', 'foot-left', 'foot-right'
  ]
};

const node = (shape, size, position, rotation = null, color = null) => ({
  shape,
  size,
  position,
  rotation,
  color
});

export const PART_DEFINITIONS = [
  {
    id: 'head', label: 'Testa', slots: ['head'], anchor: [0.35, 2.66, 0.28],
    nodes: [
      node('sphere', [0.3, 0.37, 0.275], [0, 2.62, 0]),
      node('sphere', [0.215, 0.185, 0.22], [0, 2.4, 0.035]),
      node('sphere', [0.298, 0.165, 0.27], [0, 2.83, -0.018], null, 0x69513d)
    ]
  },
  { id: 'eyes-right', label: 'Occhio destro', slots: ['eyes-right', 'eyes'], anchor: [-0.2, 2.67, 0.34], detail: true, nodes: [node('sphere', [0.052, 0.04, 0.025], [-0.115, 2.64, 0.275], null, 0x465255)] },
  { id: 'eyes-left', label: 'Occhio sinistro', slots: ['eyes-left', 'eyes'], anchor: [0.2, 2.67, 0.34], detail: true, nodes: [node('sphere', [0.052, 0.04, 0.025], [0.115, 2.64, 0.275], null, 0x465255)] },
  { id: 'nose', label: 'Naso', slots: ['nose'], anchor: [0, 2.56, 0.34], detail: true, nodes: [node('sphere', [0.048, 0.075, 0.068], [0, 2.56, 0.285])] },
  { id: 'mouth', label: 'Bocca', slots: ['mouth'], anchor: [0, 2.4, 0.31], detail: true, nodes: [node('sphere', [0.11, 0.025, 0.025], [0, 2.4, 0.244])] },
  { id: 'ears-right', label: 'Orecchio destro', slots: ['ears-right', 'ears'], anchor: [-0.42, 2.62, 0.08], detail: true, nodes: [node('sphere', [0.052, 0.095, 0.055], [-0.335, 2.6, 0])] },
  { id: 'ears-left', label: 'Orecchio sinistro', slots: ['ears-left', 'ears'], anchor: [0.42, 2.62, 0.08], detail: true, nodes: [node('sphere', [0.052, 0.095, 0.055], [0.335, 2.6, 0])] },
  { id: 'neck', label: 'Collo', slots: ['neck'], anchor: [0.28, 2.22, 0.25], nodes: [node('cylinder', [0.145, 0.17, 0.3], [0, 2.18, 0])] },
  {
    id: 'chest', label: 'Torso', slots: ['chest'], anchor: [0.58, 1.63, 0.35],
    nodes: [
      node('cylinder', [0.53, 0.35, 0.96], [0, 1.61, 0]),
      node('sphere', [0.48, 0.19, 0.29], [0, 1.94, 0.02]),
      node('cylinder', [0.34, 0.31, 0.3], [0, 1.08, 0])
    ]
  },
  { id: 'back', label: 'Schiena', slots: ['back'], anchor: [-0.52, 1.63, -0.34], nodes: [node('sphere', [0.42, 0.58, 0.12], [0, 1.58, -0.31])] },
  { id: 'shoulder-right', label: 'Spalla destra', slots: ['shoulder-right', 'shoulders'], anchor: [-0.68, 2, 0.28], nodes: [node('sphere', [0.25, 0.22, 0.25], [-0.57, 1.94, 0])] },
  { id: 'shoulder-left', label: 'Spalla sinistra', slots: ['shoulder-left', 'shoulders'], anchor: [0.68, 2, 0.28], nodes: [node('sphere', [0.25, 0.22, 0.25], [0.57, 1.94, 0])] },
  {
    id: 'arm-right', label: 'Braccio destro', slots: ['arm-right', 'arms'], anchor: [-0.82, 1.35, 0.25],
    nodes: [
      node('cylinder', [0.14, 0.18, 0.58], [-0.7, 1.56, 0], [0, 0, -0.13])
    ]
  },
  {
    id: 'arm-left', label: 'Braccio sinistro', slots: ['arm-left', 'arms'], anchor: [0.82, 1.35, 0.25],
    nodes: [
      node('cylinder', [0.14, 0.18, 0.58], [0.7, 1.56, 0], [0, 0, 0.13])
    ]
  },
  { id: 'elbow-right', label: 'Gomito destro', slots: ['elbow-right', 'elbows'], anchor: [-0.83, 1.24, 0.22], nodes: [node('sphere', [0.145, 0.15, 0.145], [-0.75, 1.24, 0])] },
  { id: 'elbow-left', label: 'Gomito sinistro', slots: ['elbow-left', 'elbows'], anchor: [0.83, 1.24, 0.22], nodes: [node('sphere', [0.145, 0.15, 0.145], [0.75, 1.24, 0])] },
  { id: 'forearm-right', label: 'Avambraccio destro', slots: ['forearm-right', 'forearms'], anchor: [-0.87, 0.94, 0.23], nodes: [node('cylinder', [0.11, 0.145, 0.55], [-0.79, 0.94, 0.015], [0, 0, -0.08])] },
  { id: 'forearm-left', label: 'Avambraccio sinistro', slots: ['forearm-left', 'forearms'], anchor: [0.87, 0.94, 0.23], nodes: [node('cylinder', [0.11, 0.145, 0.55], [0.79, 0.94, 0.015], [0, 0, 0.08])] },
  { id: 'wrist-right', label: 'Polso destro', slots: ['wrist-right', 'wrists'], anchor: [-0.87, 0.65, 0.22], nodes: [node('cylinder', [0.105, 0.115, 0.16], [-0.82, 0.62, 0])] },
  { id: 'wrist-left', label: 'Polso sinistro', slots: ['wrist-left', 'wrists'], anchor: [0.87, 0.65, 0.22], nodes: [node('cylinder', [0.105, 0.115, 0.16], [0.82, 0.62, 0])] },
  { id: 'hand-right', label: 'Mano destra', slots: ['hand-right', 'hands', 'main-hand', 'ring-right', 'ring'], anchor: [-0.91, 0.38, 0.24], nodes: [node('sphere', [0.135, 0.21, 0.11], [-0.84, 0.39, 0.015]), node('box', [0.14, 0.2, 0.08], [-0.84, 0.31, 0.02])] },
  { id: 'hand-left', label: 'Mano sinistra', slots: ['hand-left', 'hands', 'off-hand', 'ring-left', 'ring'], anchor: [0.91, 0.38, 0.24], nodes: [node('sphere', [0.135, 0.21, 0.11], [0.84, 0.39, 0.015]), node('box', [0.14, 0.2, 0.08], [0.84, 0.31, 0.02])] },
  {
    id: 'waist', label: 'Vita', slots: ['waist'], anchor: [0.48, 0.83, 0.28],
    nodes: [
      node('cylinder', [0.33, 0.4, 0.28], [0, 0.84, 0]),
      node('sphere', [0.43, 0.28, 0.3], [0, 0.67, 0])
    ]
  },
  {
    id: 'leg-right', label: 'Gamba destra', slots: ['leg-right', 'legs'], anchor: [-0.42, 0.02, 0.25],
    nodes: [
      node('cylinder', [0.2, 0.25, 0.68], [-0.22, 0.3, 0])
    ]
  },
  {
    id: 'leg-left', label: 'Gamba sinistra', slots: ['leg-left', 'legs'], anchor: [0.42, 0.02, 0.25],
    nodes: [
      node('cylinder', [0.2, 0.25, 0.68], [0.22, 0.3, 0])
    ]
  },
  { id: 'knee-right', label: 'Ginocchio destro', slots: ['knee-right', 'knees'], anchor: [-0.36, -0.08, 0.23], nodes: [node('sphere', [0.18, 0.16, 0.18], [-0.22, -0.08, 0])] },
  { id: 'knee-left', label: 'Ginocchio sinistro', slots: ['knee-left', 'knees'], anchor: [0.36, -0.08, 0.23], nodes: [node('sphere', [0.18, 0.16, 0.18], [0.22, -0.08, 0])] },
  { id: 'shin-right', label: 'Tibia destra', slots: ['shin-right', 'shins'], anchor: [-0.37, -0.43, 0.23], nodes: [node('cylinder', [0.14, 0.18, 0.63], [-0.22, -0.43, 0])] },
  { id: 'shin-left', label: 'Tibia sinistra', slots: ['shin-left', 'shins'], anchor: [0.37, -0.43, 0.23], nodes: [node('cylinder', [0.14, 0.18, 0.63], [0.22, -0.43, 0])] },
  { id: 'foot-right', label: 'Piede destro', slots: ['foot-right', 'feet'], anchor: [-0.37, -0.83, 0.35], nodes: [node('sphere', [0.22, 0.15, 0.37], [-0.22, -0.81, 0.14])] },
  { id: 'foot-left', label: 'Piede sinistro', slots: ['foot-left', 'feet'], anchor: [0.37, -0.83, 0.35], nodes: [node('sphere', [0.22, 0.15, 0.37], [0.22, -0.81, 0.14])] }
];
