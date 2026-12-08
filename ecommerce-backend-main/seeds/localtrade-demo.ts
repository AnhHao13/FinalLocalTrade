import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  buildOrderNumber,
  buildPaymentCode,
} from 'src/routes/order/order.helper';
import { PaymentMethod, RoleName, UserStatus } from 'src/shared/foundation';
import { envConfig, HashingService, PrismaService } from 'src/shared/platform';

type DemoProduct = {
  code: string;
  name: string;
  category: string;
  province: string;
  shop: string;
  producer: string;
  stars: number;
  image?: string;
  intro: string;
  ingredients: string;
  usage: string;
  storage: string;
  shelfLife: string;
  variants: [string, number, number][];
};
type DemoBuyer = {
  email: string;
  name: string;
  phone: string;
  address: {
    detail: string;
    wardName: string;
    districtName: string;
    provinceName: string;
  };
};
type DemoOrder = {
  key: string;
  buyer: number;
  daysAgo: number;
  method: 'COD' | 'BANK_TRANSFER';
  note?: string;
  status:
    | 'PENDING_PAYMENT'
    | 'PENDING_PICKUP'
    | 'PENDING_DELIVERY'
    | 'DELIVERED'
    | 'CANCELLED';
  items: [string, number, number][];
  reviews?: [string, number, string][];
};
type DemoData = {
  shops: Record<string, { email: string; name: string; province: string }>;
  categories: { name: string }[];
  products: DemoProduct[];
  buyers: DemoBuyer[];
  orders: DemoOrder[];
};

const data = JSON.parse(
  readFileSync(join(__dirname, 'localtrade-demo-products.json'), 'utf8'),
) as DemoData;
const db = new PrismaService();

function describe(item: DemoProduct) {
  return [
    item.intro,
    [
      `Thành phần: ${item.ingredients}`,
      `Quy cách: ${item.variants.map(([value]) => value).join(', ')}`,
      `Cách dùng: ${item.usage}`,
      `Bảo quản: ${item.storage}`,
      `Hạn sử dụng: ${item.shelfLife}`,
    ].join('\n'),
    'Thông tin chủ thể và chứng nhận trên bản demo là dữ liệu minh họa.',
  ].join('\n\n');
}

