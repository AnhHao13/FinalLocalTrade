import { Injectable } from '@nestjs/common';

import { PosTabStatus } from 'src/shared/foundation';
import { PrismaService } from 'src/shared/platform';

@Injectable()
export class PosRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private readonly tabInclude = {
    shop: true,
    customer: {
      select: { id: true, name: true, phoneNumber: true, email: true },
    },
    items: {
      orderBy: { id: 'asc' as const },
      include: {
        sku: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                createdById: true,
                productTranslations: {
                  where: { deletedAt: null },
                  orderBy: { languageId: 'asc' as const },
                },
              },
            },
          },
        },
      },
    },
  };

  // ─── Tab Queries ──────────────────────────────────────────────────

  /** List all OPEN tabs created by a specific user */
  async listOpenTabs(userId: number) {
    return this.prismaService.posTab.findMany({
      where: {
        createdById: userId,
        status: PosTabStatus.OPEN,
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      include: this.tabInclude,
    });
  }

  /** Find a tab by ID with full details (shop, customer, items) */
  async findTabById(tabId: number) {
    return this.prismaService.posTab.findUnique({
      where: { id: tabId },
      include: this.tabInclude,
    });
  }

  // ─── Tab Commands ─────────────────────────────────────────────────

  /** Create a new POS tab */
  async createTab(data: {
    code: string;
    shopId: number;
    name: string;
    customerId?: number;
    note?: string;
    createdById: number;
  }) {
    return this.prismaService.posTab.create({
      data,
      include: this.tabInclude,
    });
  }

  /** Add or update an item in a POS tab */
  async upsertItem(data: {
    tabId: number;
    skuId: number;
    quantity: number;
    unitPrice: number;
    note?: string;
  }) {
    return this.prismaService.posTabItem.upsert({
      where: {
        tabId_skuId: {
          tabId: data.tabId,
          skuId: data.skuId,
        },
      },
      update: {
        quantity: data.quantity,
        unitPrice: data.unitPrice,
        note: data.note,
      },
      create: data,
    });
  }

  /** Remove an item from a POS tab */
  async deleteItem(tabId: number, skuId: number) {
    return this.prismaService.posTabItem.delete({
      where: {
        tabId_skuId: {
          tabId,
          skuId,
        },
      },
    });
  }

  // ─── Lookup Queries ───────────────────────────────────────────────

  /** Find an active SKU with its product's seller info */
  async findSkuWithSeller(skuId: number) {
    return this.prismaService.sKU.findFirst({
      where: {
        id: skuId,
        deletedAt: null,
        product: {
          deletedAt: null,
        },
      },
      include: {
        product: {
          select: { createdById: true },
        },
      },
    });
  }

  /** Find a customer by ID */
  async findCustomer(customerId: number) {
    return this.prismaService.user.findFirst({
      where: { id: customerId, deletedAt: null },
      select: { id: true, name: true, phoneNumber: true },
    });
  }

  /** Verify that a shop belongs to a specific user */
  async findShopByOwner(shopId: number, userId: number) {
    return this.prismaService.shop.findFirst({
      where: {
        id: shopId,
        deletedAt: null,
        userId,
      },
      select: { id: true },
    });
  }
}

