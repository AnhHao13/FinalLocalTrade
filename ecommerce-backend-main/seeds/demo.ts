/**
 * Demo Data Seed Script
 * ──────────────────────
 * Seeds demo data for all new modules:
 *   - Feature Flags
 *   - Banners
 *   - Coupons
 *   - Blog Categories + Posts
 *   - HR Shifts
 *   - Language entries
 *
 * Usage:
 *   npm run seed:demo
 *
 * Safe to run multiple times (skips existing items).
 */

import dotenv from 'dotenv';
import { PrismaService } from 'src/shared/platform';
import { Logger } from '@nestjs/common';

dotenv.config();

const logger = new Logger('DemoSeed');
const prisma = new PrismaService();

// ─── Feature Flags ────────────────────────────────────────────────────────────

async function seedFeatureFlags() {
  const flags = [
    { key: 'PAYMENT_MOMO', isEnabled: true, description: 'Thanh toán qua MoMo' },
    { key: 'PAYMENT_VNPAY', isEnabled: true, description: 'Thanh toán qua VNPay' },
    { key: 'PAYMENT_SEPAY', isEnabled: true, description: 'Chuyển khoản SePay' },
    { key: 'BLOG', isEnabled: true, description: 'Module blog / CMS' },
    { key: 'COUPON', isEnabled: true, description: 'Mã giảm giá' },
    { key: 'REVIEWS', isEnabled: true, description: 'Đánh giá sản phẩm' },
    { key: 'HR_ATTENDANCE', isEnabled: true, description: 'Chấm công nhân viên' },
    { key: 'AI_RECOMMENDATIONS', isEnabled: true, description: 'Gợi ý sản phẩm AI' },
    { key: 'AI_CHAT', isEnabled: true, description: 'Chat AI support' },
    { key: 'QR_CODE', isEnabled: true, description: 'Mã QR định danh' },
    { key: 'SELLER_PAYOUTS', isEnabled: true, description: 'Payout cho seller' },
  ];

  let created = 0;
  for (const flag of flags) {
    const exists = await prisma.featureFlag.findUnique({ where: { key: flag.key } });
    if (!exists) {
      await prisma.featureFlag.create({ data: flag });
      created++;
    }
  }
  logger.log(`Feature Flags: ${created} created`);
}

// ─── Languages ────────────────────────────────────────────────────────────────

async function seedLanguages() {
  const languages = [
    { id: 'vi', name: 'Tiếng Việt' },
    { id: 'en', name: 'English' },
  ];

  let created = 0;
  for (const lang of languages) {
    const exists = await prisma.language.findUnique({ where: { id: lang.id } });
    if (!exists) {
      await prisma.language.create({ data: lang });
      created++;
    }
  }
  logger.log(`Languages: ${created} created`);
}

// ─── Banners ──────────────────────────────────────────────────────────────────

async function seedBanners(adminUserId: number) {
  const count = await prisma.banner.count();
  if (count > 0) {
    logger.log('Banners: already seeded, skipping');
    return;
  }

  await prisma.banner.createMany({
    data: [
      {
        title: 'Flash Sale 9.9 — Giảm đến 50%',
        imageUrl: 'https://picsum.photos/seed/banner1/1200/400',
        linkUrl: '/sale',
        placement: 'HOME_HERO',
        displayOrder: 1,
        isActive: true,
        createdById: adminUserId,
      },
      {
        title: 'Miễn phí vận chuyển cho đơn từ 299K',
        imageUrl: 'https://picsum.photos/seed/banner2/1200/400',
        linkUrl: '/shipping-info',
        placement: 'HOME_HERO',
        displayOrder: 2,
        isActive: true,
        createdById: adminUserId,
      },
      {
        title: 'Ưu đãi độc quyền cho thành viên VIP',
        imageUrl: 'https://picsum.photos/seed/banner3/400/300',
        linkUrl: '/vip',
        placement: 'PRODUCT_SIDEBAR',
        displayOrder: 1,
        isActive: true,
        createdById: adminUserId,
      },
    ],
  });
  logger.log('Banners: 3 created');
}

// ─── Coupons ──────────────────────────────────────────────────────────────────

async function seedCoupons(adminUserId: number) {
  const count = await prisma.coupon.count();
  if (count > 0) {
    logger.log('Coupons: already seeded, skipping');
    return;
  }

  const now = new Date();
  const endOfYear = new Date(now.getFullYear(), 11, 31, 23, 59, 59);

  await prisma.coupon.createMany({
    data: [
      {
        code: 'WELCOME10',
        type: 'PERCENTAGE',
        value: 10,
        minOrderAmount: 100000,
        maxDiscount: 50000,
        usageLimit: 1000,
        perUserLimit: 1,
        endAt: endOfYear,
        createdById: adminUserId,
      },
      {
        code: 'SALE50K',
        type: 'FIXED_AMOUNT',
        value: 50000,
        minOrderAmount: 300000,
        usageLimit: 500,
        perUserLimit: 2,
        endAt: endOfYear,
        createdById: adminUserId,
      },
      {
        code: 'FREESHIP',
        type: 'FREE_SHIPPING',
        value: 0,
        minOrderAmount: 200000,
        usageLimit: 2000,
        perUserLimit: 5,
        endAt: endOfYear,
        createdById: adminUserId,
      },
      {
        code: 'VIP20',
        type: 'PERCENTAGE',
        value: 20,
        minOrderAmount: 500000,
        maxDiscount: 200000,
        usageLimit: 100,
        perUserLimit: 1,
        endAt: endOfYear,
        createdById: adminUserId,
      },
    ],
  });
  logger.log('Coupons: 4 created');
}

