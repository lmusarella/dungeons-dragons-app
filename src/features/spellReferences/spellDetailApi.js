import { spellAliasesRepository } from './services/spellAliases.repository.js';

/** Dettaglio completo degli incantesimi tramite UUID di shared_spells. */
export async function fetchSharedSpellsByIds(ids = []) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (!unique.length) return [];
  return spellAliasesRepository.fetchSharedSpellsByIds(unique);
}
