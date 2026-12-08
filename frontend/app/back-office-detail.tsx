'use client';

import { useEffect, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import {
  api,
  download,
  downloadEvidence,
  list,
  money,
  text,
  translate,
  useResource,
  type Category,
  type Language,
  type Listing,
  type Order,
} from './api-client';
import { orderStatus } from './customer';

export type User = {
  id: number;
  name: string;
  email: string;
  status: string;
  phoneNumber?: string;
  createdAt?: string;
  roleId?: number;
  role?: { id?: number; name: string };
};
type Receiver = {
  recipientName?: string;
  phoneNumber?: string;
  detail?: string;
  wardName?: string;
  districtName?: string;
  provinceName?: string;
};
export type SellerOrder = Omit<Order, 'items'> & {
  createdAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  subtotal?: number;
  shippingFee?: number;
  discountAmount?: number;
  note?: string | null;
  receiver?: Receiver;
  user?: { name: string; email: string };
  items: {
    id: number;
    productId?: number;
    productName: string;
    quantity: number;
    skuPrice?: number;
    image?: string;
  }[];
};
export type Run = (
  action: () => Promise<void>,
  success?: string,
) => Promise<void>;

export function labels(lang: Language) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  return {
    t,
    date: (value?: string | null) =>
      value
        ? new Date(value).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB')
        : '—',
    dateTime: (value?: string | null) =>
      value
        ? new Date(value).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', {
            dateStyle: 'short',
            timeStyle: 'short',
          })
        : '—',
    productState: (state?: string) =>
      state === 'VERIFIED'
        ? t('Đã xác thực', 'Verified')
        : state === 'REJECTED'
          ? t('Bị từ chối', 'Rejected')
          : t('Chờ duyệt', 'Pending review'),
    productTone: (state?: string) =>
      state === 'VERIFIED' ? 'ok' : state === 'REJECTED' ? 'bad' : 'wait',
    orderTone: (state: string) =>
      state === 'DELIVERED' ? 'ok' : state === 'CANCELLED' ? 'bad' : 'wait',
    order: (state: string) => orderStatus(lang, state),
    payment: (state?: string) =>
      (
        ({
          SUCCESS: t('Đã thanh toán', 'Paid'),
          PENDING: t('Chưa thanh toán', 'Unpaid'),
          FAILED: t('Thất bại', 'Failed'),
          CANCELLED: t('Đã hủy', 'Cancelled'),
        }) as Record<string, string>
      )[state ?? ''] ?? '—',
    method: (method?: string) =>
      (
        ({
          COD: t('Thanh toán khi nhận hàng', 'Cash on delivery'),
          BANK_TRANSFER: t('Chuyển khoản', 'Bank transfer'),
          SEPAY: t('Chuyển khoản SePay', 'SePay transfer'),
        }) as Record<string, string>
      )[method ?? ''] ??
      method ??
      '—',
    user: (state: string) =>
      state === 'ACTIVE'
        ? t('Hoạt động', 'Active')
        : state === 'BLOCKED'
          ? t('Đã khóa', 'Blocked')
          : t('Chưa kích hoạt', 'Inactive'),
    userTone: (state: string) =>
      state === 'ACTIVE' ? 'ok' : state === 'BLOCKED' ? 'bad' : 'wait',
    role: (role?: string) =>
      (
        ({
          Admin: t('Quản trị', 'Admin'),
          Seller: t('Người bán', 'Seller'),
          Client: t('Khách hàng', 'Customer'),
        }) as Record<string, string>
      )[role ?? ''] ??
      role ??
      '—',
  };
}

export function nextStep(order: SellerOrder) {
  return order.status === 'PENDING_PICKUP'
    ? order.confirmedAt
      ? 'ship'
      : 'confirm'
    : order.status === 'PENDING_DELIVERY'
      ? 'deliver'
      : undefined;
}

function DetailHead({
  back,
  onBack,
  title,
  children,
}: {
  back: string;
  onBack: () => void;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="detail-head">
      <button type="button" className="back-link" onClick={onBack}>
        ← {back}
      </button>
      <div className="detail-title">
        <h2>{title}</h2>
        {children}
      </div>
    </header>
  );
}

