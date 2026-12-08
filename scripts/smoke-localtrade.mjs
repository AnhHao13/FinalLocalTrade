import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.loadEnvFile(fileURLToPath(new URL('../ecommerce-backend-main/.env', import.meta.url)));
const origin = process.argv[2] ?? 'http://127.0.0.1:3000';
if (!['127.0.0.1', 'localhost'].includes(new URL(origin).hostname)) {
  throw new Error('Use this test with the local environment.');
}
const evidence = [];
const report = new URL('../evidence/local/smoke.json', import.meta.url);
mkdirSync(new URL('../evidence/local/', import.meta.url), { recursive: true });

async function call(path, { token, body, method = 'GET', status = 200, binary = false, requestHeaders, direct = false } = {}) {
  const headers = new Headers(requestHeaders);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const target = direct ? `http://127.0.0.1:${Number(process.env.PORT || '3001')}` : origin;
  const response = await fetch(`${target}/api/${path}`, {
    method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  if (binary && response.status === status) return response.arrayBuffer();
  const payload = await response.json().catch(() => ({}));
  assert.equal(response.status, status, `${method} ${path} - ${payload.message ?? response.statusText}`);
  return payload.data ?? payload;
}

async function login(email, password) {
  const data = await call('auth/login', { method: 'POST', body: { email, password } });
  assert.ok(data.accessToken);
  return data.accessToken;
}

function submission(name, categoryId) {
  const form = new FormData();
  const fields = { name, categoryId, description: 'Kiểm thử gửi hồ sơ OCOP tại máy', province: 'Đồng Tháp',
    producer: 'Chủ thể thử nghiệm', stars: 4, certificate: 'DEMO-TEST', price: 42000, stock: 8 };
  for (const [key, value] of Object.entries(fields)) form.set(key, String(value));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYu0AAAAASUVORK5CYII=', 'base64');
  form.set('evidence', new Blob([png], { type: 'image/png' }), 'test.png');
  return form;
}

try {
  await call('health/ready');
  const password = process.env.LOCALTRADE_DEMO_PASSWORD;
  const [buyer, seller, admin] = await Promise.all([
    login('buyer@localtrade.example', password), login('seller@localtrade.example', password),
    login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD),
  ]);
  assert.equal((await call('localtrade/session', { token: admin })).admin, true);
  assert.equal((await call('localtrade/session', { token: seller })).seller, true);
  assert.equal((await call('localtrade/session', { token: buyer })).seller, false);
  await call('localtrade/admin/reviews', { token: buyer, status: 403 });
  evidence.push('Đăng nhập ba vai trò và giới hạn quyền quản trị');

  const { categories } = await call('localtrade/facets');
  assert.ok(categories.length > 0);
  const name = `Sản phẩm kiểm thử ${Date.now()}`;
  const item = await call('localtrade/seller/products', {
    method: 'POST', body: submission(name, categories[0].id), token: seller, status: 201,
  });
  const { productId } = item;
  const route = `localtrade/admin/reviews/${productId}`;
  assert.equal(item.status, 'PENDING');
  assert.equal(item.publicCode, null);
  await call(`localtrade/catalog/${productId}`, { status: 404 });
  await call(`localtrade/verify/${crypto.randomUUID()}`, { status: 404 });
  await call(`localtrade/evidence/${productId}`, { token: buyer, status: 403 });
  assert.ok((await call(`localtrade/evidence/${productId}`, { token: admin, binary: true })).byteLength > 0);
  evidence.push('Hồ sơ chờ duyệt ẩn khỏi catalog, QR sai và phân quyền tệp');

  await call(route, { token: admin, method: 'PATCH', body: { decision: 'REJECTED', reason: 'Cần kiểm tra chứng nhận' } });
  await call(`localtrade/catalog/${productId}`, { status: 404 });
  await call(`localtrade/seller/products/${productId}`, { token: seller, method: 'PATCH', body: submission(name, categories[0].id) });
  await call(route, { token: admin, method: 'PATCH', body: { decision: 'VERIFIED' } });
  await call(route, { token: admin, method: 'PATCH', body: { decision: 'VERIFIED' }, status: 409 });
  const verified = await call(`localtrade/catalog/${productId}`);
  assert.equal((await call(`localtrade/verify/${verified.publicCode}`)).productId, productId);
  const results = await call(`localtrade/catalog?${new URLSearchParams({ search: name, province: 'Đồng Tháp', categoryId: String(categories[0].id) })}`);
  assert.ok(results.items.some((row) => row.productId === productId));
  evidence.push('Từ chối, gửi lại, duyệt, tra cứu QR và lọc theo tỉnh');

  const skuId = verified.product.skus[0].id;
  const cart = await call('cart/items', { token: buyer, method: 'POST', body: { skuId, quantity: 1 }, status: 201 });
  const receiver = { recipientName: 'Khách mua demo', phoneNumber: '0900000000', detail: 'Địa chỉ minh họa', provinceName: 'Đồng Tháp' };
  const order = await call('orders', { token: buyer, method: 'POST', status: 201, body: {
    idempotencyKey: crypto.randomUUID(), cartItemIds: [cart.id], paymentMethod: 'COD',
    receiver,
  } });
  const orderId = order.orders[0].id;
  for (const action of ['confirm', 'ship', 'deliver']) {
    await call(`localtrade/seller/orders/${orderId}`, { token: seller, method: 'PATCH', body: { action } });
  }
  const stats = await call('localtrade/statistics', { token: seller });
  assert.ok(stats.paidOrders >= 1 && stats.revenue >= 42000);
  await call('reviews', { token: buyer, method: 'POST', body: { orderId, productId, rating: 5, content: 'Đánh giá kiểm thử' }, status: 201 });
  await call(`localtrade/orders/${orderId}/reorder`, { token: buyer, method: 'POST', status: 201 });
  evidence.push('Giỏ hàng, COD, xử lý giao hàng, đánh giá, mua lại và thống kê');

  const updatedCart = await call('cart', { token: buyer });
  const selectedCartItem = updatedCart.items.find(({ sku }) => sku.id === skuId);
  assert.ok(selectedCartItem);
  const transfer = await call('orders', { token: buyer, method: 'POST', status: 201, body: {
    idempotencyKey: crypto.randomUUID(), cartItemIds: [selectedCartItem.id],
    paymentMethod: 'BANK_TRANSFER', receiver,
  } });
  const transferId = transfer.orders[0].id;
  const pending = await call(`orders/${transferId}`, { token: buyer });
  assert.equal(pending.status, 'PENDING_PAYMENT');
  assert.ok(pending.payment.code);
  const notify = (amount) => call('payments/webhook/bank-transfer', {
    method: 'POST', status: 201, direct: true, requestHeaders: { 'x-api-key': process.env.SECRET_API_KEY },
    body: { gateway: 'LOCALTRADE_TEST', amount, paymentCode: pending.payment.code },
  });
  assert.equal((await notify(pending.totalAmount + 1000)).ignored, true);
  assert.equal((await call(`orders/${transferId}`, { token: buyer })).status, 'PENDING_PAYMENT');
  assert.equal((await notify(pending.totalAmount)).matched, true);
  assert.equal((await notify(pending.totalAmount)).alreadyProcessed, true);
  assert.equal((await call(`orders/${transferId}`, { token: buyer })).status, 'PENDING_PICKUP');
  evidence.push('Thông báo chuyển khoản mô phỏng, kiểm tra số tiền và xử lý gửi trùng');

  const thread = await call('conversations', { token: buyer, method: 'POST', status: 201, body: {
    type: 'DIRECT', participantIds: [verified.product.createdById],
  } });
  const content = 'Tin nhắn kiểm thử LocalTrade';
  await call(`conversations/${thread.id}/messages`, { token: buyer, method: 'POST', status: 201, body: { content } });
  const received = await call(`conversations/${thread.id}/messages`, { token: seller });
  assert.ok((Array.isArray(received) ? received : received.messages).some((message) => message.content === content));
  evidence.push('Nhắn tin giữa người mua và người bán');

  await call('payments/webhook/sepay', { method: 'POST', status: 401, body: {
    id: 1, transferType: 'in', transferAmount: 42000, accountNumber: 'TEST', content: 'TEST',
  } });
  evidence.push('Webhook SePay từ chối yêu cầu thiếu khóa');
  console.log(evidence.join('\n'));
  writeFileSync(report, JSON.stringify({ passed: evidence }, null, 2));
} catch (error) {
  writeFileSync(report, JSON.stringify({ passed: evidence, failure: String(error) }, null, 2));
  throw error;
}
