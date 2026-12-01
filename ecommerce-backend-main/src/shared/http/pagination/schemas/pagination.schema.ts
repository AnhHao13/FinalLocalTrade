import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { FilterOperation, PAGINATION_DEFAULTS } from '../pagination.constants';

const { PAGE, SIZE, MAX_SIZE } = PAGINATION_DEFAULTS;

/**
 * Base pagination query schema
 */
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(PAGE),
  size: z.coerce.number().int().min(1).max(MAX_SIZE).optional().default(SIZE),
});

export type PaginationQueryType = z.infer<typeof PaginationQuerySchema>;
export class PaginationQueryDto extends createZodDto(PaginationQuerySchema) {}

/**
 * Sort query schema
 * Format: field:order,field:order (e.g., "price:asc,name:desc")
 */
export const SortQuerySchema = z.object({
  sort: z
    .string()
    .regex(/^(\w+:(asc|desc))(,\w+:(asc|desc))*$/, {
      message:
        'Sort format must be "field:asc" or "field:desc", comma-separated',
    })
    .optional(),
});

export type SortQueryType = z.infer<typeof SortQuerySchema>;
export class SortQueryDto extends createZodDto(SortQuerySchema) {}

/**
 * Filter schema for internal validation
 */
export const FilterSchema = z.object({
  field: z.string().min(1),
  value: z.unknown(),
  operation: z.nativeEnum(FilterOperation),
});

export type FilterSchemaType = z.infer<typeof FilterSchema>;

/**
 * Combined pagination with sort schema
 */
export const PaginationWithSortSchema =
  PaginationQuerySchema.merge(SortQuerySchema);

export type PaginationWithSortType = z.infer<typeof PaginationWithSortSchema>;
export class PaginationWithSortDto extends createZodDto(
  PaginationWithSortSchema,
) {}

/**
 * Factory to create paginated response schema
 *
 * @example
 * const UserListResponseSchema = createPaginatedResponseSchema(UserSchema);
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(
  itemSchema: T,
) {
  return z.object({
    items: z.array(itemSchema),
    totalItems: z.number().int().min(0),
    page: z.number().int().min(1),
    size: z.number().int().min(1),
    totalPages: z.number().int().min(0),
    hasMore: z.boolean(),
  });
}
