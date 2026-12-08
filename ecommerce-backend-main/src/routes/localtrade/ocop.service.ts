import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from 'generated/prisma/client';
import { RoleName, UserStatus } from 'src/shared/foundation';
import { EmailService, PrismaService } from 'src/shared/platform';

import type { OcopProductDto, OcopReviewDto, OcopSearchDto } from './ocop.dto';
import {
  parseEvidence,
  parsePhoto,
  type OcopEvidenceFile,
} from './ocop-evidence';

const productSelect = {
  id: true,
  name: true,
  basePrice: true,
  images: true,
  createdById: true,
  categories: { where: { deletedAt: null }, select: { id: true, name: true } },
  skus: {
    where: { deletedAt: null },
    orderBy: { id: 'asc' },
    select: { id: true, value: true, price: true, stock: true },
  },
  createdBy: { select: { shop: { select: { name: true } } } },
} satisfies Prisma.ProductSelect;

const publicSelect = {
  productId: true,
  producer: true,
  province: true,
  stars: true,
  certificate: true,
  description: true,
  publicCode: true,
  reviewedAt: true,
  product: { select: productSelect },
} satisfies Prisma.OcopSubmissionSelect;

const staffSelect = {
  ...publicSelect,
  status: true,
  reviewReason: true,
  updatedAt: true,
} satisfies Prisma.OcopSubmissionSelect;

const approved = {
  status: 'VERIFIED',
  product: { deletedAt: null, publishedAt: { not: null } },
} satisfies Prisma.OcopSubmissionWhereInput;

@Injectable()
export class OcopService {
  private readonly logger = new Logger(OcopService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly email: EmailService,
  ) {}

  async actor(id: number) {
    const user = await this.db.user.findFirst({
      where: { id, deletedAt: null, status: UserStatus.ACTIVE },
      select: {
        id: true,
        role: { select: { name: true, isActive: true } },
        userRoles: {
          select: { role: { select: { name: true, isActive: true } } },
        },
        shop: { select: { isActive: true, deletedAt: true, name: true } },
      },
    });
    if (!user)
      throw new ForbiddenException(
        'Tài khoản đang bị khóa hoặc chưa kích hoạt.',
      );
    const roleNames = [user.role, ...user.userRoles.map(({ role }) => role)]
      .filter(({ isActive }) => isActive)
      .map(({ name }) => name);
    return {
      id: user.id,
      admin: roleNames.includes(RoleName.Admin),
      seller:
        roleNames.includes(RoleName.Seller) &&
        user.shop?.isActive === true &&
        !user.shop.deletedAt,
      shopName: user.shop?.name,
    };
  }

