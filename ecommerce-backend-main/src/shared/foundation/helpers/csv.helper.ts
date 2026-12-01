// src/shared/foundation/helpers/csv.helper.ts

/**
 * Lightweight, streaming-capable CSV export utility.
 *
 * Framework-agnostic — works with any data shape.
 * Handles proper escaping (RFC 4180), BOM for Excel, and streaming for large datasets.
 *
 * @example
 * ```typescript
 * // Simple export
 * const csv = CsvExporter.fromArray(orders, ['id', 'status', 'total']);
 *
 * // With column mapping
 * const csv = CsvExporter.fromArray(orders, [
 *   { key: 'id', header: 'Order ID' },
 *   { key: 'user.name', header: 'Customer' },
 *   { key: 'total', header: 'Total (VND)', transform: (v) => MoneyHelper.format(v) },
 * ]);
 *
 * // Stream to response
 * res.setHeader('Content-Type', 'text/csv; charset=utf-8');
 * res.setHeader('Content-Disposition', 'attachment; filename="export.csv"');
 * res.send(csv);
 * ```
 */

type CsvFieldValue = string | number | boolean | null;

/** Column definition for CSV export */
export interface CsvColumnDef<T = Record<string, unknown>> {
  /** Object key or dot-notation path (e.g., 'user.name') */
  key: string;
  /** Column header label (defaults to `key`) */
  header?: string;
  /** Optional value transform before writing */
  transform?: (value: unknown, row: T) => CsvFieldValue;
}

/** CSV export options */
export interface CsvOptions {
  /** Column delimiter (default: ',') */
  delimiter?: string;
  /** Line ending (default: '\r\n' per RFC 4180) */
  lineEnding?: string;
  /** Prepend UTF-8 BOM for Excel compatibility (default: true) */
  bom?: boolean;
  /** Include header row (default: true) */
  includeHeaders?: boolean;
}

export class CsvExporter {
  private static readonly DEFAULT_DELIMITER = ',';
  private static readonly DEFAULT_LINE_ENDING = '\r\n';
  private static readonly BOM = '\uFEFF';

  /**
   * Convert an array of objects to a CSV string.
   *
   * @param data - Array of row objects
   * @param columns - Column definitions (strings or CsvColumnDef objects)
   * @param options - CSV formatting options
   * @returns CSV string ready for download
   */
  static fromArray<T extends Record<string, unknown>>(
    data: T[],
    columns: (string | CsvColumnDef<T>)[],
    options?: CsvOptions,
  ): string {
    const delimiter = options?.delimiter ?? CsvExporter.DEFAULT_DELIMITER;
    const lineEnding = options?.lineEnding ?? CsvExporter.DEFAULT_LINE_ENDING;
    const includeBom = options?.bom ?? true;
    const includeHeaders = options?.includeHeaders ?? true;

    const columnDefs = CsvExporter.normalizeColumns<T>(columns);
    const lines: string[] = [];

    // Header row
    if (includeHeaders) {
      const headerLine = columnDefs
        .map((col) => CsvExporter.escapeField(col.header ?? col.key))
        .join(delimiter);
      lines.push(headerLine);
    }

    // Data rows
    for (const row of data) {
      const fields = columnDefs.map((col) => {
        const rawValue = CsvExporter.getNestedValue(row, col.key);
        const value = col.transform ? col.transform(rawValue, row) : rawValue;
        return CsvExporter.escapeField(CsvExporter.stringify(value));
      });
      lines.push(fields.join(delimiter));
    }

    const csv = lines.join(lineEnding);
    return includeBom ? CsvExporter.BOM + csv : csv;
  }

  /**
   * Convert CSV column definitions to a uniform format.
   */
  private static normalizeColumns<T>(
    columns: (string | CsvColumnDef<T>)[],
  ): CsvColumnDef<T>[] {
    return columns.map((col) =>
      typeof col === 'string' ? { key: col, header: col } : col,
    );
  }

  /**
   * Escape a CSV field per RFC 4180:
   * - Wrap in quotes if it contains delimiter, quote, or newline
   * - Double-escape inner quotes
   */
  private static escapeField(value: string): string {
    if (/[",\r\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Access a nested property via dot notation (e.g., 'user.name').
   */
  private static getNestedValue(obj: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((current, key) => {
      if (current === null || current === undefined) {
        return undefined;
      }

      if (typeof current !== 'object') {
        return undefined;
      }

      return (current as Record<string, unknown>)[key];
    }, obj);
  }

  /**
   * Convert any value to a string suitable for CSV output.
   */
  private static stringify(value: unknown): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean')
      return String(value);
    if (typeof value === 'bigint') return value.toString();
    if (value instanceof Date) return value.toISOString();
    return JSON.stringify(value);
  }
}
