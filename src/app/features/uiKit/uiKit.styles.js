const FEATURE_STYLE_LOADERS = new Map([
  ['home', () => import('../../../styles/features/home/index.css?inline')],
  ['characterEditor', () => import('../../../styles/features/characterEditor.css?inline')],
  ['characterSelection', () => import('../../../styles/features/characterSelection.css?inline')],
  ['characterBuilder', () => import('../../../styles/features/characterBuilder.css?inline')],
  ['library', () => import('../../../styles/features/library.css?inline')],
  ['dndCatalog', () => import('../../../styles/features/dndCatalog.css?inline')],
  ['gameRooms', () => import('../../../styles/features/gameRooms.css?inline')],
  ['itemAliases', () => import('../../../styles/features/itemAliases.css?inline')],
  ['startingEquipment', () => import('../../../styles/features/startingEquipment.css?inline')]
]);

let mountedNodes = [];
let mountVersion = 0;

function removeMountedNodes() {
  mountedNodes.forEach((node) => node.remove());
  mountedNodes = [];
}

export function unmountFeatureStyles() {
  mountVersion += 1;
  removeMountedNodes();
}

export async function mountFeatureStyles(keys = []) {
  const version = ++mountVersion;
  removeMountedNodes();
  const requested = new Set(keys);
  const sheets = await Promise.all([...FEATURE_STYLE_LOADERS]
    .filter(([key]) => requested.has(key))
    .map(async ([key, load]) => [key, (await load()).default]));
  if (version !== mountVersion) return;
  mountedNodes = sheets.map(([key, css]) => {
    const node = document.createElement('style');
    node.dataset.uikitFeatureStyle = key;
    node.textContent = css;
    document.head.append(node);
    return node;
  });
}
