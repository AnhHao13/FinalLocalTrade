import { DEFAULT_SORT, PAGINATION_DEFAULTS } from '../pagination.constants';
import {
  Filter,
  PaginatedResponse,
  PrismaOrderBy,
  QueryBuilderConfig,
} from '../pagination.types';
import { filterByAllowedFields } from '../parsers/filter.parser';
import { parseSort } from '../parsers/sort.parser';
import { filtersToPrismaWhere } from '../strategies/filter.strategy';
import { sortToPrismaOrderBy } from '../strategies/sort.strategy';

const { PAGE, SIZE, MAX_SIZE } = PAGINATION_DEFAULTS;

/**
 * Calculate and validate pagination values
 */
function getPaginationValues(page: number, size: number) {
  const validPage = Math.max(page || PAGE, 1);
  const validSize = Math.min(Math.max(size || SIZE, 1), MAX_SIZE);

  return {
    page: validPage,
    size: validSize,
    skip: (validPage - 1) * validSize,
    take: validSize,
  };
}

/**
 * Calculate pagination metadata
 */
function getPaginationMeta(totalItems: number, page: number, size: number) {
  const totalPages = Math.ceil(totalItems / size) || 0;
  const hasMore = page < totalPages;
  return { totalPages, hasMore };
}

/**
 * PaginationQueryBuilder - Builder pattern for Prisma queries
 */
export class PaginationQueryBuilder<
  TWhere extends Record<string, unknown> = Record<string, unknown>,
> {
  public readonly page: number;
  public readonly size: number;
  public readonly skip: number;
  public readonly take: number;
  public readonly where: TWhere;
  public readonly orderBy: PrismaOrderBy;

  constructor(config: QueryBuilderConfig<TWhere>) {
    // Pagination values
    const pagination = getPaginationValues(
      config.page ?? PAGE,
      config.size ?? SIZE,
    );
    this.page = pagination.page;
    this.size = pagination.size;
    this.skip = pagination.skip;
    this.take = pagination.take;

    // Build where clause
    this.where = this.buildWhere(config);

    // Build orderBy clause
    this.orderBy = this.buildOrderBy(config);
  }

  /**
   * Build where clause from filters and base where
   */
  private buildWhere(config: QueryBuilderConfig<TWhere>): TWhere {
    const filters = this.processFilters(
      config.filters,
      config.allowedFilterFields,
    );

    const filterWhere = filters.length
      ? filtersToPrismaWhere<TWhere>(filters, config.allowedFilterFields)
      : {};

    return { ...config.baseWhere, ...filterWhere } as TWhere;
  }

  /**
   * Process and filter allowed fields
   */
  private processFilters(
    filters?: Filter[],
    allowedFields?: string[],
  ): Filter[] {
    if (!filters?.length) return [];
    return filterByAllowedFields(filters, allowedFields);
  }

  /**
   * Build orderBy from sort string or default sort
   */
  private buildOrderBy(config: QueryBuilderConfig<TWhere>): PrismaOrderBy {
    const sortItems = config.sort
      ? parseSort(config.sort)
      : (config.defaultSort ?? DEFAULT_SORT);

    return sortToPrismaOrderBy(sortItems, config.allowedSortFields);
  }

  /**
   * Create paginated response
   */
  createResponse<T>(items: T[], totalItems: number): PaginatedResponse<T> {
    const { totalPages, hasMore } = getPaginationMeta(
      totalItems,
      this.page,
      this.size,
    );

    return {
      items,
      totalItems,
      page: this.page,
      size: this.size,
      totalPages,
      hasMore,
    };
  }
}
