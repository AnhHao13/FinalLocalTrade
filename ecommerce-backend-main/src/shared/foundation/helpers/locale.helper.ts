// src/shared/foundation/helpers/locale.helper.ts

/**
 * Timezone, locale, and date formatting utilities.
 *
 * Uses native `Intl` API (no external dependency) for production-grade
 * locale-aware formatting. Works with `date-fns` for complex operations.
 *
 * Default timezone: 'Asia/Ho_Chi_Minh' (Vietnam).
 *
 * @example
 * ```typescript
 * LocaleHelper.formatDate(new Date());                // "26/02/2026"
 * LocaleHelper.formatDateTime(new Date());            // "26/02/2026 14:30:00"
 * LocaleHelper.formatCurrency(500000, 'VND');         // "500.000 ₫"
 * LocaleHelper.formatCurrency(19.99, 'USD', 'en-US'); // "$19.99"
 * LocaleHelper.getTimezoneOffset('Asia/Ho_Chi_Minh'); // "+07:00"
 * ```
 */
export class LocaleHelper {
  /** Default locale for Vietnamese market */
  static readonly DEFAULT_LOCALE = 'vi-VN';
  /** Default timezone */
  static readonly DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh';

  // ─── Date Formatting ──────────────────────────────────────────────

  /**
   * Format a date to locale string (date only).
   * Default: "26/02/2026" (vi-VN)
   */
  static formatDate(
    date: Date | string | number,
    locale = LocaleHelper.DEFAULT_LOCALE,
    timezone = LocaleHelper.DEFAULT_TIMEZONE,
  ): string {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(date));
  }

  /**
   * Format a date with time.
   * Default: "26/02/2026 14:30:00" (vi-VN)
   */
  static formatDateTime(
    date: Date | string | number,
    locale = LocaleHelper.DEFAULT_LOCALE,
    timezone = LocaleHelper.DEFAULT_TIMEZONE,
  ): string {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(date));
  }

  /**
   * Format a date to ISO 8601 string in a specific timezone.
   */
  static toISOStringInTimezone(
    date: Date,
    timezone = LocaleHelper.DEFAULT_TIMEZONE,
  ): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
      .format(date)
      .replace(/, /, 'T');
  }

  // ─── Currency Formatting ──────────────────────────────────────────

  /**
   * Format a numeric value as currency using Intl.
   *
   * @param amount - Amount in standard units (e.g., 500000 for 500.000₫)
   * @param currency - ISO 4217 currency code
   * @param locale - BCP 47 locale string
   */
  static formatCurrency(
    amount: number,
    currency: string,
    locale = LocaleHelper.DEFAULT_LOCALE,
  ): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'VND' || currency === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency === 'VND' || currency === 'JPY' ? 0 : 2,
    }).format(amount);
  }

  // ─── Number Formatting ────────────────────────────────────────────

  /**
   * Format a number with locale-aware thousands separators.
   */
  static formatNumber(
    value: number,
    locale = LocaleHelper.DEFAULT_LOCALE,
    options?: Intl.NumberFormatOptions,
  ): string {
    return new Intl.NumberFormat(locale, options).format(value);
  }

  // ─── Timezone Utilities ───────────────────────────────────────────

  /**
   * Get the UTC offset string for a timezone (e.g., "+07:00").
   */
  static getTimezoneOffset(timezone = LocaleHelper.DEFAULT_TIMEZONE): string {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'longOffset',
    });

    const parts = formatter.formatToParts(now);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    return tzPart?.value?.replace('GMT', '') || '+00:00';
  }

  /**
   * Convert a date from one timezone to another.
   * Returns a new Date object adjusted for the target timezone.
   */
  static convertTimezone(
    date: Date,
    fromTimezone: string,
    toTimezone: string,
  ): Date {
    const fromStr = date.toLocaleString('en-US', { timeZone: fromTimezone });
    const toStr = date.toLocaleString('en-US', { timeZone: toTimezone });
    const diff = new Date(toStr).getTime() - new Date(fromStr).getTime();
    return new Date(date.getTime() + diff);
  }

  /**
   * Check if a date falls within business hours in a given timezone.
   *
   * @param date - Date to check
   * @param timezone - Timezone for business hours evaluation
   * @param startHour - Business start hour (default: 8)
   * @param endHour - Business end hour (default: 18)
   */
  static isBusinessHours(
    date: Date,
    timezone = LocaleHelper.DEFAULT_TIMEZONE,
    startHour = 8,
    endHour = 18,
  ): boolean {
    const hour = parseInt(
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        hour12: false,
      }).format(date),
      10,
    );

    const day = parseInt(
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'narrow',
      }).format(date),
      10,
    );

    // weekday: 0 = Sunday, 6 = Saturday
    const isWeekday = !isNaN(day) ? day >= 1 && day <= 5 : true;
    return isWeekday && hour >= startHour && hour < endHour;
  }

  // ─── Relative Time ────────────────────────────────────────────────

  /**
   * Format a date as relative time (e.g., "3 ngày trước", "in 2 hours").
   * Uses Intl.RelativeTimeFormat for locale-aware output.
   */
  static formatRelativeTime(
    date: Date,
    locale = LocaleHelper.DEFAULT_LOCALE,
  ): string {
    const now = Date.now();
    const diffMs = date.getTime() - now;
    const absDiffMs = Math.abs(diffMs);

    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

    if (absDiffMs < 60_000) {
      return formatter.format(Math.round(diffMs / 1000), 'second');
    }
    if (absDiffMs < 3_600_000) {
      return formatter.format(Math.round(diffMs / 60_000), 'minute');
    }
    if (absDiffMs < 86_400_000) {
      return formatter.format(Math.round(diffMs / 3_600_000), 'hour');
    }
    if (absDiffMs < 2_592_000_000) {
      return formatter.format(Math.round(diffMs / 86_400_000), 'day');
    }
    if (absDiffMs < 31_536_000_000) {
      return formatter.format(Math.round(diffMs / 2_592_000_000), 'month');
    }
    return formatter.format(Math.round(diffMs / 31_536_000_000), 'year');
  }
}
