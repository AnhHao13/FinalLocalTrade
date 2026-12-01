import { FilterOperation } from '../pagination.constants';
import { Filter, PrismaWhereCondition } from '../pagination.types';

/** Strategy interface for filter conversion */
type FilterStrategy = (value: unknown) => PrismaWhereCondition;

/** Strategy map: operation -> conversion function */
const FILTER_STRATEGIES: Record<FilterOperation, FilterStrategy> = {
  [FilterOperation.Equal]: (value) => ({ equals: value }),

  [FilterOperation.EqualInsensitive]: (value) => ({
    equals: value,
    mode: 'insensitive',
  }),

  [FilterOperation.NotEqual]: (value) => ({ not: value }),

  [FilterOperation.LessThan]: (value) => ({ lt: value }),

  [FilterOperation.LessThanOrEqual]: (value) => ({ lte: value }),

  [FilterOperation.GreaterThan]: (value) => ({ gt: value }),

  [FilterOperation.GreaterThanOrEqual]: (value) => ({ gte: value }),

  [FilterOperation.In]: (value) => ({
    in: Array.isArray(value) ? value : [value],
  }),

  [FilterOperation.NotIn]: (value) => ({
    notIn: Array.isArray(value) ? value : [value],
  }),

  [FilterOperation.Contains]: (value) => ({
    contains: value,
    mode: 'insensitive',
  }),

  [FilterOperation.NotContains]: (value) => ({
    not: { contains: value, mode: 'insensitive' },
  }),

  [FilterOperation.IsNull]: () => null,

  [FilterOperation.IsNotNull]: () => ({ not: null }),

  [FilterOperation.StartsWith]: (value) => ({
    startsWith: value,
    mode: 'insensitive',
  }),

  [FilterOperation.EndsWith]: (value) => ({
    endsWith: value,
    mode: 'insensitive',
  }),

  [FilterOperation.Search]: (value) => ({
    contains: value,
    mode: 'insensitive',
  }),
};

/** Operations where numeric coercion is safe and expected */
const NUMERIC_OPERATIONS = new Set<FilterOperation>([
  FilterOperation.Equal,
  FilterOperation.NotEqual,
  FilterOperation.LessThan,
  FilterOperation.LessThanOrEqual,
  FilterOperation.GreaterThan,
  FilterOperation.GreaterThanOrEqual,
  FilterOperation.In,
  FilterOperation.NotIn,
]);

/**
 * Coerce string filter values to appropriate JS types.
 * - Booleans: always coerced ('true'/'false' → boolean)
 * - Numbers: only coerced for comparison operations ($lt, $lte, $gt, $gte)
 *   to avoid breaking string fields with numeric-looking values (e.g. phoneNumber)
 */
function coerceFilterValue(
  value: unknown,
  operation: FilterOperation,
): unknown {
  if (typeof value !== 'string') {
    if (Array.isArray(value))
      return value.map((v) => coerceFilterValue(v, operation));
    return value;
  }

  // Boolean coercion — always safe
  if (value === 'true') return true;
  if (value === 'false') return false;

  // Number coercion — only for comparison operations
  if (NUMERIC_OPERATIONS.has(operation)) {
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);
  }

  return value;
}

/**
 * Convert single filter to Prisma condition using strategy
 */
export function filterToCondition(filter: Filter): PrismaWhereCondition {
  const strategy = FILTER_STRATEGIES[filter.operation];
  const coerced = coerceFilterValue(filter.value, filter.operation);
  return strategy?.(coerced) ?? { equals: coerced };
}

/**
 * Convert filters array to Prisma where object
 */
export function filtersToPrismaWhere<T extends Record<string, unknown>>(
  filters: Filter[],
  allowedFields?: string[],
): Partial<T> {
  const where: Record<string, unknown> = {};

  for (const filter of filters) {
    if (allowedFields && !allowedFields.includes(filter.field)) {
      continue;
    }
    where[filter.field] = filterToCondition(filter);
  }

  return where as Partial<T>;
}
