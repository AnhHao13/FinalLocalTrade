import { notFound } from 'next/navigation';

import { DETAIL_SLUGS, isAdminSlug } from '../sections';

export default async function AdminPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section = [] } = await params;
  const [slug = '', id] = section;
  if (section.length > 2 || !isAdminSlug(slug)) notFound();
  if (id !== undefined && (!DETAIL_SLUGS.has(slug) || !/^\d{1,9}$/.test(id)))
    notFound();
  return null;
}
