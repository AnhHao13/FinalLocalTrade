import type { Metadata } from 'next';

import { AdminConsole } from './admin-console';

export const metadata: Metadata = {
  title: 'Quản trị | LocalTrade',
  robots: { index: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <AdminConsole />
    </>
  );
}
