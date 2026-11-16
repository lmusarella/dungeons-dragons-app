import { searchSharedItems } from '../../library/itemLibraryApi.js';

export function createSearchItemsForAlias({ searchItems = searchSharedItems } = {}) {
  return async function searchItemsForAlias(query) {
    const result = await searchItems({ query, pageSize: 15 });
    return result.items;
  };
}

export const searchItemsForAlias = createSearchItemsForAlias();
