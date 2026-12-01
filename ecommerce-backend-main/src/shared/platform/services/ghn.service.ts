import { Injectable, Logger } from '@nestjs/common';
import { envConfig } from '../config';

// ─── GHN API Response Types ──────────────────────────────────────

export interface GhnApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface GhnProvince {
  ProvinceID: number;
  ProvinceName: string;
  NameExtension: string[];
  Code: string;
}

export interface GhnDistrict {
  DistrictID: number;
  ProvinceID: number;
  DistrictName: string;
  Code: string;
  Type: number;
  SupportType: number;
  NameExtension: string[];
}

export interface GhnWard {
  WardCode: string;
  DistrictID: number;
  WardName: string;
  NameExtension: string[];
  SupportType: number;
}

export interface GhnCreateShopRequest {
  district_id: number;
  ward_code: string;
  name: string;
  phone: string;
  address: string;
}

export interface GhnCreateShopResponse {
  shop_id: number;
}

export interface GhnCalculateFeeRequest {
  from_district_id: number;
  from_ward_code: string;
  to_district_id: number;
  to_ward_code: string;
  service_type_id: number;
  weight: number; // gram
  length?: number; // cm
  width?: number; // cm
  height?: number; // cm
  insurance_value?: number; // VND
}

export interface GhnCalculateFeeResponse {
  total: number;
  service_fee: number;
  insurance_fee: number;
}

export interface GhnServiceType {
  service_id: number;
  short_name: string;
  service_type_id: number;
}

// ─── GHN Service ─────────────────────────────────────────────────

@Injectable()
export class GhnService {
  private readonly logger = new Logger(GhnService.name);
  private readonly apiUrl: string;
  private readonly token: string | undefined;
  private readonly shopId?: string;
  private readonly isConfigured: boolean;

  constructor() {
    this.apiUrl = envConfig.GHN_API_URL;
    this.token = envConfig.GHN_API_TOKEN;
    this.shopId = envConfig.GHN_SHOP_ID;
    this.isConfigured = !!this.token;

    if (this.isConfigured) {
      this.logger.log(`GHN service initialized (API: ${this.apiUrl})`);
    } else {
      this.logger.warn(
        'GHN API token not configured — shipping features will be unavailable',
      );
    }
  }

  // ─── Master Data ────────────────────────────────────────────────

  /** Get all provinces from GHN */
  async getProvinces(): Promise<GhnProvince[]> {
    const result = await this.request<GhnProvince[]>(
      '/master-data/province',
      'GET',
    );
    return result ?? [];
  }

  /** Get districts by province ID from GHN */
  async getDistricts(provinceId: number): Promise<GhnDistrict[]> {
    const result = await this.request<GhnDistrict[]>(
      '/master-data/district',
      'POST',
      { province_id: provinceId },
    );
    return result ?? [];
  }

  /** Get wards by district ID from GHN */
  async getWards(districtId: number): Promise<GhnWard[]> {
    const result = await this.request<GhnWard[]>('/master-data/ward', 'POST', {
      district_id: districtId,
    });
    return result ?? [];
  }

  // ─── Shop Management ───────────────────────────────────────────

  /** Create a new shop (store) on GHN */
  async createShop(data: GhnCreateShopRequest): Promise<number | null> {
    const result = await this.request<GhnCreateShopResponse>(
      '/v2/shop/register',
      'POST',
      data,
    );
    return result?.shop_id ?? null;
  }

  // ─── Shipping ───────────────────────────────────────────────────

  /** Get available shipping services between two addresses */
  async getAvailableServices(
    fromDistrictId: number,
    toDistrictId: number,
    shopId?: number,
  ): Promise<GhnServiceType[]> {
    const result = await this.request<GhnServiceType[]>(
      '/v2/shipping-order/available-services',
      'POST',
      {
        shop_id: shopId ?? (this.shopId ? Number(this.shopId) : undefined),
        from_district: fromDistrictId,
        to_district: toDistrictId,
      },
    );
    return result ?? [];
  }

  /** Calculate shipping fee */
  async calculateFee(
    data: GhnCalculateFeeRequest,
    shopId?: number,
  ): Promise<GhnCalculateFeeResponse | null> {
    return this.request<GhnCalculateFeeResponse>(
      '/v2/shipping-order/fee',
      'POST',
      data,
      shopId,
    );
  }

  // ─── HTTP Client ────────────────────────────────────────────────

  private async request<T>(
    path: string,
    method: 'GET' | 'POST',
    body?: object,
    shopId?: number,
  ): Promise<T | null> {
    if (!this.isConfigured) {
      this.logger.warn(`GHN API ${path} skipped — token not configured`);
      return null;
    }

    const url = `${this.apiUrl}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Token: this.token!,
    };

    // Some endpoints require ShopId header
    if (shopId) {
      headers['ShopId'] = String(shopId);
    } else if (this.shopId) {
      headers['ShopId'] = this.shopId;
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      const json = (await response.json()) as GhnApiResponse<T>;

      if (json.code !== 200) {
        this.logger.warn(
          `GHN API ${path} failed: code=${json.code} message=${json.message}`,
        );
        return null;
      }

      return json.data;
    } catch (error) {
      this.logger.error(`GHN API ${path} error: ${(error as Error).message}`);
      return null;
    }
  }
}