function Missing({
  lang,
  onBack,
  loading,
}: {
  lang: Language;
  onBack: () => void;
  loading: boolean;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  if (loading) return <p role="status">{t('Đang tải…', 'Loading…')}</p>;
  return (
    <section className="table-card detail-missing">
      <p>
        {t(
          'Không tìm thấy mục này. Có thể nó đã bị xóa.',
          'This item was not found. It may have been removed.',
        )}
      </p>
      <button type="button" className="button" onClick={onBack}>
        {t('Về danh sách', 'Back to the list')}
      </button>
    </section>
  );
}

export function ProductDetail({
  item,
  loading,
  lang,
  admin,
  busy,
  run,
  onBack,
  onEdit,
}: {
  item?: Listing;
  loading: boolean;
  lang: Language;
  admin: boolean;
  busy: boolean;
  run: Run;
  onBack: () => void;
  onEdit: () => void;
}) {
  const l = labels(lang);
  const { t } = l;
  const [rejecting, setRejecting] = useState(false);
  const [qr, setQr] = useState('');
  const verifyUrl =
    item?.publicCode &&
    item.status === 'VERIFIED' &&
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify/${item.publicCode}`
      : '';
  useEffect(() => {
    let alive = true;
    if (verifyUrl)
      void QRCode.toDataURL(verifyUrl, { width: 512, margin: 3 }).then(
        (url) => {
          if (alive) setQr(url);
        },
      );
    return () => {
      alive = false;
    };
  }, [verifyUrl]);
  if (!item) return <Missing lang={lang} onBack={onBack} loading={loading} />;
  const stock = item.product.skus[0]?.stock ?? 0;
  return (
    <div className="detail-page">
      <DetailHead
        back={
          admin
            ? t('Danh sách kiểm duyệt', 'Moderation list')
            : t('Sản phẩm của tôi', 'My products')
        }
        onBack={onBack}
        title={item.product.name}
      >
        <span className={`pill ${l.productTone(item.status)}`}>
          {l.productState(item.status)}
        </span>
      </DetailHead>
      <div className="detail-grid">
        <div className="detail-stack">
          <section className="table-card detail-main">
            <div className="detail-product">
              <div className="detail-media">
                {item.product.images[0] ? (
                  <img src={item.product.images[0]} alt={item.product.name} />
                ) : (
                  <span aria-hidden>✳</span>
                )}
              </div>
              <dl className="detail-list">
                <div>
                  <dt>{t('Chủ thể sản xuất', 'Producer')}</dt>
                  <dd>{item.producer}</dd>
                </div>
                <div>
                  <dt>{t('Tỉnh/thành', 'Province')}</dt>
                  <dd>{item.province}</dd>
                </div>
                <div>
                  <dt>{t('Số chứng nhận', 'Certificate')}</dt>
                  <dd className="mono">{item.certificate}</dd>
                </div>
                <div>
                  <dt>{t('Hạng OCOP', 'OCOP rating')}</dt>
                  <dd>
                    <span className="stars">{'★'.repeat(item.stars)}</span>{' '}
                    {item.stars} {t('sao', 'stars')}
                  </dd>
                </div>
                <div>
                  <dt>{t('Danh mục', 'Category')}</dt>
                  <dd>
                    {item.product.categories
                      .map((category) => category.name)
                      .join(', ') || '—'}
                  </dd>
                </div>
                <div>
                  <dt>{t('Giá bán', 'Price')}</dt>
                  <dd>
                    <strong>{money(item.product.basePrice)}</strong>
                  </dd>
                </div>
                <div>
                  <dt>{t('Gian hàng', 'Shop')}</dt>
                  <dd>{item.product.createdBy?.shop?.name ?? '—'}</dd>
                </div>
                <div>
                  <dt>{t('Cập nhật', 'Updated')}</dt>
                  <dd>{l.dateTime(item.updatedAt)}</dd>
                </div>
              </dl>
            </div>
            <h3>{t('Mô tả sản phẩm', 'Description')}</h3>
            <p className="detail-text">{item.description}</p>
          </section>
          <div className="detail-cards">
            <section className="table-card side-card">
              <h3>{t('Tồn kho', 'Inventory')}</h3>
              <p className="big-number">
                {stock}
                <small>{t('sản phẩm', 'units')}</small>
              </p>
              <form
                className="stock-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const element = event.currentTarget;
                  const form = new FormData(element);
                  void run(
                    async () => {
                      await api(
                        `localtrade/seller/products/${item.productId}/stock`,
                        'PATCH',
                        { delta: Number(text(form, 'delta')) },
                      );
                      element.reset();
                    },
                    t('Đã cập nhật tồn kho.', 'Inventory updated.'),
                  );
                }}
              >
                <input
                  name="delta"
                  type="number"
                  required
                  placeholder={t('+10 nhập, −5 xuất', '+10 in, −5 out')}
                  aria-label={t(
                    'Nhập (+) / xuất (−) kho',
                    'Add (+) / remove (−) stock',
                  )}
                />
                <button className="secondary small" disabled={busy}>
                  {t('Cập nhật', 'Update')}
                </button>
              </form>
            </section>
            {qr && (
              <section className="table-card side-card qr-card">
                <h3>{t('Tem QR truy xuất', 'Traceability QR')}</h3>
                <div className="qr-card-body">
                  <img
                    className="qr-preview"
                    src={qr}
                    alt={t('Mã QR tra cứu sản phẩm', 'Product lookup QR code')}
                  />
                  <div>
                    <p className="muted">
                      {t(
                        'In tem này lên bao bì để khách quét và xem nguồn gốc.',
                        'Print this label on the package so buyers can scan it.',
                      )}
                    </p>
                    <p className="mono small-text">{item.publicCode}</p>
                    <button
                      className="secondary small"
                      onClick={() =>
                        download(qr, `localtrade-${item.productId}.png`)
                      }
                    >
                      ⇩ {t('Tải mã QR', 'Download QR')}
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
        <aside className="detail-side">
          <section className="table-card side-card">
            <h3>{t('Kiểm duyệt', 'Review')}</h3>
            {item.status === 'PENDING' && admin && !rejecting && (
              <>
                <p className="muted">
                  {t(
                    'Đối chiếu minh chứng với thông tin hồ sơ trước khi quyết định.',
                    'Check the evidence against the submission before deciding.',
                  )}
                </p>
                <div className="side-actions">
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        async () => {
                          await api(
                            `localtrade/admin/reviews/${item.productId}`,
                            'PATCH',
                            { decision: 'VERIFIED' },
                          );
                        },
                        t('Đã duyệt sản phẩm.', 'Product approved.'),
                      )
                    }
                  >
                    ✓ {t('Duyệt sản phẩm', 'Approve')}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => setRejecting(true)}
                  >
                    {t('Từ chối', 'Reject')}
                  </button>
                </div>
              </>
            )}
            {item.status === 'PENDING' && admin && rejecting && (
              <form
                className="form-stack"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  void run(
                    async () => {
                      await api(
                        `localtrade/admin/reviews/${item.productId}`,
                        'PATCH',
                        { decision: 'REJECTED', reason: text(form, 'reason') },
                      );
                      setRejecting(false);
                    },
                    t('Đã từ chối hồ sơ.', 'Submission rejected.'),
                  );
                }}
              >
                <label>
                  {t(
                    'Lý do từ chối (gửi cho người bán)',
                    'Reason (sent to the seller)',
                  )}
                  <textarea
                    name="reason"
                    minLength={3}
                    maxLength={1000}
                    required
                    placeholder={t(
                      'Ví dụ: Số chứng nhận không khớp với minh chứng.',
                      'e.g. The certificate number does not match the evidence.',
                    )}
                  />
                </label>
                <div className="side-actions">
                  <button className="button danger-fill" disabled={busy}>
                    {t('Xác nhận từ chối', 'Confirm rejection')}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setRejecting(false)}
                  >
                    {t('Hủy', 'Cancel')}
                  </button>
                </div>
              </form>
            )}
            {item.status === 'PENDING' && !admin && (
              <p className="muted">
                {t(
                  'Hồ sơ đang chờ quản trị viên duyệt.',
                  'Waiting for an administrator to review.',
                )}
              </p>
            )}
            {item.status === 'VERIFIED' && (
              <p>
                {t(
                  'Đã xác thực OCOP và đang bán trên cửa hàng.',
                  'Verified and on sale in the store.',
                )}
              </p>
            )}
            {item.status === 'REJECTED' && (
              <p>
                {t('Lý do từ chối:', 'Reason:')}{' '}
                <strong>{item.reviewReason ?? '—'}</strong>
              </p>
            )}
            <button
              className="secondary small"
              onClick={() =>
                void run(() => downloadEvidence(item.productId), '')
              }
            >
              ⇩ {t('Tải minh chứng', 'Download evidence')}
            </button>
          </section>
          <section className="table-card side-card">
            <h3>{t('Thao tác khác', 'More actions')}</h3>
            <div className="side-actions">
              {!admin && (
                <button className="secondary" onClick={onEdit}>
                  ✎ {t('Sửa hồ sơ', 'Edit submission')}
                </button>
              )}
              <button
                className="flat danger"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        'Gỡ sản phẩm này khỏi cửa hàng?',
                        'Remove this product from the store?',
                      ),
                    )
                  ) {
                    void run(
                      async () => {
                        await api(
                          `localtrade/seller/products/${item.productId}`,
                          'DELETE',
                        );
                        onBack();
                      },
                      t('Đã gỡ sản phẩm.', 'Product removed.'),
                    );
                  }
                }}
              >
                {t('Gỡ khỏi cửa hàng', 'Remove from store')}
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function OrderDetail({
  order,
  loading,
  lang,
  busy,
  run,
  onBack,
}: {
  order?: SellerOrder;
  loading: boolean;
  lang: Language;
  busy: boolean;
  run: Run;
  onBack: () => void;
}) {
  const l = labels(lang);
  const { t } = l;
  if (!order) return <Missing lang={lang} onBack={onBack} loading={loading} />;
  const next = nextStep(order);
  const receiver = order.receiver ?? {};
  const address = [
    receiver.detail,
    receiver.wardName,
    receiver.districtName,
    receiver.provinceName,
  ]
    .filter(Boolean)
    .join(', ');
  const steps: [string, string | undefined | null][] =
    order.status === 'CANCELLED'
      ? [
          [t('Đặt hàng', 'Placed'), order.createdAt],
          [t('Đã hủy', 'Cancelled'), order.cancelledAt],
        ]
      : [
          [t('Đặt hàng', 'Placed'), order.createdAt],
          [t('Xác nhận', 'Confirmed'), order.confirmedAt],
          [t('Bắt đầu giao', 'Dispatched'), order.shippedAt],
          [t('Đã giao', 'Delivered'), order.deliveredAt],
        ];
  return (
    <div className="detail-page">
      <DetailHead
        back={t('Danh sách đơn hàng', 'Orders')}
        onBack={onBack}
        title={<span className="mono">{order.orderNumber}</span>}
      >
        <span className={`pill ${l.orderTone(order.status)}`}>
          {l.order(order.status)}
        </span>
        <span
          className={`pill ${order.payment?.status === 'SUCCESS' ? 'ok' : 'wait'}`}
        >
          {l.payment(order.payment?.status)}
        </span>
      </DetailHead>
      <div className="detail-grid">
        <div className="detail-main detail-stack">
          <section className="table-card">
            <header className="card-head">
              <h3>{t('Sản phẩm trong đơn', 'Items')}</h3>
            </header>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Sản phẩm', 'Product')}</th>
                    <th className="num">{t('Đơn giá', 'Price')}</th>
                    <th className="num">{t('SL', 'Qty')}</th>
                    <th className="num">{t('Thành tiền', 'Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((line) => (
                    <tr key={line.id}>
                      <td className="wrap">
                        <div className="cell-product">
                          {line.image ? (
                            <img src={line.image} alt="" loading="lazy" />
                          ) : (
                            <span aria-hidden>✳</span>
                          )}
                          {line.productId ? (
                            <a
                              className="inline-link"
                              href={`/admin/kiem-duyet/${line.productId}`}
                            >
                              <strong>{line.productName}</strong>
                            </a>
                          ) : (
                            <strong>{line.productName}</strong>
                          )}
                        </div>
                      </td>
                      <td className="num">
                        {line.skuPrice != null ? money(line.skuPrice) : '—'}
                      </td>
                      <td className="num">{line.quantity}</td>
                      <td className="num">
                        <strong>
                          {line.skuPrice != null
                            ? money(line.skuPrice * line.quantity)
                            : '—'}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="totals">
              {order.subtotal != null && (
                <div>
                  <dt>{t('Tạm tính', 'Subtotal')}</dt>
                  <dd>{money(order.subtotal)}</dd>
                </div>
              )}
              {order.shippingFee != null && (
                <div>
                  <dt>{t('Phí vận chuyển', 'Shipping')}</dt>
                  <dd>{money(order.shippingFee)}</dd>
                </div>
              )}
              {!!order.discountAmount && (
                <div>
                  <dt>{t('Giảm giá', 'Discount')}</dt>
                  <dd>−{money(order.discountAmount)}</dd>
                </div>
              )}
              <div className="grand">
                <dt>{t('Tổng thanh toán', 'Total')}</dt>
                <dd>{money(order.totalAmount)}</dd>
              </div>
            </dl>
          </section>
          <div className="detail-cards">
            <section className="table-card side-card">
              <h3>{t('Người nhận', 'Recipient')}</h3>
              <dl className="detail-list compact">
                <div>
                  <dt>{t('Họ tên', 'Name')}</dt>
                  <dd>{receiver.recipientName ?? '—'}</dd>
                </div>
                <div>
                  <dt>{t('Điện thoại', 'Phone')}</dt>
                  <dd>{receiver.phoneNumber ?? '—'}</dd>
                </div>
                <div>
                  <dt>{t('Địa chỉ', 'Address')}</dt>
                  <dd>{address || '—'}</dd>
                </div>
                {order.note && (
                  <div>
                    <dt>{t('Ghi chú', 'Note')}</dt>
                    <dd>{order.note}</dd>
                  </div>
                )}
              </dl>
            </section>
            <section className="table-card side-card">
              <h3>{t('Khách hàng & thanh toán', 'Customer & payment')}</h3>
              <dl className="detail-list compact">
                <div>
                  <dt>{t('Tài khoản', 'Account')}</dt>
                  <dd>
                    {order.user?.name ?? '—'}
                    {order.user?.email && <small>{order.user.email}</small>}
                  </dd>
                </div>
                <div>
                  <dt>{t('Phương thức', 'Method')}</dt>
                  <dd>{l.method(order.payment?.method)}</dd>
                </div>
                <div>
                  <dt>{t('Trạng thái', 'Status')}</dt>
                  <dd>{l.payment(order.payment?.status)}</dd>
                </div>
              </dl>
            </section>
            <section className="table-card side-card">
              <h3>{t('Thông tin đơn', 'Order info')}</h3>
              <dl className="detail-list compact">
                <div>
                  <dt>{t('Mã đơn', 'Order number')}</dt>
                  <dd className="mono">{order.orderNumber}</dd>
                </div>
                <div>
                  <dt>{t('Ngày đặt', 'Placed on')}</dt>
                  <dd>{l.dateTime(order.createdAt)}</dd>
                </div>
                <div>
                  <dt>{t('Số sản phẩm', 'Items')}</dt>
                  <dd>
                    {t(
                      `${order.items.length} mặt hàng · ${order.items.reduce((sum, line) => sum + line.quantity, 0)} sản phẩm`,
                      `${order.items.length} lines · ${order.items.reduce((sum, line) => sum + line.quantity, 0)} units`,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t('Tổng thanh toán', 'Total')}</dt>
                  <dd>
                    <strong>{money(order.totalAmount)}</strong>
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
        <aside className="detail-side">
          <section className="table-card side-card">
            <h3>{t('Xử lý đơn', 'Fulfilment')}</h3>
            <ol className="timeline">
              {steps.map(([label, at]) => (
                <li key={label} className={at ? 'done' : ''}>
                  <b>{label}</b>
                  <small>{l.dateTime(at)}</small>
                </li>
              ))}
            </ol>
            {next ? (
              <button
                className="button"
                disabled={busy}
                onClick={() =>
                  void run(
                    async () => {
                      await api(
                        `localtrade/seller/orders/${order.id}`,
                        'PATCH',
                        { action: next },
                      );
                    },
                    t('Đã cập nhật đơn hàng.', 'Order updated.'),
                  )
                }
              >
                {next === 'confirm'
                  ? t('Xác nhận đơn', 'Confirm order')
                  : next === 'ship'
                    ? t('Bắt đầu giao hàng', 'Mark as dispatched')
                    : t('Xác nhận đã giao', 'Mark as delivered')}
              </button>
            ) : (
              <p className="muted">
                {order.status === 'PENDING_PAYMENT'
                  ? t('Đang chờ khách thanh toán.', 'Waiting for payment.')
                  : t('Không còn bước cần xử lý.', 'Nothing left to do.')}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export function UserDetail({
  user,
  loading,
  lang,
  busy,
  run,
  onBack,
}: {
  user?: User;
  loading: boolean;
  lang: Language;
  busy: boolean;
  run: Run;
  onBack: () => void;
}) {
  const l = labels(lang);
  const { t } = l;
  const roles = useResource<
    { id: number; name: string }[] | { items: { id: number; name: string }[] }
  >(user ? 'roles?size=100' : null);
  if (!user) return <Missing lang={lang} onBack={onBack} loading={loading} />;
  const roleId = user.role?.id ?? user.roleId;
  return (
    <div className="detail-page">
      <DetailHead
        back={t('Danh sách người dùng', 'Users')}
        onBack={onBack}
        title={user.name}
      >
        <span className={`pill ${l.userTone(user.status)}`}>
          {l.user(user.status)}
        </span>
      </DetailHead>
      <div className="detail-grid">
        <form
          key={`${user.id}-${user.name}-${user.status}-${roleId}`}
          className="table-card detail-main form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const body: Record<string, unknown> = {
              name: text(form, 'name'),
              status: text(form, 'status'),
            };
            const phone = text(form, 'phoneNumber');
            if (phone && phone !== user.phoneNumber) body.phoneNumber = phone;
            const role = Number(text(form, 'roleId'));
            if (role && role !== roleId) body.roleId = role;
            void run(
              async () => {
                await api(`users/${user.id}`, 'PATCH', body);
              },
              t('Đã lưu người dùng.', 'User saved.'),
            );
          }}
        >
          <h3>{t('Thông tin tài khoản', 'Account details')}</h3>
          <div className="form-grid">
            <label>
              {t('Họ tên', 'Name')}
              <input
                name="name"
                defaultValue={user.name}
                required
                maxLength={100}
              />
            </label>
            <label>
              Email
              <input value={user.email} readOnly disabled />
            </label>
            <label>
              {t('Điện thoại', 'Phone')}
              <input
                name="phoneNumber"
                type="tel"
                defaultValue={user.phoneNumber ?? ''}
                placeholder="09xxxxxxxx"
              />
            </label>
            <label>
              {t('Vai trò', 'Role')}
              <select name="roleId" defaultValue={roleId ?? ''}>
                {!roleId && <option value="">—</option>}
                {(list(roles.data).length
                  ? list(roles.data)
                  : roleId
                    ? [{ id: roleId, name: user.role?.name ?? '' }]
                    : []
                ).map((role) => (
                  <option key={role.id} value={role.id}>
                    {l.role(role.name)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Trạng thái', 'Status')}
              <select name="status" defaultValue={user.status}>
                {['ACTIVE', 'INACTIVE', 'BLOCKED'].map((state) => (
                  <option key={state} value={state}>
                    {l.user(state)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="actions">
            <button className="button" disabled={busy}>
              {t('Lưu thay đổi', 'Save changes')}
            </button>
          </div>
        </form>
        <aside className="detail-side">
          <section className="table-card side-card">
            <h3>{t('Tóm tắt', 'Summary')}</h3>
            <dl className="detail-list compact">
              <div>
                <dt>{t('Mã người dùng', 'User ID')}</dt>
                <dd className="mono">#{user.id}</dd>
              </div>
              <div>
                <dt>{t('Vai trò', 'Role')}</dt>
                <dd>{l.role(user.role?.name)}</dd>
              </div>
              <div>
                <dt>{t('Ngày tạo', 'Joined')}</dt>
                <dd>{l.dateTime(user.createdAt)}</dd>
              </div>
            </dl>
          </section>
          <section className="table-card side-card">
            <h3>
              {user.status === 'BLOCKED'
                ? t('Mở khóa tài khoản', 'Unblock account')
                : t('Khóa tài khoản', 'Block account')}
            </h3>
            <p className="muted">
              {user.status === 'BLOCKED'
                ? t(
                    'Cho phép người dùng đăng nhập và mua bán trở lại.',
                    'Let this user sign in and trade again.',
                  )
                : t(
                    'Người dùng bị khóa không thể đăng nhập.',
                    'Blocked users cannot sign in.',
                  )}
            </p>
            <button
              className={
                user.status === 'BLOCKED' ? 'button' : 'secondary danger'
              }
              disabled={busy}
              onClick={() =>
                void run(
                  async () => {
                    await api(`users/${user.id}`, 'PATCH', {
                      status: user.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED',
                    });
                  },
                  user.status === 'BLOCKED'
                    ? t('Đã mở khóa tài khoản.', 'Account unblocked.')
                    : t('Đã khóa tài khoản.', 'Account blocked.'),
                )
              }
            >
              {user.status === 'BLOCKED'
                ? t('Mở khóa', 'Unblock')
                : t('Khóa tài khoản', 'Block account')}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function CategoryDetail({
  category,
  lang,
  busy,
  run,
  onBack,
}: {
  category?: Category;
  lang: Language;
  busy: boolean;
  run: Run;
  onBack: () => void;
}) {
  const l = labels(lang);
  const { t } = l;
  const products = useResource<{ items: Listing[]; total: number }>(
    category ? `localtrade/catalog?categoryId=${category.id}` : null,
    0,
    false,
  );
  if (!category) return <Missing lang={lang} onBack={onBack} loading={false} />;
  return (
    <div className="detail-page">
      <DetailHead
        back={t('Danh sách danh mục', 'Categories')}
        onBack={onBack}
        title={category.name}
      >
        <span className="pill ok">
          {t(
            `${category.productCount ?? 0} sản phẩm`,
            `${category.productCount ?? 0} products`,
          )}
        </span>
      </DetailHead>
      <div className="detail-grid">
        <section className="table-card detail-main">
          <header className="card-head">
            <h3>
              {t(
                'Sản phẩm đang bán trong danh mục',
                'Products on sale in this category',
              )}
            </h3>
          </header>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('Sản phẩm', 'Product')}</th>
                  <th>{t('Tỉnh/thành', 'Province')}</th>
                  <th>{t('Hạng', 'Rating')}</th>
                  <th className="num">{t('Giá', 'Price')}</th>
                </tr>
              </thead>
              <tbody>
                {products.data?.items.length ? (
                  products.data.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="wrap">
                        <div className="cell-product">
                          {item.product.images[0] ? (
                            <img
                              src={item.product.images[0]}
                              alt=""
                              loading="lazy"
                            />
                          ) : (
                            <span aria-hidden>✳</span>
                          )}
                          <strong>{item.product.name}</strong>
                        </div>
                      </td>
                      <td>{item.province}</td>
                      <td>{item.stars} ★</td>
                      <td className="num">{money(item.product.basePrice)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="no-match">
                      {products.loading
                        ? t('Đang tải…', 'Loading…')
                        : t(
                            'Chưa có sản phẩm đang bán.',
                            'No products on sale yet.',
                          )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <aside className="detail-side">
          <form
            key={category.name}
            className="table-card side-card form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(
                async () => {
                  await api(`categories/${category.id}`, 'PATCH', {
                    name: text(form, 'name'),
                  });
                },
                t('Đã đổi tên danh mục.', 'Category renamed.'),
              );
            }}
          >
            <h3>{t('Sửa danh mục', 'Edit category')}</h3>
            <label>
              {t('Tên danh mục', 'Category name')}
              <input
                name="name"
                defaultValue={category.name}
                required
                maxLength={200}
              />
            </label>
            <button className="button" disabled={busy}>
              {t('Lưu tên', 'Save name')}
            </button>
          </form>
          <section className="table-card side-card">
            <h3>{t('Xóa danh mục', 'Delete category')}</h3>
            <p className="muted">
              {t(
                'Sản phẩm trong danh mục sẽ không còn được xếp vào đây.',
                'Products will no longer be listed under this category.',
              )}
            </p>
            <button
              className="secondary danger"
              disabled={busy}
              onClick={() => {
                if (confirm(t('Xóa danh mục này?', 'Delete this category?'))) {
                  void run(
                    async () => {
                      await api(`categories/${category.id}`, 'DELETE');
                      onBack();
                    },
                    t('Đã xóa danh mục.', 'Category deleted.'),
                  );
                }
              }}
            >
              {t('Xóa danh mục', 'Delete category')}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