// ─── Blog Categories & Posts ──────────────────────────────────────────────────

async function seedBlog(adminUserId: number) {
  const count = await prisma.blogCategory.count();
  if (count > 0) {
    logger.log('Blog: already seeded, skipping');
    return;
  }

  const categories = await prisma.blogCategory.createManyAndReturn({
    data: [
      { name: 'Tin tức', slug: 'tin-tuc' },
      { name: 'Hướng dẫn', slug: 'huong-dan' },
      { name: 'Xu hướng', slug: 'xu-huong' },
    ],
  });

  const newsCategory = categories.find((c) => c.slug === 'tin-tuc')!;

  await prisma.blog.create({
    data: {
      slug: 'chao-mung-den-voi-sieu-thi-online',
      coverImage: 'https://picsum.photos/seed/blog1/800/400',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      categoryId: newsCategory.id,
      authorId: adminUserId,
      createdById: adminUserId,
      translations: {
        createMany: {
          data: [
            {
              languageId: 'vi',
              title: 'Chào Mừng Đến Với Siêu Thị Online!',
              content: [
                { type: 'heading', data: { text: 'Giới thiệu', level: 2 } },
                {
                  type: 'paragraph',
                  data: {
                    text: 'Chúng tôi tự hào ra mắt nền tảng mua sắm trực tuyến hàng đầu với hàng ngàn sản phẩm chất lượng.',
                  },
                },
                {
                  type: 'heading',
                  data: { text: 'Tại sao chọn chúng tôi?', level: 2 },
                },
                {
                  type: 'list',
                  data: {
                    style: 'unordered',
                    items: [
                      'Hàng chính hãng, đảm bảo chất lượng',
                      'Giao hàng nhanh toàn quốc',
                      'Đổi trả dễ dàng trong 30 ngày',
                      'Hỗ trợ 24/7',
                    ],
                  },
                },
              ] as any,
              metaTitle: 'Chào Mừng Đến Với Siêu Thị Online | Shop',
              metaDescription: 'Nền tảng mua sắm trực tuyến hàng đầu Việt Nam.',
              excerpt: 'Khám phá hàng ngàn sản phẩm chất lượng với giá tốt nhất.',
            },
          ],
        },
      },
    },
  });

  logger.log('Blog: 3 categories + 1 post created');
}

// ─── HR Shifts ────────────────────────────────────────────────────────────────

async function seedShifts(adminUserId: number) {
  const count = await prisma.employeeShift.count();
  if (count > 0) {
    logger.log('HR Shifts: already seeded, skipping');
    return;
  }

  const shop = await prisma.shop.findFirst();
  if (!shop) {
    logger.warn('HR Shifts: no shop found, skipping shift seed');
    return;
  }

  await prisma.employeeShift.createMany({
    data: [
      { userId: adminUserId, date: new Date(), startTime: '08:00', endTime: '12:00', note: 'Ca sáng', shopId: shop.id },
      { userId: adminUserId, date: new Date(), startTime: '13:00', endTime: '17:00', note: 'Ca chiều', shopId: shop.id },
      { userId: adminUserId, date: new Date(), startTime: '18:00', endTime: '22:00', note: 'Ca tối', shopId: shop.id },
      { userId: adminUserId, date: new Date(), startTime: '08:00', endTime: '17:00', note: 'Ca hành chính', shopId: shop.id },
    ],
  });
  logger.log('HR Shifts: 4 created');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  logger.log('🌱 Starting demo data seed...');

  // Feature flags (always seed)
  await seedFeatureFlags();

  // Languages required for blog translations
  await seedLanguages();

  // Find admin user
  const adminUser = await prisma.user.findFirst({
    orderBy: { id: 'asc' },
    select: { id: true, email: true },
  });

  if (!adminUser) {
    logger.error(
      'No admin user found. Please run `npm run import:dev` first to create roles and admin.',
    );
    process.exit(1);
  }

  logger.log(`Using admin user: ${adminUser.email} (id: ${adminUser.id})`);

  await seedBanners(adminUser.id);
  await seedCoupons(adminUser.id);
  await seedBlog(adminUser.id);
  await seedShifts(adminUser.id);

  logger.log('✅ Demo seed complete!');
}

main()
  .catch((e) => {
    logger.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
