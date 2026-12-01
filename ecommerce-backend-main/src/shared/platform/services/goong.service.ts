import { Injectable, Logger } from '@nestjs/common';
import { envConfig } from '../config';

// ─── Goong API Response Types ────────────────────────────────────

export interface GoongPrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  compound: {
    district: string;
    commune: string;
    province: string;
  };
}

export interface GoongAutoCompleteResponse {
  predictions: GoongPrediction[];
  status: string;
}

export interface GoongLocation {
  lat: number;
  lng: number;
}

export interface GoongAddressComponent {
  long_name: string;
  short_name: string;
}

export interface GoongPlaceDetailResult {
  place_id: string;
  formatted_address: string;
  geometry: {
    location: GoongLocation;
  };
  compound: {
    district: string;
    commune: string;
    province: string;
  };
  name: string;
}

export interface GoongPlaceDetailResponse {
  result: GoongPlaceDetailResult;
  status: string;
}

export interface GoongGeocodeResult {
  formatted_address: string;
  geometry: {
    location: GoongLocation;
  };
  address_components: GoongAddressComponent[];
  place_id: string;
}

export interface GoongGeocodeResponse {
  results: GoongGeocodeResult[];
  status: string;
}

// ─── Goong Service ───────────────────────────────────────────────

@Injectable()
export class GoongService {
  private readonly logger = new Logger(GoongService.name);
  private readonly apiKey: string | undefined;
  private readonly baseUrl = 'https://rsapi.goong.io';

  constructor() {
    this.apiKey = envConfig.GOONG_API_KEY;

    if (this.apiKey) {
      this.logger.log('Goong Maps service initialized');
    } else {
      this.logger.warn(
        'Goong API key not configured — address autocomplete will be unavailable',
      );
    }
  }

  /** Check if Goong API is configured */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Search for address suggestions (autocomplete).
   * @param input - Search query text
   * @param location - Optional lat,lng to bias results (e.g. "21.013715,105.798286")
   * @param limit - Max number of results (default: 10)
   */
  async autocomplete(
    input: string,
    location?: string,
    limit = 10,
  ): Promise<GoongPrediction[]> {
    if (!this.apiKey) return [];

    const params = new URLSearchParams({
      api_key: this.apiKey,
      input,
      limit: String(limit),
    });

    if (location) {
      params.set('location', location);
    }

    const result = await this.request<GoongAutoCompleteResponse>(
      `/Place/AutoComplete?${params.toString()}`,
    );

    return result?.predictions ?? [];
  }

  /**
   * Get detailed information about a place by its place_id.
   * @param placeId - Goong place_id from autocomplete results
   */
  async getPlaceDetail(
    placeId: string,
  ): Promise<GoongPlaceDetailResult | null> {
    if (!this.apiKey) return null;

    const params = new URLSearchParams({
      api_key: this.apiKey,
      place_id: placeId,
    });

    const result = await this.request<GoongPlaceDetailResponse>(
      `/Place/Detail?${params.toString()}`,
    );

    return result?.result ?? null;
  }

  /**
   * Geocode an address string to coordinates.
   * @param address - Full address string to look up
   */
  async geocode(address: string): Promise<GoongGeocodeResult[]> {
    if (!this.apiKey) return [];

    const params = new URLSearchParams({
      api_key: this.apiKey,
      address,
    });

    const result = await this.request<GoongGeocodeResponse>(
      `/Geocode?${params.toString()}`,
    );

    return result?.results ?? [];
  }

  /**
   * Reverse geocode coordinates to address.
   * @param lat - Latitude
   * @param lng - Longitude
   */
  async reverseGeocode(
    lat: number,
    lng: number,
  ): Promise<GoongGeocodeResult[]> {
    if (!this.apiKey) return [];

    const params = new URLSearchParams({
      api_key: this.apiKey,
      latlng: `${lat},${lng}`,
    });

    const result = await this.request<GoongGeocodeResponse>(
      `/Geocode?${params.toString()}`,
    );

    return result?.results ?? [];
  }

  // ─── HTTP Client ────────────────────────────────────────────────

  private async request<T>(path: string): Promise<T | null> {
    const url = `${this.baseUrl}${path}`;
    const endpoint = path.split('?')[0];

    try {
      const response = await fetch(url);

      if (!response.ok) {
        this.logger.warn(
          `Goong API ${endpoint} HTTP error: ${response.status} ${response.statusText}`,
        );
        return null;
      }

      const json = (await response.json()) as T & { status: string };

      if (json.status !== 'OK' && json.status !== 'ZERO_RESULTS') {
        this.logger.warn(`Goong API ${endpoint} failed: status=${json.status}`);
        return null;
      }

      return json;
    } catch (error) {
      this.logger.error(
        `Goong API ${endpoint} error: ${(error as Error).message}`,
      );
      return null;
    }
  }
}
