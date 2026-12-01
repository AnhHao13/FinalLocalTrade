import { SortOrder } from '../pagination.constants';
import { SortItem } from '../pagination.types';

/**
 * Parse sort query string
 */
export function parseSort(sortString?: string): SortItem[] {
  if (!sortString?.trim()) return [];

  return sortString
    .split(',')
    .map((item) => {
      const [field, direction] = item.trim().split(':');
      if (!field) return null;

      const order: SortOrder =
        direction?.toLowerCase() === 'desc' ? 'desc' : 'asc';
      return { field, order };
    })
    .filter((item): item is SortItem => item !== null);
}

/**
 * Filter sort items by allowed fields
 */
export function filterSortByAllowedFields(
  sortItems: SortItem[],
  allowedFields?: string[],
): SortItem[] {
  if (!allowedFields?.length) return sortItems;
  return sortItems.filter((item) => allowedFields.includes(item.field));
}
