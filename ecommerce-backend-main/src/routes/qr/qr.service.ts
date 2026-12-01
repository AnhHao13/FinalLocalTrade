import * as crypto from 'crypto';
import { Injectable } from '@nestjs/common';

import { QRCodeType } from 'src/shared/foundation';
import { QRRepository } from './qr.repo';
import { QRErrors } from './qr.exception';

import { GenerateQRCodeDto } from './dto/qr.dto';

@Injectable()
export class QRService {
  constructor(private readonly qrRepo: QRRepository) {}

  // ─── Generate QR code for an entity ─────────────────────────────────────

  async generate(dto: GenerateQRCodeDto, userId: number) {
    const now = new Date();
    // Check if active QR already exists for this type + referenceId
    const existing = await this.qrRepo.findActiveQR(
      dto.type as QRCodeType,
      String(dto.referenceId),
      now,
    );

    if (existing) return existing;

    // Generate unique code: TYPE-ID-RANDOM
    const code = [
      dto.type,
      dto.referenceId,
      crypto.randomBytes(6).toString('hex').toUpperCase(),
    ].join('-');

    return this.qrRepo.createQR(
      dto.type as QRCodeType,
      String(dto.referenceId),
      code,
      dto.expiresAt ? new Date(dto.expiresAt) : null,
      userId,
    );
  }

  // ─── Resolve entity from QR code ─────────────────────────────────────────

  async resolve(code: string) {
    const now = new Date();
    const qr = await this.qrRepo.resolveQR(code.toUpperCase(), now);

    if (!qr) {
      throw QRErrors.NotFound();
    }

    const referenceId = Number(qr.referenceId);

    switch (qr.type) {
      case QRCodeType.PRODUCT_SKU: {
        const sku = await this.qrRepo.resolveSKU(referenceId);
        return { type: qr.type, referenceId, entity: sku };
      }
      case QRCodeType.USER_IDENTITY: {
        const user = await this.qrRepo.resolveUser(referenceId);
        return { type: qr.type, referenceId, entity: user };
      }
      case QRCodeType.SHOP: {
        const shop = await this.qrRepo.resolveShop(referenceId);
        return { type: qr.type, referenceId, entity: shop };
      }
      case QRCodeType.ATTENDANCE: {
        // Returns shop info for clock-in
        const shop = await this.qrRepo.resolveAttendanceShop(referenceId);
        return { type: qr.type, referenceId, entity: shop, action: 'CLOCK_IN' };
      }
      default:
        return { type: qr.type, referenceId, entity: null };
    }
  }

  // ─── Deactivate a QR code ─────────────────────────────────────────────────

  deactivate(code: string) {
    return this.qrRepo.deactivateQR(code.toUpperCase());
  }
}