  async list(query: OcopSearchDto) {
    const categoryId = query.categoryId;
    const where: Prisma.OcopSubmissionWhereInput = {
      ...approved,
      ...(query.province && {
        province: { equals: query.province, mode: 'insensitive' },
      }),
      ...(query.stars && { stars: { gte: query.stars } }),
      product: {
        ...approved.product,
        ...(query.search && {
          name: { contains: query.search, mode: 'insensitive' },
        }),
        ...(categoryId && {
          categories: { some: { id: categoryId, deletedAt: null } },
        }),
        ...((query.minPrice !== undefined || query.maxPrice !== undefined) && {
          basePrice: { gte: query.minPrice, lte: query.maxPrice },
        }),
      },
    };
    const orderBy: Prisma.OcopSubmissionOrderByWithRelationInput[] = {
      newest: [{ productId: 'desc' as const }],
      'price-asc': [
        { product: { basePrice: 'asc' as const } },
        { productId: 'desc' as const },
      ],
      'price-desc': [
        { product: { basePrice: 'desc' as const } },
        { productId: 'desc' as const },
      ],
      name: [{ product: { name: 'asc' as const } }],
      stars: [{ stars: 'desc' as const }, { productId: 'desc' as const }],
    }[query.sort];
    const take = 24;
    const [items, total] = await this.db.$transaction([
      this.db.ocopSubmission.findMany({
        where,
        select: publicSelect,
        orderBy,
        take,
        skip: (query.page - 1) * take,
      }),
      this.db.ocopSubmission.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: take };
  }

  async facets() {
    const [categories, provinces] = await Promise.all([
      this.db.category.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          logo: true,
          _count: {
            select: {
              products: {
                where: {
                  deletedAt: null,
                  publishedAt: { not: null },
                  ocop: { status: 'VERIFIED' },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.db.ocopSubmission.findMany({
        where: approved,
        distinct: ['province'],
        select: { province: true },
        orderBy: { province: 'asc' },
      }),
    ]);
    return {
      categories: categories.map(({ _count, ...item }) => ({
        ...item,
        productCount: _count.products,
      })),
      provinces: provinces.map(({ province }) => province),
    };
  }

  async detail(productId: number) {
    const item = await this.db.ocopSubmission.findFirst({
      where: { ...approved, productId },
      select: publicSelect,
    });
    if (!item)
      throw new NotFoundException(
        'Sản phẩm chưa được xác thực hoặc không tồn tại.',
      );
    const categoryIds = item.product.categories.map(({ id }) => id);
    const related = await this.db.ocopSubmission.findMany({
      where: {
        ...approved,
        productId: { not: productId },
        OR: [
          { province: item.province },
          { product: { categories: { some: { id: { in: categoryIds } } } } },
        ],
      },
      select: publicSelect,
      take: 8,
      orderBy: { reviewedAt: 'desc' },
    });
    const isInStock = item.product.skus.some(({ stock }) => stock > 0);
    return {
      ...item,
      related: isInStock
        ? related
        : related.filter(
            (other) =>
              other.province === item.province &&
              other.product.skus.some(({ stock }) => stock > 0),
          ),
    };
  }

  async lookup(code: string) {
    const item = await this.db.ocopSubmission.findFirst({
      where: { ...approved, publicCode: code },
      select: publicSelect,
    });
    if (!item)
      throw new NotFoundException(
        'Mã QR không hợp lệ hoặc sản phẩm chưa được xác thực.',
      );
    return item;
  }

  async staffList(userId: number, reviewQueue: boolean) {
    const actor = await this.actor(userId);
    if (reviewQueue ? !actor.admin : !actor.seller)
      throw new ForbiddenException();
    return this.db.ocopSubmission.findMany({
      where: {
        product: {
          deletedAt: null,
          ...(reviewQueue ? {} : { createdById: userId }),
        },
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      take: 100,
      select: staffSelect,
    });
  }

  async submit(
    userId: number,
    input: OcopProductDto,
    file?: OcopEvidenceFile,
    productId?: number,
    photoFile?: OcopEvidenceFile,
  ) {
    const actor = await this.actor(userId);
    if (!actor.seller)
      throw new ForbiddenException('Cần có gian hàng đang hoạt động.');
    const evidence = file
      ? parseEvidence(file)
      : productId
        ? undefined
        : parseEvidence();
    const photo = photoFile ? parsePhoto(photoFile) : undefined;
    const category = await this.db.category.findFirst({
      where: { id: input.categoryId, deletedAt: null },
      select: { id: true },
    });
    if (!category) throw new BadRequestException('Danh mục không tồn tại.');
    const proof = {
      producer: input.producer,
      province: input.province,
      stars: input.stars,
      certificate: input.certificate,
      description: input.description,
    };
    const info = {
      name: input.name,
      basePrice: input.price,
      virtualPrice: input.price,
    };
    return this.db.$transaction(async (tx) => {
      const image = photo
        ? `/api/localtrade/photos/${(await tx.productPhoto.create({ data: { ...photo, createdById: userId }, select: { id: true } })).id}`
        : input.image;
      if (productId) {
        const item = await tx.ocopSubmission.findFirst({
          where: {
            productId,
            product: { createdById: userId, deletedAt: null },
          },
          select: { productId: true },
        });
        if (!item) throw new NotFoundException();
        await tx.product.update({
          where: { id: productId },
          data: {
            ...info,
            ...(image ? { images: [image] } : {}),
            publishedAt: null,
            categories: { set: [{ id: category.id }] },
          },
        });
        await tx.sKU.updateMany({
          where: { productId, deletedAt: null },
          data: {
            price: input.price,
            ...(image ? { image } : {}),
            version: { increment: 1 },
          },
        });
        return tx.ocopSubmission.update({
          where: { productId },
          data: {
            ...proof,
            ...evidence,
            status: 'PENDING',
            reviewReason: null,
            reviewedAt: null,
            reviewedById: null,
          },
          select: staffSelect,
        });
      }

      if (!evidence) throw new BadRequestException('Thiếu tệp minh chứng.');
      const brandName = actor.shopName ?? 'LocalTrade OCOP';
      const brand =
        (await tx.brand.findFirst({
          where: { name: brandName, createdById: userId, deletedAt: null },
          select: { id: true },
        })) ??
        (await tx.brand.create({
          data: { name: brandName, logo: '', createdById: userId },
          select: { id: true },
        }));
      const product = await tx.product.create({
        data: {
          ...info,
          images: image ? [image] : [],
          brandId: brand.id,
          createdById: userId,
          variants: [],
          categories: { connect: { id: category.id } },
          skus: {
            create: {
              value: 'Mặc định',
              image: image ?? '',
              price: input.price,
              stock: input.stock,
              createdById: userId,
            },
          },
        },
        select: { id: true },
      });
      return tx.ocopSubmission.create({
        data: { productId: product.id, ...proof, ...evidence },
        select: staffSelect,
      });
    });
  }

  async photo(id: number) {
    const item = await this.db.productPhoto.findUnique({
      where: { id },
      select: { data: true, type: true },
    });
    if (!item) throw new NotFoundException();
    return item;
  }

  async evidence(userId: number, productId: number) {
    const actor = await this.actor(userId);
    const item = await this.db.ocopSubmission.findFirst({
      where: {
        productId,
        product: {
          deletedAt: null,
          ...(actor.admin ? {} : { createdById: userId }),
        },
      },
      select: { evidence: true, evidenceType: true },
    });
    if (!item) throw new NotFoundException();
    return item;
  }

  async review(userId: number, productId: number, input: OcopReviewDto) {
    if (!(await this.actor(userId)).admin) throw new ForbiddenException();
    const now = new Date();
    const item = await this.db.$transaction(async (tx) => {
      const locked = await tx.product.updateMany({
        where: { id: productId, deletedAt: null, ocop: { status: 'PENDING' } },
        data: { publishedAt: input.decision === 'VERIFIED' ? now : null },
      });
      if (!locked.count)
        throw new ConflictException('Hồ sơ không còn ở trạng thái chờ duyệt.');
      const current = await tx.ocopSubmission.findUniqueOrThrow({
        where: { productId },
        select: { publicCode: true },
      });
      const proof = await tx.ocopSubmission.updateMany({
        where: { productId, status: 'PENDING' },
        data: {
          status: input.decision,
          reviewedById: userId,
          reviewedAt: now,
          reviewReason: input.decision === 'REJECTED' ? input.reason : null,
          publicCode:
            input.decision === 'VERIFIED'
              ? (current.publicCode ?? randomUUID())
              : current.publicCode,
        },
      });
      if (!proof.count) throw new ConflictException('Hồ sơ đã được xử lý.');
      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        select: { name: true, createdBy: { select: { email: true } } },
      });
    });
    const message =
      input.decision === 'VERIFIED'
        ? 'Sản phẩm đã được xác thực OCOP.'
        : (input.reason ?? 'Sản phẩm bị từ chối.');
    void this.email
      .sendNotice(
        item.createdBy.email,
        `Kết quả kiểm duyệt: ${item.name}`,
        message,
      )
      .catch((error: unknown) =>
        this.logger.warn(
          `Không gửi được kết quả kiểm duyệt #${productId}: ${String(error)}`,
        ),
      );
    return { productId, status: input.decision };
  }

  async adjustStock(userId: number, productId: number, delta: number) {
    const actor = await this.actor(userId);
    if (!actor.seller && !actor.admin) throw new ForbiddenException();
    const changed = await this.db.sKU.updateMany({
      where: {
        productId,
        deletedAt: null,
        ...(delta < 0 && { stock: { gte: -delta } }),
        product: {
          deletedAt: null,
          ocop: { isNot: null },
          ...(actor.admin ? {} : { createdById: userId }),
        },
      },
      data: { stock: { increment: delta }, version: { increment: 1 } },
    });
    if (!changed.count)
      throw new ConflictException(
        'Sản phẩm không khả dụng hoặc lượng xuất vượt tồn kho.',
      );
    return { productId };
  }

  async archive(userId: number, productId: number) {
    const actor = await this.actor(userId);
    if (!actor.seller && !actor.admin) throw new ForbiddenException();
    const changed = await this.db.product.updateMany({
      where: {
        id: productId,
        deletedAt: null,
        ocop: { isNot: null },
        ...(actor.admin ? {} : { createdById: userId }),
      },
      data: { deletedAt: new Date(), publishedAt: null, deletedById: userId },
    });
    if (!changed.count) throw new NotFoundException();
    return { productId };
  }
}
