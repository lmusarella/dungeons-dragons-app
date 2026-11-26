/** Restituisce il primo campo presente, considerando assenti null, undefined e stringa vuota. */
export function firstPresent(source, ...keys) {
  return keys
    .map((key) => source?.[key])
    .find((value) => value !== undefined && value !== null && value !== '');
}

