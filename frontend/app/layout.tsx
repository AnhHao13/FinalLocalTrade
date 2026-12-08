import type { Metadata } from 'next';
import { Quicksand } from 'next/font/google';
import { Toaster } from './toast';
import './styles.css';

const quicksand = Quicksand({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-quicksand',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LocalTrade | Đặc sản OCOP Việt Nam',
  description:
    'Tìm đặc sản theo tỉnh thành và kiểm tra nguồn gốc OCOP trên LocalTrade.',
  other: { 'page-type': 'product', 'site-kind': 'other' },
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" data-type="product" className={quicksand.variable}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
