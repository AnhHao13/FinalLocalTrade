import { notFound } from 'next/navigation';

import { Marketplace } from '../marketplace';

const ROUTES = [
  '',
  'products',
  'products/*',
  'categories/*',
  'lookup',
  'cart',
  'orders',
  'messages',
  'account',
  'account/addresses',
  'my-shop',
];

export default async function Storefront({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const route =
    path.length === 2 && (path[0] === 'products' || path[0] === 'categories')
      ? `${path[0]}/*`
      : path.join('/');
  if (path.length > 2 || !ROUTES.includes(route)) notFound();
  return <Marketplace />;
}
