import { PrismaOrderBy, SortItem } from '../pagination.types';

/**
 * Convert sort items to Prisma orderBy format
 */
export function sortToPrismaOrderBy(
  sortItems: SortItem[],
  allowedFields?: string[],
): PrismaOrderBy {
  return sortItems
    .filter((item) => !allowedFields || allowedFields.includes(item.field))
    .map((item) => ({ [item.field]: item.order }));
}
