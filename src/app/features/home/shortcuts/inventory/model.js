export function getContainerDescendants(items = [], containerId) {
  const descendants = [];
  const visited = new Set([String(containerId)]);
  const visit = (parentId) => {
    items
      .filter((item) => String(item.container_item_id ?? '') === String(parentId))
      .forEach((item) => {
        const itemId = String(item.id);
        if (visited.has(itemId)) return;
        visited.add(itemId);
        visit(item.id);
        descendants.push(item);
      });
  };
  visit(containerId);
  return descendants;
}

export function ensureWallet(wallet, character) {
  if (wallet) return wallet;
  return {
    user_id: character.user_id,
    character_id: character.id,
    cp: 0,
    sp: 0,
    gp: 0,
    pp: 0
  };
}
