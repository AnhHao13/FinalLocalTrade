import { FilterOperation, FILTER_OPERATION_MAP } from '../pagination.constants';
import { Filter } from '../pagination.types';

/** Pattern: filters[field][$operation]=value */
const FILTER_REGEX = /filters\[([^\]]+)\]\[([^\]]+)\]=([^&]*)/g;

/** Pattern for array operations: $in[0], $in[1], etc. */
const ARRAY_OP_REGEX = /^(\$\w+)\[\d+\]$/;

/**
 * Parse filter operation string to enum
 */
function parseOperation(key: string): FilterOperation | null {
  return FILTER_OPERATION_MAP[key] ?? null;
}

/**
 * Parse URL query string to extract filters
 */
export function parseFilters(queryString: string): Filter[] {
  if (!queryString) return [];

  const decoded = decodeURIComponent(queryString);
  const filters: Filter[] = [];
  const arrayFiltersMap = new Map<
    string,
    { values: string[]; operation: FilterOperation }
  >();

  for (const match of decoded.matchAll(FILTER_REGEX)) {
    const [, field, operationStr, value] = match;

    // Check for array operation format (e.g., $in[0])
    const arrayMatch = operationStr.match(ARRAY_OP_REGEX);

    if (arrayMatch) {
      const operation = parseOperation(arrayMatch[1]);
      if (!operation) continue;

      const key = `${field}:${arrayMatch[1]}`;
      const existing = arrayFiltersMap.get(key);

      if (existing) {
        existing.values.push(value);
      } else {
        arrayFiltersMap.set(key, { values: [value], operation });
      }
    } else {
      const operation = parseOperation(operationStr);
      if (!operation) continue;

      filters.push({ field, value, operation });
    }
  }

  // Convert accumulated array filters to Filter objects
  for (const [key, { values, operation }] of arrayFiltersMap) {
    const field = key.split(':')[0];
    filters.push({ field, value: values, operation });
  }

  return filters;
}

/**
 * Filter array by allowed fields
 */
export function filterByAllowedFields(
  filters: Filter[],
  allowedFields?: string[],
): Filter[] {
  if (!allowedFields?.length) return filters;
  return filters.filter((f) => allowedFields.includes(f.field));
}
