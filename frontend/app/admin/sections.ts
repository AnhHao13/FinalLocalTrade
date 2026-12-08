import type { Tab } from '../back-office';

export const ADMIN_SECTIONS = {
  '': 'statistics',
  'kiem-duyet': 'products',
  'don-hang': 'orders',
  'nguoi-dung': 'users',
  'danh-muc': 'categories',
  'cai-dat': 'settings',
} as const satisfies Record<string, Tab | 'settings'>;
export type AdminSlug = keyof typeof ADMIN_SECTIONS;

export function isAdminSlug(value: string): value is AdminSlug {
  return Object.hasOwn(ADMIN_SECTIONS, value);
}

export const DETAIL_SLUGS = new Set<AdminSlug>([
  'kiem-duyet',
  'don-hang',
  'nguoi-dung',
  'danh-muc',
]);

export function slugFor(tab: Tab): AdminSlug {
  return (
    (Object.keys(ADMIN_SECTIONS) as AdminSlug[]).find(
      (slug) => ADMIN_SECTIONS[slug] === tab,
    ) ?? ''
  );
}
