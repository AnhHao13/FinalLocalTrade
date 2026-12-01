import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { Filter } from '../pagination.types';
import { filterByAllowedFields, parseFilters } from '../parsers/filter.parser';

/**
 * Extract and parse filters from query string
 *
 * Query format: filters[field][$operation]=value
 * - ?filters[name][$eq]=John
 * - ?filters[status][$in][0]=active&filters[status][$in][1]=pending
 * - ?filters[createdAt][$gte]=2024-01-01
 */
export const Filters = createParamDecorator(
  (allowedFields: string[] | undefined, ctx: ExecutionContext): Filter[] => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const queryString = request.originalUrl.split('?')[1] ?? '';

    const filters = parseFilters(queryString);
    return filterByAllowedFields(filters, allowedFields);
  },
);
