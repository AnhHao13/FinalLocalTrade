import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { SortItem } from '../pagination.types';
import { filterSortByAllowedFields, parseSort } from '../parsers/sort.parser';

/**
 * Extract and parse sort from query string
 *
 * Query format: sort=field:order,field:order
 * - ?sort=price:asc
 * - ?sort=createdAt:desc,name:asc
 */
export const Sort = createParamDecorator(
  (allowedFields: string[] | undefined, ctx: ExecutionContext): SortItem[] => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const sortString = request.query.sort as string | undefined;

    const sortItems = parseSort(sortString);
    return filterSortByAllowedFields(sortItems, allowedFields);
  },
);
