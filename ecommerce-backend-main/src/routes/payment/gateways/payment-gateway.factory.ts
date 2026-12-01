import { Injectable } from '@nestjs/common';

import { MoMoGateway } from './momo.gateway';
import { SePayGateway } from './sepay.gateway';
import { VNPayGateway } from './vnpay.gateway';
import type { IPaymentGateway } from './payment-gateway.interface';
import { PaymentErrors } from '../payment.exception';

export type GatewayName = 'MOMO' | 'VNPAY' | 'SEPAY' | 'BANK_TRANSFER';

/**
 * Factory for resolving the correct payment gateway strategy by name.
 * Add new gateways here following Open/Closed principle.
 */
@Injectable()
export class PaymentGatewayFactory {
  private readonly gateways: Map<string, IPaymentGateway>;

  constructor(
    private readonly moMoGateway: MoMoGateway,
    private readonly vnPayGateway: VNPayGateway,
    private readonly sePayGateway: SePayGateway,
  ) {
    const entries: [string, IPaymentGateway][] = [
      ['MOMO', moMoGateway],
      ['VNPAY', vnPayGateway],
      ['SEPAY', sePayGateway],
      ['BANK_TRANSFER', sePayGateway],
    ];
    this.gateways = new Map<string, IPaymentGateway>(entries);
  }

  resolve(gateway: GatewayName): IPaymentGateway {
    const instance = this.gateways.get(gateway);
    if (!instance) throw PaymentErrors.UnsupportedGateway();
    return instance;
  }

  all(): IPaymentGateway[] {
    return [this.moMoGateway, this.vnPayGateway, this.sePayGateway];
  }
}