async function seed() {
  const databaseUrl = new URL(envConfig.DATABASE_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(
    databaseUrl.hostname,
  );
  const allowed = process.env.LOCALTRADE_DEMO_SEED === 'true';
  if (!allowed && (envConfig.NODE_ENV === 'production' || !local)) {
    throw new Error('Dữ liệu minh họa chỉ dùng với PostgreSQL trên máy.');
  }
  const password = process.env.LOCALTRADE_DEMO_PASSWORD;
  if (!password || password.length < 8)
    throw new Error('Thiếu LOCALTRADE_DEMO_PASSWORD.');
  const hash = await new HashingService().hash(password);
  const [buyerRole, sellerRole] = await Promise.all([
    db.role.findUniqueOrThrow({ where: { name: RoleName.Client } }),
    db.role.findUniqueOrThrow({ where: { name: RoleName.Seller } }),
  ]);
  const buyers: number[] = [];
  for (const buyer of data.buyers) {
    const user = await db.user.upsert({
      where: { email: buyer.email },
      update: {},
      create: {
        email: buyer.email,
        name: buyer.name,
        roleId: buyerRole.id,
        password: hash,
        status: UserStatus.ACTIVE,
        phoneNumber: buyer.phone,
      },
    });
    buyers.push(user.id);
  }

  const sellers = new Map<string, { id: number; brandId: number }>();
  for (const [key, shop] of Object.entries(data.shops)) {
    const user = await db.user.upsert({
      where: { email: shop.email },
      update: {},
      create: {
        email: shop.email,
        name: shop.name,
        roleId: sellerRole.id,
        password: hash,
        status: UserStatus.ACTIVE,
        phoneNumber: '0900000000',
      },
    });
    await db.shop.upsert({
      where: { userId: user.id },
      update: { name: shop.name, provinceName: shop.province },
      create: {
        userId: user.id,
        name: shop.name,
        phoneNumber: '0900000000',
        provinceId: 0,
        provinceName: shop.province,
        districtId: 0,
        districtName: 'Địa chỉ minh họa',
        wardCode: 'MANUAL',
        wardName: 'Địa chỉ minh họa',
        detail: 'Dữ liệu minh họa LocalTrade',
      },
    });
    const brand =
      (await db.brand.findFirst({
        where: { createdById: user.id, deletedAt: null },
      })) ??
      (await db.brand.create({
        data: { name: shop.name, logo: '', createdById: user.id },
      }));
    sellers.set(key, { id: user.id, brandId: brand.id });
  }

  const categories = new Map<string, number>();
  for (const { name } of data.categories) {
    const logo = data.products.find((item) => item.category === name);
    const image = logo?.image ?? `/products/${logo?.code}.svg`;
    const existing = await db.category.findFirst({
      where: { name, deletedAt: null },
    });
    const category = existing
      ? await db.category.update({
          where: { id: existing.id },
          data: { logo: image },
        })
      : await db.category.create({ data: { name, logo: image } });
    categories.set(name, category.id);
  }

  const now = Date.now();
  for (const [index, item] of data.products.entries()) {
    const seller = sellers.get(item.shop);
    const categoryId = categories.get(item.category);
    if (!seller || !categoryId)
      throw new Error(`Thiếu gian hàng hoặc danh mục cho ${item.code}.`);
    const slug = `localtrade-demo-${item.code}`;
    const image = item.image ?? `/products/${item.code}.svg`;
    const images = [image, `/products/${item.code}-label.svg`];
    const price = Math.min(...item.variants.map(([, amount]) => amount));
    const reviewedAt = new Date(
      now - (data.products.length - index) * 3_600_000,
    );
    const ocop = {
      producer: item.producer,
      province: item.province,
      stars: item.stars,
      certificate: `DEMO-${item.code.toUpperCase()}`,
      description: describe(item),
    };

    await db.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { slug },
        select: {
          id: true,
          createdById: true,
          skus: {
            where: { deletedAt: null },
            orderBy: { id: 'asc' },
            select: { id: true },
          },
        },
      });
      if (!existing) {
        await tx.product.create({
          data: {
            slug,
            name: item.name,
            brandId: seller.brandId,
            createdById: seller.id,
            basePrice: price,
            virtualPrice: price,
            publishedAt: reviewedAt,
            variants: [],
            images,
            categories: { connect: { id: categoryId } },
            skus: {
              create: item.variants.map(([value, amount, stock]) => ({
                createdById: seller.id,
                value,
                price: amount,
                stock,
                image,
              })),
            },
            ocop: {
              create: {
                ...ocop,
                evidence: new TextEncoder().encode(
                  '%PDF-1.4\n% LocalTrade demo\n%%EOF',
                ),
                evidenceType: 'application/pdf',
                status: 'VERIFIED',
                publicCode: randomUUID(),
                reviewedAt,
              },
            },
          },
        });
        return;
      }
      await tx.product.update({
        where: { id: existing.id },
        data: {
          name: item.name,
          basePrice: price,
          virtualPrice: price,
          images,
          categories: { set: [{ id: categoryId }] },
          ocop: { update: { ...ocop, status: 'VERIFIED', reviewedAt } },
        },
      });
      for (const [
        position,
        [value, amount, stock],
      ] of item.variants.entries()) {
        const sku = existing.skus[position];
        if (sku)
          await tx.sKU.update({
            where: { id: sku.id },
            data: { value, price: amount, stock, image },
          });
        else
          await tx.sKU.create({
            data: {
              productId: existing.id,
              createdById: existing.createdById,
              value,
              price: amount,
              stock,
              image,
            },
          });
      }
      const retired = existing.skus
        .slice(item.variants.length)
        .map(({ id }) => id);
      if (retired.length)
        await tx.sKU.updateMany({
          where: { id: { in: retired } },
          data: { deletedAt: new Date() },
        });
    });
  }
  const orders = await seedOrders(buyers);
  console.log(
    `Đã seed ${data.products.length} sản phẩm, ${data.categories.length} danh mục, ${sellers.size} gian hàng, ${orders} đơn hàng mới.`,
  );
}

