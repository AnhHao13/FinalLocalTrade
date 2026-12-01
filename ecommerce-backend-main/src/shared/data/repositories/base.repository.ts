import { PrismaService } from '../../platform/services/prisma.service';
import {
  Filter,
  PaginatedResponse,
  PaginationQueryBuilder,
  PaginationWithSortType,
} from '../../http/pagination';

/**
 * Configuration for a BaseRepository subclass.
 * Each domain repository provides its own allowed filter/sort fields.
 */
export interface BaseRepositoryConfig {
  allowedFilterFields?: string[];
  allowedSortFields?: string[];
}

interface SoftDeleteModelDelegate<
  TModel,
  TCreate extends Record<string, unknown>,
  TUpdate extends Record<string, unknown>,
> {
  findUnique(args: { where: Record<string, unknown> }): Promise<TModel | null>;
  findMany(args: {
    where: Record<string, unknown>;
    orderBy?: unknown;
    skip?: number;
    take?: number;
  }): Promise<TModel[]>;
  count(args: { where: Record<string, unknown> }): Promise<number>;
  create(args: { data: TCreate & { createdById: number } }): Promise<TModel>;
  update(args: {
    where: Record<string, unknown>;
    data:
      | (TUpdate & { updatedById: number })
      | { deletedAt: Date; deletedById: number };
  }): Promise<TModel>;
  delete(args: { where: Record<string, unknown> }): Promise<TModel>;
}

/**
 * Abstract base repository providing DRY CRUD + soft-delete + pagination.
 *
 * `TModel` = the Prisma delegate's return type (e.g. PermissionType)
 * `TCreate` = the shape accepted by `create`
 * `TUpdate` = the shape accepted by `update`
 *
 * Subclasses only need to set `modelName` and optionally override methods
 * for custom includes/selects.
 */
export abstract class BaseRepository<
  TModel extends Record<string, unknown>,
  TCreate extends Record<string, unknown> = Record<string, unknown>,
  TUpdate extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Prisma model delegate name — must match `this.prismaService[modelName]` */
  protected abstract readonly modelName: string;

  protected readonly config: BaseRepositoryConfig;

  constructor(
    protected readonly prismaService: PrismaService,
    config: BaseRepositoryConfig = {},
  ) {
    this.config = config;
  }

  /** Convenience accessor for the Prisma delegate */
  protected get model(): SoftDeleteModelDelegate<TModel, TCreate, TUpdate> {
    const delegate = Reflect.get(this.prismaService, this.modelName);

    if (!delegate || typeof delegate !== 'object') {
      throw new Error(`Prisma delegate "${this.modelName}" is not available`);
    }

    return delegate as SoftDeleteModelDelegate<TModel, TCreate, TUpdate>;
  }

  // ─── Read ──────────────────────────────────────────────────────────

  findById(id: number | string): Promise<TModel | null> {
    return this.model.findUnique({
      where: { id, deletedAt: null },
    });
  }

  async list(
    query: PaginationWithSortType,
    filters: Filter[] = [],
  ): Promise<PaginatedResponse<TModel>> {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: this.config.allowedFilterFields,
      allowedSortFields: this.config.allowedSortFields,
      baseWhere: { deletedAt: null },
    });

    const [items, totalItems] = await Promise.all([
      this.model.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
      }),
      this.model.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  // ─── Write ─────────────────────────────────────────────────────────

  create({
    data,
    createdById,
  }: {
    data: TCreate;
    createdById: number;
  }): Promise<TModel> {
    return this.model.create({
      data: { ...data, createdById },
    });
  }

  update({
    id,
    data,
    updatedById,
  }: {
    id: number | string;
    data: TUpdate;
    updatedById: number;
  }): Promise<TModel> {
    return this.model.update({
      where: { id, deletedAt: null },
      data: { ...data, updatedById },
    });
  }

  // ─── Delete (soft by default) ──────────────────────────────────────

  delete(
    { id, deletedById }: { id: number | string; deletedById: number },
    isHardDelete = false,
  ): Promise<TModel> {
    if (isHardDelete) {
      return this.model.delete({ where: { id } });
    }

    return this.model.update({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), deletedById },
    });
  }
}
