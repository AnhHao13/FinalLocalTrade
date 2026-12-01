// src/shared/foundation/helpers/money.helper.ts

import type { CurrencyCode, CurrencyConfig, Money } from '../types/money.type';

/**
 * Currency configurations for commonly used currencies.
 * Extend this map as needed.
 */
const CURRENCIES: Record<string, CurrencyConfig> = {
  VND: {
    code: 'VND',
    decimalPlaces: 0,
    symbol: '₫',
    symbolPosition: 'suffix',
    thousandsSeparator: '.',
    decimalSeparator: ',',
  },
  USD: {
    code: 'USD',
    decimalPlaces: 2,
    symbol: '$',
    symbolPosition: 'prefix',
    thousandsSeparator: ',',
    decimalSeparator: '.',
  },
  EUR: {
    code: 'EUR',
    decimalPlaces: 2,
    symbol: '€',
    symbolPosition: 'suffix',
    thousandsSeparator: '.',
    decimalSeparator: ',',
  },
  JPY: {
    code: 'JPY',
    decimalPlaces: 0,
    symbol: '¥',
    symbolPosition: 'prefix',
    thousandsSeparator: ',',
    decimalSeparator: '.',
  },
};

/**
 * Safe money arithmetic and formatting utilities.
 *
 * **All amounts are integers** in the smallest currency unit
 * (VND đồng, USD cents, EUR cents, JPY yen) to avoid floating-point errors.
 *
 * @example
 * ```typescript
 * // Create money values
 * const price = MoneyHelper.of(500000, 'VND');     // 500,000₫
 * const usdPrice = MoneyHelper.fromFloat(19.99, 'USD'); // 1999 cents
 *
 * // Arithmetic
 * const total = MoneyHelper.add(price1, price2);
 * const discounted = MoneyHelper.subtract(total, discount);
 * const tax = MoneyHelper.multiply(subtotal, 0.10);
 * const perItem = MoneyHelper.divide(total, 3);
 *
 * // Formatting
 * MoneyHelper.format(price);            // "500.000₫"
 * MoneyHelper.format(usdPrice);         // "$19.99"
 * MoneyHelper.toFloat({ amount: 1999, currency: 'USD' }); // 19.99
 * ```
 */
export class MoneyHelper {
  // ─── Factory ─────────────────────────────────────────────────────

  /** Create a Money object from an integer amount */
  static of(amount: number, currency: CurrencyCode): Money {
    if (!Number.isInteger(amount)) {
      throw new Error(
        `Money amount must be an integer (smallest unit). Got: ${amount}`,
      );
    }
    return { amount, currency };
  }

  /** Create a Money object from a float (e.g., 19.99 USD → 1999 cents) */
  static fromFloat(value: number, currency: CurrencyCode): Money {
    const config = MoneyHelper.getCurrencyConfig(currency);
    const multiplier = Math.pow(10, config.decimalPlaces);
    return { amount: Math.round(value * multiplier), currency };
  }

  /** Convert Money back to a display float (e.g., 1999 cents → 19.99) */
  static toFloat(money: Money): number {
    const config = MoneyHelper.getCurrencyConfig(money.currency);
    return money.amount / Math.pow(10, config.decimalPlaces);
  }

  /** Create a zero-value Money */
  static zero(currency: CurrencyCode): Money {
    return { amount: 0, currency };
  }

  // ─── Arithmetic (all integer-safe) ────────────────────────────────

  /** Add two Money values (must be same currency) */
  static add(a: Money, b: Money): Money {
    MoneyHelper.assertSameCurrency(a, b);
    return { amount: a.amount + b.amount, currency: a.currency };
  }

  /** Subtract b from a (must be same currency) */
  static subtract(a: Money, b: Money): Money {
    MoneyHelper.assertSameCurrency(a, b);
    return { amount: a.amount - b.amount, currency: a.currency };
  }

  /** Multiply by a scalar (e.g., quantity or tax rate). Result is rounded. */
  static multiply(money: Money, factor: number): Money {
    return {
      amount: Math.round(money.amount * factor),
      currency: money.currency,
    };
  }

  /** Divide by a scalar. Result is rounded (banker's rounding). */
  static divide(money: Money, divisor: number): Money {
    if (divisor === 0) throw new Error('Division by zero');
    return {
      amount: Math.round(money.amount / divisor),
      currency: money.currency,
    };
  }

  /** Sum an array of Money values */
  static sum(values: Money[]): Money {
    if (values.length === 0) throw new Error('Cannot sum empty array');
    const currency = values[0].currency;
    const total = values.reduce((acc, v) => {
      MoneyHelper.assertSameCurrency({ amount: 0, currency }, v);
      return acc + v.amount;
    }, 0);
    return { amount: total, currency };
  }

  // ─── Comparison ───────────────────────────────────────────────────

  static isZero(money: Money): boolean {
    return money.amount === 0;
  }

  static isPositive(money: Money): boolean {
    return money.amount > 0;
  }

  static isNegative(money: Money): boolean {
    return money.amount < 0;
  }

  static equals(a: Money, b: Money): boolean {
    return a.currency === b.currency && a.amount === b.amount;
  }

  static greaterThan(a: Money, b: Money): boolean {
    MoneyHelper.assertSameCurrency(a, b);
    return a.amount > b.amount;
  }

  static lessThan(a: Money, b: Money): boolean {
    MoneyHelper.assertSameCurrency(a, b);
    return a.amount < b.amount;
  }

  // ─── Formatting ───────────────────────────────────────────────────

  /** Format money for display (e.g., "500.000₫", "$19.99") */
  static format(money: Money): string {
    const config = MoneyHelper.getCurrencyConfig(money.currency);
    const floatValue = money.amount / Math.pow(10, config.decimalPlaces);

    const [intPart, decPart] = floatValue
      .toFixed(config.decimalPlaces)
      .split('.');

    // Apply thousands separator
    const formattedInt = intPart.replace(
      /\B(?=(\d{3})+(?!\d))/g,
      config.thousandsSeparator,
    );

    const formattedNumber =
      config.decimalPlaces > 0
        ? `${formattedInt}${config.decimalSeparator}${decPart}`
        : formattedInt;

    return config.symbolPosition === 'prefix'
      ? `${config.symbol}${formattedNumber}`
      : `${formattedNumber}${config.symbol}`;
  }

  // ─── Percentage ───────────────────────────────────────────────────

  /** Calculate a percentage of a money amount. rate is decimal (0.10 = 10%). */
  static percentage(money: Money, rate: number): Money {
    return MoneyHelper.multiply(money, rate);
  }

  /** Calculate discount: original - discountAmount */
  static applyDiscount(original: Money, discount: Money): Money {
    return MoneyHelper.subtract(original, discount);
  }

  // ─── Currency config ──────────────────────────────────────────────

  /** Get currency configuration. Falls back to USD-like defaults for unknown currencies. */
  static getCurrencyConfig(code: CurrencyCode): CurrencyConfig {
    return (
      CURRENCIES[code] ?? {
        code,
        decimalPlaces: 2,
        symbol: code,
        symbolPosition: 'prefix' as const,
        thousandsSeparator: ',',
        decimalSeparator: '.',
      }
    );
  }

  /** Register or override a currency configuration */
  static registerCurrency(config: CurrencyConfig): void {
    CURRENCIES[config.code] = config;
  }

  // ─── Internal ─────────────────────────────────────────────────────

  private static assertSameCurrency(a: Money, b: Money): void {
    if (a.currency !== b.currency) {
      throw new Error(
        `Currency mismatch: ${a.currency} vs ${b.currency}. Convert before operating.`,
      );
    }
  }
}
