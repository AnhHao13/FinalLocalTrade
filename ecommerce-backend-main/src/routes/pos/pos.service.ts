import { Injectable } from '@nestjs/common';

import { OrderChannel, PosTabStatus } from '../../../generated/prisma/enums';
import { CACHE_KEYS } from 'src/shared/foundation';
import { isUniqueConstraintPrismaError } from 'src/shared/foundation';
import { CacheService, IdempotencyService } from 'src/shared/platform';
import { POS_DEFAULTS } from './pos.constant';
import { buildPosTabCode, buildScopedIdempotencyKey } from './pos.helper';

import { OrderService } from '../order/order.service';
import {
  CheckoutPosTabRequestType,
  CreatePosTabRequestType,
  UpsertPosTabItemRequestType,
} from './dto';
import { PosErrors } from './pos.exception';
import { PosRepository } from './pos.repo';

@Injectable()
export class PosService {
  constructor(
    private readonly posRepository: PosRepository,
    private readonly orderService: OrderService,
    private readonly idempotencyService: IdempotencyService,
    private readonly cacheService: CacheService,
  ) {}

  async getOpenTabs(userId: number) {
    return this.posRepository.listOpenTabs(userId);
  }

  async getTabById(userId: number, tabId: number) {
    const tab = await this.posRepository.findTabById(tabId);
    if (!tab || tab.createdById !== userId) {
      throw PosErrors.TabNotFound();
    }

    return tab;
  }

  async createTab(userId: number, data: CreatePosTabRequestType) {
    await this.assertShopOwnership(userId, data.shopId);
    const tab = await this.posRepository.createTab({
      code: buildPosTabCode(),
      shopId: data.shopId,
      name: data.name,
      customerId: data.customerId,
      note: data.note,
      createdById: userId,
    });

    return tab;
  }

  async upsertItem(
    userId: number,
    tabId: number,
    data: UpsertPosTabItemRequestType,
  ) {
    const tab = await this.getTabById(userId, tabId);
    if (tab.status !== PosTabStatus.OPEN) {
      throw PosErrors.TabAlreadyClosed();
    }

    const sku = await this.posRepository.findSkuWithSeller(data.skuId);
    if (!sku) {
      throw PosErrors.SkuNotFound();
    }

    if (sku.product.createdById !== tab.shop.userId) {
      throw PosErrors.SkuNotBelongToShop();
    }

    if (data.quantity > sku.stock) {
      throw PosErrors.StockExceeded();
    }

    await this.posRepository.upsertItem({
      tabId,
      skuId: data.skuId,
      quantity: data.quantity,
      unitPrice: sku.price,
      note: data.note,
    });

    return this.getTabById(userId, tabId);
  }

  async deleteItem(userId: number, tabId: number, skuId: number) {
    await this.getTabById(userId, tabId);
    await this.posRepository.deleteItem(tabId, skuId);
    return this.getTabById(userId, tabId);
  }

  async checkoutTab(
    userId: number,
    tabId: number,
    data: CheckoutPosTabRequestType,
  ) {
    const tab = await this.getTabById(userId, tabId);
    if (tab.status !== PosTabStatus.OPEN) {
      throw PosErrors.TabAlreadyCheckedOut();
    }

    const customerId = data.customerId ?? tab.customerId;
    if (!customerId) {
      throw PosErrors.CustomerRequired();
    }

    if (tab.items.length === 0) {
      throw PosErrors.TabEmpty();
    }

    const idempotencyKey = buildScopedIdempotencyKey(
      `pos:checkout:${tabId}`,
      data.idempotencyKey,
    );
    const idem = await this.idempotencyService.check(
      idempotencyKey,
      POS_DEFAULTS.ORDER_IDEMPOTENCY_TTL_SECONDS,
    );
    if (idem.isDuplicate && idem.cachedResult) {
      return idem.cachedResult;
    }
    if (idem.isDuplicate) {
      throw PosErrors.OrderAlreadyProcessing();
    }

    const customer = await this.posRepository.findCustomer(customerId);
    if (!customer) {
      throw PosErrors.CustomerNotFound();
    }

    try {
      const result = await this.orderService.createOrdersFromLines({
        userId: customerId,
        lines: tab.items.map((item) => ({
          skuId: item.skuId,
          quantity: item.quantity,
          skuValue: item.sku.value,
          skuPrice: item.unitPrice,
          image: item.sku.image,
          productId: item.sku.productId,
          productName: item.sku.product.name,
          translations: item.sku.product.productTranslations,
          sellerId: tab.shop.userId,
        })),
        receiver: {
          recipientName: customer.name,
          phoneNumber: customer.phoneNumber,
          detail: `${tab.shop.detail}, ${tab.shop.wardName}, ${tab.shop.districtName}, ${tab.shop.provinceName}`,
          wardName: tab.shop.wardName,
          districtName: tab.shop.districtName,
          provinceName: tab.shop.provinceName,
          countryCode: POS_DEFAULTS.COUNTRY_CODE,
          note: data.note ?? tab.note ?? undefined,
        },
        paymentMethod: data.paymentMethod,
        note: data.note ?? tab.note ?? undefined,
        channel: OrderChannel.POS,
        createdById: userId,
        idempotencyKey: data.idempotencyKey,
        posTabId: tabId,
      });

      await this.idempotencyService.save(
        idempotencyKey,
        result,
        POS_DEFAULTS.ORDER_IDEMPOTENCY_TTL_SECONDS,
      );
      await this.cacheService.invalidateByPrefix(CACHE_KEYS.order.PREFIX);
      return result;
    } catch (error) {
      await this.idempotencyService.release(idempotencyKey);

      if (isUniqueConstraintPrismaError(error)) {
        throw PosErrors.TabAlreadyCheckedOut();
      }

      throw error;
    }
  }

  private async assertShopOwnership(userId: number, shopId: number) {
    const shop = await this.posRepository.findShopByOwner(shopId, userId);
    if (!shop) {
      throw PosErrors.ShopNotFound();
    }
  }
}
