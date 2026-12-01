import dotenv from 'dotenv';
import { PrismaService } from 'src/shared/platform';

dotenv.config();

const prisma = new PrismaService();


const DEFAULT_FLAGS = [
  { key: 'PAYMENT_MOMO', isEnabled: true, description: 'Thanh toán qua MoMo' },
  { key: 'PAYMENT_VNPAY', isEnabled: true, description: 'Thanh toán qua VNPay' },
  {
    key: 'PAYMENT_SEPAY',
    isEnabled: true,
    description: 'Thanh toán chuyển khoản qua SePay',
  },
  { key: 'BLOG', isEnabled: true, description: 'Module blog / CMS' },
  { key: 'COUPON', isEnabled: true, description: 'Mã giảm giá' },
  { key: 'REVIEWS', isEnabled: true, description: 'Đánh giá sản phẩm' },
  {
    key: 'HR_ATTENDANCE',
    isEnabled: true,
    description: 'Chấm công và quản lý nhân sự',
  },
  {
    key: 'AI_RECOMMENDATIONS',
    isEnabled: true,
    description: 'Gợi ý sản phẩm bằng AI',
  },
  { key: 'AI_CHAT', isEnabled: true, description: 'Chat hỗ trợ tự động bằng AI' },
  { key: 'QR_CODE', isEnabled: true, description: 'Quét mã QR định danh' },
  {
    key: 'SELLER_PAYOUTS',
    isEnabled: true,
    description: 'Thanh toán hoa hồng cho seller',
  },
];

async function main() {
  console.log('🌱 Seeding feature flags...');

  let created = 0;
  let skipped = 0;

  for (const flag of DEFAULT_FLAGS) {
    const existing = await prisma.featureFlag.findUnique({
      where: { key: flag.key },
    });

    if (existing) {
      // Don't overwrite existing values — admin may have changed them
      await prisma.featureFlag.update({
        where: { key: flag.key },
        data: { description: flag.description }, // Only update description
      });
      skipped++;
    } else {
      await prisma.featureFlag.create({ data: flag });
      created++;
    }
  }

  console.log(`✅ Feature flags seeded: ${created} created, ${skipped} already existed`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
