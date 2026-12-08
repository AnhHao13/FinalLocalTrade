'use client';

import { useState, type ReactNode } from 'react';
import { translate, type Language } from './api-client';

export type SortState = { key: string; dir: 'asc' | 'desc' };
type Value = string | number | undefined | null;

export function sortItems<T>(
  items: T[],
  sort: SortState | undefined,
  accessors: Record<string, (item: T) => Value>,
) {
  const accessor = sort && accessors[sort.key];
  if (!sort || !accessor) return items;
  const collator = new Intl.Collator('vi', {
    numeric: true,
    sensitivity: 'base',
  });
  const factor = sort.dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = accessor(a);
    const right = accessor(b);
    if (left == null || left === '')
      return right == null || right === '' ? 0 : 1;
    if (right == null || right === '') return -1;
    return (
      factor *
      (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : collator.compare(String(left), String(right)))
    );
  });
}

export type Select = {
  key: string;
  label: string;
  options: [string, string][];
};
export type Chip = { value: string; label: string; count: number };

export function useTableState(initialSort?: SortState) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState | undefined>(initialSort);
  const [page, setPage] = useState(1);
  const needle = query.trim().toLowerCase();
  return {
    query,
    filters,
    sort,
    status,
    page,
    setPage,
    setQuery: (value: string) => {
      setQuery(value);
      setPage(1);
    },
    setStatus: (value: string) => {
      setStatus(value);
      setPage(1);
    },
    setFilter: (key: string, value: string) => {
      setFilters((current) => ({ ...current, [key]: value }));
      setPage(1);
    },
    matches: (...values: Value[]) =>
      !needle ||
      values.some(
        (value) =>
          value != null && String(value).toLowerCase().includes(needle),
      ),
    toggleSort: (key: string) =>
      setSort((current) =>
        current?.key === key
          ? current.dir === 'asc'
            ? { key, dir: 'desc' }
            : initialSort?.key === key
              ? { key, dir: 'asc' }
              : initialSort
          : { key, dir: 'asc' },
      ),
    active: Boolean(needle || status || Object.values(filters).some(Boolean)),
    reset: () => {
      setQuery('');
      setStatus('');
      setFilters({});
      setPage(1);
    },
  };
}
export type TableState = ReturnType<typeof useTableState>;

export function chipsFor<T>(
  lang: Language,
  items: T[],
  statusOf: (item: T) => string,
  labels: [string, string][],
  current: string,
): Chip[] {
  return [
    { value: '', label: translate(lang, 'Tất cả', 'All'), count: items.length },
    ...labels
      .map(([value, label]) => ({
        value,
        label,
        count: items.filter((item) => statusOf(item) === value).length,
      }))
      .filter((chip) => chip.count > 0 || chip.value === current),
  ];
}

export function Toolbar({
  lang,
  table,
  chips,
  selects = [],
  placeholder,
  shown,
  total,
  children,
}: {
  lang: Language;
  table: TableState;
  chips?: Chip[];
  selects?: Select[];
  placeholder: string;
  shown: number;
  total: number;
  children?: ReactNode;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  return (
    <div className="table-toolbar">
      {chips && (
        <div
          className="chips"
          role="group"
          aria-label={t('Lọc theo trạng thái', 'Filter by status')}
        >
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={table.status === chip.value ? 'chip active' : 'chip'}
              aria-pressed={table.status === chip.value}
              onClick={() => table.setStatus(chip.value)}
            >
              {chip.label}
              <span>{chip.count}</span>
            </button>
          ))}
        </div>
      )}
      <div className="filter-row">
        <input
          type="search"
          className="table-search"
          placeholder={placeholder}
          aria-label={placeholder}
          value={table.query}
          onChange={(event) => table.setQuery(event.target.value)}
        />
        {selects.map((select) => (
          <label key={select.key} className="filter-select">
            <span className="visually-hidden">{select.label}</span>
            <select
              value={table.filters[select.key] ?? ''}
              onChange={(event) =>
                table.setFilter(select.key, event.target.value)
              }
              className={table.filters[select.key] ? 'on' : ''}
            >
              <option value="">
                {select.label}: {t('tất cả', 'all')}
              </option>
              {select.options.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {table.active && (
          <button type="button" className="flat small" onClick={table.reset}>
            ✕ {t('Xóa bộ lọc', 'Clear filters')}
          </button>
        )}
        <span className="result-count">
          {shown === total
            ? t(`${total} mục`, `${total} items`)
            : t(`${shown} / ${total} mục`, `${shown} of ${total} items`)}
        </span>
        {children}
      </div>
    </div>
  );
}

export function SortHeader({
  table,
  column,
  label,
  className,
}: {
  table: TableState;
  column: string;
  label: string;
  className?: string;
}) {
  const sorted = table.sort?.key === column ? table.sort.dir : undefined;
  return (
    <th
      className={className}
      aria-sort={
        sorted === 'asc'
          ? 'ascending'
          : sorted === 'desc'
            ? 'descending'
            : undefined
      }
    >
      <button
        type="button"
        className={`sort-button${sorted ? ' sorted' : ''}`}
        onClick={() => table.toggleSort(column)}
      >
        {label}
        <span aria-hidden className="sort-mark">
          {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : '↕'}
        </span>
      </button>
    </th>
  );
}

export const PAGE_SIZE = 10;

export function pageOf<T>(items: T[], page: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return {
    rows: items.slice((current - 1) * size, current * size),
    page: current,
    pages,
    total: items.length,
    size,
  };
}

export function Pager({
  lang,
  page,
  pages,
  total,
  size = PAGE_SIZE,
  onPage,
}: {
  lang: Language;
  page: number;
  pages: number;
  total: number;
  size?: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  const numbers = Array.from({ length: pages }, (_, index) => index + 1).filter(
    (number) =>
      number === 1 || number === pages || Math.abs(number - page) <= 1,
  );
  return (
    <nav className="table-pager" aria-label={t('Phân trang', 'Pagination')}>
      <span className="table-pager-info">
        {t(`${from}–${to} trên ${total}`, `${from}–${to} of ${total}`)}
      </span>
      <div className="table-pager-buttons">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          aria-label={t('Trang trước', 'Previous page')}
        >
          ‹
        </button>
        {numbers.map((number, index) => (
          <span key={number} className="table-pager-group">
            {index > 0 && number - numbers[index - 1] > 1 && (
              <span className="table-pager-gap" aria-hidden>
                …
              </span>
            )}
            <button
              type="button"
              aria-current={number === page ? 'page' : undefined}
              className={number === page ? 'on' : undefined}
              onClick={() => onPage(number)}
            >
              {number}
            </button>
          </span>
        ))}
        <button
          type="button"
          disabled={page === pages}
          onClick={() => onPage(page + 1)}
          aria-label={t('Trang sau', 'Next page')}
        >
          ›
        </button>
      </div>
    </nav>
  );
}