async function seedOrders(buyers: number[]) {
  const day = 86_400_000;
  const hour = 3_600_000;
  const now = Date.now();
  let created = 0;
  for (const order of data.orders) {
    const idempotencyKey = `localtrade-demo-${order.key}`;
    if (
      await db.order.findUnique({
        where: { idempotencyKey },
        select: { id: true },
      })
    )
      continue;
    const buyer = data.buyers[order.buyer];
    const userId = buyers[order.buyer];
    const lines = await Promise.all(
      order.items.map(async ([code, variant, quantity]) => {
        const product = await db.product.findUniqueOrThrow({
          where: { slug: `localtrade-demo-${code}` },
          select: {
            id: true,
            name: true,
            createdById: true,
            images: true,
            skus: { where: { deletedAt: null }, orderBy: { id: 'asc' } },
          },
        });
        const sku = product.skus[variant] ?? product.skus[0];
        return { product, sku, quantity };
      }),
    );
    const total = lines.reduce(
      (sum, line) => sum + line.sku.price * line.quantity,
      0,
    );
    const placed = new Date(now - order.daysAgo * day - 2 * hour);
    const at = (hours: number) => new Date(placed.getTime() + hours * hour);
    const reached = (step: DemoOrder['status'][]) =>
      step.includes(order.status);
    const paid =
      order.status !== 'CANCELLED' &&
      order.status !== 'PENDING_PAYMENT' &&
      (order.method === 'BANK_TRANSFER' || order.status === 'DELIVERED');
    await db.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          amount: total,
          method:
            order.method === 'COD'
              ? PaymentMethod.COD
              : PaymentMethod.BANK_TRANSFER,
          status:
            order.status === 'CANCELLED'
              ? 'CANCELLED'
              : paid
                ? 'SUCCESS'
                : 'PENDING',
          code: buildPaymentCode(),
          idempotencyKey: `${idempotencyKey}:payment`,
          paidAt: paid ? at(order.method === 'COD' ? 30 : 0.2) : null,
          cancelledAt: order.status === 'CANCELLED' ? at(3) : null,
        },
      });
      const saved = await tx.order.create({
        data: {
          orderNumber: buildOrderNumber(),
          idempotencyKey,
          userId,
          status: order.status,
          subtotal: total,
          totalAmount: total,
          shippingFee: 0,
          taxAmount: 0,
          discountAmount: 0,
          receiver: {
            recipientName: buyer.name,
            phoneNumber: buyer.phone,
            countryCode: 'VN',
            ...buyer.address,
          },
          note: order.note,
          shopId: lines[0].product.createdById,
          paymentId: payment.id,
          createdById: userId,
          createdAt: placed,
          confirmedAt: reached([
            'PENDING_PICKUP',
            'PENDING_DELIVERY',
            'DELIVERED',
          ])
            ? at(1)
            : null,
          shippedAt: reached(['PENDING_DELIVERY', 'DELIVERED']) ? at(20) : null,
          deliveredAt: reached(['DELIVERED']) ? at(44) : null,
          cancelledAt: order.status === 'CANCELLED' ? at(3) : null,
          cancelReason: order.status === 'CANCELLED' ? order.note : null,
          items: {
            create: lines.map(({ product, sku, quantity }) => ({
              productName: product.name,
              skuPrice: sku.price,
              image: sku.image || product.images[0] || '',
              skuValue: sku.value,
              skuId: sku.id,
              quantity,
              productId: product.id,
              productTranslations: [],
            })),
          },
          products: {
            connect: [...new Set(lines.map(({ product }) => product.id))].map(
              (id) => ({ id }),
            ),
          },
        },
      });
      for (const [code, rating, content] of order.reviews ?? []) {
        const productId =
          lines[order.items.findIndex(([item]) => item === code)]?.product.id;
        if (!productId)
          throw new Error(`Đánh giá ${code} không thuộc đơn ${order.key}.`);
        await tx.review.create({
          data: {
            orderId: saved.id,
            productId,
            userId,
            rating,
            content,
            createdAt: at(50),
          },
        });
      }
    });
    created += 1;
  }
  return created;
}

void seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
