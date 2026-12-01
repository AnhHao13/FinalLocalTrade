/** Default pagination values */
export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  SIZE: 10,
  MAX_SIZE: 100,
} as const;

/** Default sort - newest first */
export const DEFAULT_SORT = [{ field: 'createdAt', order: 'desc' as const }];

/** Filter operations enum */
export enum FilterOperation {
  Equal = '$eq',
  EqualInsensitive = '$eqi',
  NotEqual = '$ne',
  LessThan = '$lt',
  LessThanOrEqual = '$lte',
  GreaterThan = '$gt',
  GreaterThanOrEqual = '$gte',
  In = '$in',
  NotIn = '$notIn',
  Contains = '$contains',
  NotContains = '$notContains',
  IsNull = '$null',
  IsNotNull = '$notNull',
  StartsWith = '$startsWith',
  EndsWith = '$endsWith',
  Search = '$search',
}

/** Map string keys to FilterOperation enum */
export const FILTER_OPERATION_MAP: Record<string, FilterOperation> = {
  $eq: FilterOperation.Equal,
  $eqi: FilterOperation.EqualInsensitive,
  $ne: FilterOperation.NotEqual,
  $lt: FilterOperation.LessThan,
  $lte: FilterOperation.LessThanOrEqual,
  $gt: FilterOperation.GreaterThan,
  $gte: FilterOperation.GreaterThanOrEqual,
  $in: FilterOperation.In,
  $notIn: FilterOperation.NotIn,
  $contains: FilterOperation.Contains,
  $notContains: FilterOperation.NotContains,
  $null: FilterOperation.IsNull,
  $notNull: FilterOperation.IsNotNull,
  $startsWith: FilterOperation.StartsWith,
  $endsWith: FilterOperation.EndsWith,
  $search: FilterOperation.Search,
};

/** Sort direction */
export type SortOrder = 'asc' | 'desc';
