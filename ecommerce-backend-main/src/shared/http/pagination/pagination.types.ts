import { FilterOperation, SortOrder } from './pagination.constants';

/** Single filter item */
export interface Filter {
  field: string;
  value: unknown;
  operation: FilterOperation;
}

/** Sort item structure */
export interface SortItem {
  field: string;
  order: SortOrder;
}

/** Prisma orderBy type */
export type PrismaOrderBy = Record<string, SortOrder>[];

/** Prisma where condition */
export type PrismaWhereCondition = Record<string, unknown> | null;

/** Paginated response structure */
export interface PaginatedResponse<T> {
  items: T[];
  totalItems: number;
  page: number;
  size: number;
  totalPages: number;
  hasMore: boolean;
}

/** Pagination query params */
export interface PaginationParams {
  page: number;
  size: number;
}

/** Full query params with filters and sorting */
export interface QueryParams extends PaginationParams {
  filters: Filter[];
  sort: SortItem[];
}

/** Configuration for query builder */
export interface QueryBuilderConfig<TWhere = Record<string, unknown>> {
  page?: number;
  size?: number;
  sort?: string; // Sort string from query: "field:asc,field:desc"
  filters?: Filter[];
  allowedFilterFields?: string[];
  allowedSortFields?: string[];
  defaultSort?: SortItem[];
  baseWhere?: TWhere;
}
