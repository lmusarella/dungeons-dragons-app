import { createViewBindings } from '../ui/rendering.js';

export const ALIAS_SCOPE_LABELS = Object.freeze({
  global: 'Alias globale',
  specific: 'Voce specifica',
  import: 'Da importazione',
  none: ''
});

export function resolveAliasScope(group, origin, {
  originIdKey,
  aliasIdKey,
  isSpecific = () => false
}) {
  const originId = origin?.[originIdKey];
  const aliasId = group?.alias?.[aliasIdKey];
  if (aliasId && originId && originId !== aliasId) return 'specific';
  if (aliasId) return 'global';
  if (isSpecific(origin)) return 'specific';
  return originId ? 'import' : 'none';
}

export function toggleAliasGroup(expanded, groupId) {
  if (expanded.has(groupId)) expanded.delete(groupId);
  else expanded.add(groupId);
}

export function bindAliasToggle(root, groups, expanded, render) {
  const resolveGroup = (element) => groups.find((group) => (
    group.id === element.closest('tr[data-ia-group]')?.dataset.iaGroup
  ));
  root.querySelectorAll('[data-ia-toggle]').forEach((button) => button.addEventListener('click', () => {
    const group = resolveGroup(button);
    if (!group) return;
    toggleAliasGroup(expanded, group.id);
    render();
  }));
  return resolveGroup;
}

export function createAliasManagerState(filters, extra = {}) {
  return {
    groups: [],
    expanded: new Set(),
    filters: { ...filters },
    ...extra
  };
}

export async function runAliasCommand(task, {
  success,
  reload,
  applyResult,
  notify,
  missingFunctionMessage,
  errorContext = 'Operazione sulle associazioni non riuscita'
}) {
  try {
    const result = await task();
    applyResult?.(result);
    notify(typeof success === 'function' ? success(result) : success);
    await reload?.();
    return true;
  } catch (error) {
    console.error(errorContext, error);
    const message = error?.code === '42501'
      ? 'Non hai i permessi per modificare le associazioni.'
      : error?.code === 'PGRST202'
        ? missingFunctionMessage
        : `Operazione non riuscita: ${error?.message || 'errore'}`;
    notify(message, 'error');
    return false;
  }
}

export function bindAliasFilters(root, onFilterChange) {
  const bindings = createViewBindings(root);
  const update = (_event, control) => onFilterChange(control.dataset.iaFilter, control.value);
  bindings.delegate('input', 'input[data-ia-filter]', update);
  bindings.delegate('change', 'select[data-ia-filter]', update);
  return bindings.destroy;
}
