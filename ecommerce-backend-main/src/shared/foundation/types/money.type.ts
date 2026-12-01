// src/shared/foundation/types/money.type.ts

/** ISO 4217 currency codes commonly used in ecommerce */
export type CurrencyCode = 'VND' | 'USD' | 'EUR' | 'JPY' | (string & {});

/**
 * Money value object.
 * All amounts are stored as integers in the smallest currency unit
 * (VND đồng, USD cents, EUR cents, JPY yen).
 */
export interface Money {
  /** Amount in smallest currency unit */
  amount: number;
  /** ISO 4217 currency code */
  currency: CurrencyCode;
}

/** Currency display configuration */
export interface CurrencyConfig {
  /** ISO 4217 code */
  code: CurrencyCode;
  /** Number of decimal places (VND=0, USD=2, JPY=0) */
  decimalPlaces: number;
  /** Currency symbol for display (₫, $, €, ¥) */
  symbol: string;
  /** Symbol position relative to amount */
  symbolPosition: 'prefix' | 'suffix';
  /** Thousands separator character */
  thousandsSeparator: string;
  /** Decimal separator character */
  decimalSeparator: string;
}

/** A single tax line item in a price breakdown */
export interface TaxLineItem {
  /** Tax name / label (e.g., 'VAT', 'GST') */
  name: string;
  /** Tax rate as decimal (0.10 = 10%) */
  rate: number;
  /** Calculated tax amount */
  amount: Money;
}

/** Full price breakdown for an order or line item */
export interface PriceBreakdown {
  subtotal: Money;
  discount: Money;
  tax: Money;
  taxLines: TaxLineItem[];
  shipping: Money;
  total: Money;
}
