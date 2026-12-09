'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  api,
  errorMessage,
  list,
  money,
  text,
  translate,
  useResource,
  type Actor,
  type Language,
  type Order,
  type Tokens,
} from './api-client';
import { pageOf, Pager } from './table-tools';
import { toast } from './toast';

function useAction() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>, success = '') => {
    setMessage('');
    setBusy(true);
    try {
      await action();
      setMessage(success);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return { run, busy, message };
}

export function SignIn({
  lang,
  close,
  login,
}: {
  lang: Language;
  close: () => void;
  login: (tokens: Tokens) => Promise<void>;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const action = useAction();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const confirmPassword = String(form.get('confirm') ?? '');
    void action.run(
      async () => {
        if (mode === 'login') {
          const tokens = await api<Tokens>(
            'auth/login',
            'POST',
            { email, password },
            false,
          );
          await login(tokens);
        } else {
          const code = text(form, 'code');
          if (mode === 'register') {
            await api(
              'auth/register',
              'POST',
              {
                email,
                password,
                confirmPassword,
                name: text(form, 'name'),
                code,
              },
              false,
            );
          } else {
            await api(
              'auth/forgot-password',
              'POST',
              {
                email,
                code,
                newPassword: password,
                confirmNewPassword: confirmPassword,
              },
              false,
            );
          }
          setMode('login');
        }
      },
      mode === 'login'
        ? ''
        : t('Đã lưu. Bạn có thể đăng nhập.', 'Saved. You can sign in.'),
    );
  };
  return (
    <div className="overlay" onClick={close}>
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="close flat"
          onClick={close}
          aria-label={t('Đóng', 'Close')}
        >
          ×
        </button>
        <h2 id="signin-title">
          {mode === 'register'
            ? t('Đăng ký', 'Register')
            : mode === 'reset'
              ? t('Đặt lại mật khẩu', 'Reset password')
              : t('Đăng nhập', 'Sign in')}
        </h2>
        <form className="form-stack" onSubmit={submit}>
          {mode === 'register' && (
            <label>
              {t('Họ tên', 'Full name')}
              <input name="name" required autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </label>
          {mode !== 'login' && (
            <div className="inline-field">
              <label>
                OTP
                <input
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                />
              </label>
              <button
                type="button"
                className="secondary"
                disabled={action.busy || !email}
                onClick={() =>
                  void action.run(
                    async () => {
                      await api(
                        'auth/otp',
                        'POST',
                        {
                          email,
                          type:
                            mode === 'register'
                              ? 'REGISTER'
                              : 'FORGOT_PASSWORD',
                        },
                        false,
                      );
                    },
                    t(
                      'Đã gửi OTP. Kiểm tra email.',
                      'OTP sent. Check your email.',
                    ),
                  )
                }
              >
                {t('Gửi OTP', 'Send OTP')}
              </button>
            </div>
          )}
          <label>
            {t('Mật khẩu', 'Password')}
            <input
              name="password"
              type="password"
              required
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
            />
          </label>
          {mode !== 'login' && (
            <label>
              {t('Nhập lại mật khẩu', 'Confirm password')}
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          <button className="button" disabled={action.busy}>
            {mode === 'login'
              ? t('Đăng nhập', 'Sign in')
              : t('Xác nhận', 'Confirm')}
          </button>
          {action.message && (
            <p role="status" className="status">
              {action.message}
            </p>
          )}
        </form>
        <div className="actions">
          <button
            className="flat"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login'
              ? t('Đăng ký', 'Register')
              : t('Về đăng nhập', 'Back to sign in')}
          </button>
          {mode === 'login' && (
            <button className="flat" onClick={() => setMode('reset')}>
              {t('Quên mật khẩu', 'Forgot password')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

type Profile = { name: string; email: string; phoneNumber?: string | null };
type Address = DeliveryAddress & {
  id: number;
  isDefault?: boolean;
  provinceId?: number;
  districtId?: number;
  wardCode?: string;
};
type DeliveryAddress = {
  recipientName: string;
  phoneNumber: string;
  detail: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
};
type Province = { ProvinceID: number; ProvinceName: string };
type District = { DistrictID: number; DistrictName: string };
type Ward = { WardCode: string; WardName: string };
type Suggestion = {
  description: string;
  place_id: string;
  structured_formatting?: { main_text: string };
  compound?: { province: string; district: string; commune: string };
};
type AddressResponse<T> = T[] | { data: T[] };

export function AddressFields({
  lang,
  value,
}: {
  lang: Language;
  value?: Address;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [province, setProvince] = useState(value?.provinceName ?? '');
  const [district, setDistrict] = useState(value?.districtName ?? '');
  const [ward, setWard] = useState(value?.wardName ?? '');
  const [detail, setDetail] = useState(value?.detail ?? '');
  const [suggest, setSuggest] = useState('');
  const provinces = useResource<AddressResponse<Province>>(
    'address/provinces',
    0,
    false,
  );
  const allProvinces = list(provinces.data);
  const provinceId =
    allProvinces.find((row) => row.ProvinceName === province)?.ProvinceID ??
    (province === value?.provinceName ? value?.provinceId : undefined);
  const districts = useResource<AddressResponse<District>>(
    provinceId ? `address/provinces/${provinceId}/districts` : null,
    0,
    false,
  );
  const allDistricts = list(districts.data);
  const districtId =
    allDistricts.find((row) => row.DistrictName === district)?.DistrictID ??
    (district === value?.districtName ? value?.districtId : undefined);
  const wards = useResource<AddressResponse<Ward>>(
    districtId ? `address/districts/${districtId}/wards` : null,
    0,
    false,
  );
  const allWards = list(wards.data);
  const wardCode =
    allWards.find((row) => row.WardName === ward)?.WardCode ??
    (ward === value?.wardName ? value?.wardCode : undefined);
  const fallback = useResource<AddressResponse<Suggestion>>(
    suggest.length >= 4
      ? `address/autocomplete?q=${encodeURIComponent(suggest)}`
      : null,
    0,
    false,
  );
  const predictions = list(fallback.data);
  const id = useId();
  return (
    <div className="form-grid">
      <label>
        {t('Người nhận', 'Recipient')}
        <input
          name="recipientName"
          defaultValue={value?.recipientName}
          autoComplete="name"
          required
        />
      </label>
      <label>
        {t('Số điện thoại', 'Phone')}
        <input
          name="phoneNumber"
          type="tel"
          defaultValue={value?.phoneNumber}
          autoComplete="tel"
          minLength={8}
          required
        />
      </label>
      <label>
        {t('Tỉnh/thành', 'Province')}
        <input
          name="provinceName"
          list={`province-${id}`}
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setDistrict('');
            setWard('');
          }}
          required
        />
      </label>
      <datalist id={`province-${id}`}>
        {allProvinces.map((row) => (
          <option key={row.ProvinceID} value={row.ProvinceName} />
        ))}
      </datalist>
      <label>
        {t('Quận/huyện', 'District')}
        <input
          name="districtName"
          list={`district-${id}`}
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setWard('');
          }}
        />
      </label>
      <datalist id={`district-${id}`}>
        {allDistricts.map((row) => (
          <option key={row.DistrictID} value={row.DistrictName} />
        ))}
      </datalist>
      <label>
        {t('Phường/xã', 'Ward')}
        <input
          name="wardName"
          list={`ward-${id}`}
          value={ward}
          onChange={(e) => setWard(e.target.value)}
        />
      </label>
      <datalist id={`ward-${id}`}>
        {allWards.map((row) => (
          <option key={row.WardCode} value={row.WardName} />
        ))}
      </datalist>
      <label>
        {t('Số nhà và đường', 'Street address')}
        <input
          name="detail"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          required
          autoComplete="street-address"
        />
      </label>
      <input type="hidden" name="provinceId" value={provinceId ?? ''} />
      <input type="hidden" name="districtId" value={districtId ?? ''} />
      <input type="hidden" name="wardCode" value={wardCode ?? ''} />
      {(provinces.error || districts.error || wards.error || !provinceId) && (
        <div className="actions span">
          <button
            type="button"
            className="flat"
            disabled={detail.length < 4}
            onClick={() => setSuggest(detail)}
          >
            {t('Tìm gợi ý từ Goong', 'Get Goong suggestions')}
          </button>
          {fallback.error && (
            <span>
              {t(
                'Gợi ý tạm thời không có. Bạn có thể nhập tay.',
                'Suggestions are unavailable. Enter the address manually.',
              )}
            </span>
          )}
          {predictions.map((item) => (
            <button
              type="button"
              className="secondary"
              key={item.place_id}
              onClick={() => {
                setDetail(
                  item.structured_formatting?.main_text || item.description,
                );
                if (item.compound?.province)
                  setProvince(item.compound.province);
                if (item.compound?.district)
                  setDistrict(item.compound.district);
                if (item.compound?.commune) setWard(item.compound.commune);
                setSuggest('');
              }}
            >
              {item.description}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function recipient(form: FormData): DeliveryAddress {
  return {
    recipientName: text(form, 'recipientName'),
    phoneNumber: text(form, 'phoneNumber'),
    detail: text(form, 'detail'),
    provinceName: text(form, 'provinceName') || undefined,
    districtName: text(form, 'districtName') || undefined,
    wardName: text(form, 'wardName') || undefined,
  };
}

export function Account({
  actor,
  lang,
  onLogout,
  openAddresses,
  refreshActor,
}: {
  actor: Actor;
  lang: Language;
  onLogout: () => void;
  openAddresses: () => void;
  refreshActor: () => Promise<void>;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const profile = useResource<Profile>('profile');
  const action = useAction();
  const [showShop, setShowShop] = useState(false);
  return (
    <>
      <h1>{t('Tài khoản', 'Account')}</h1>
      {profile.error && <p role="alert">{profile.error}</p>}
      {profile.data && (
        <form
          key={profile.data.name}
          className="panel form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void action.run(
              async () => {
                await api('profile', 'PATCH', { name: text(form, 'name') });
              },
              t('Đã lưu hồ sơ.', 'Profile saved.'),
            );
          }}
        >
          <label>
            {t('Họ và tên', 'Full name')}
            <input name="name" defaultValue={profile.data.name} required />
          </label>
          <p>{profile.data.email}</p>
          <div className="actions">
            <button className="button" disabled={action.busy}>
              {t('Lưu hồ sơ', 'Save profile')}
            </button>
            <button type="button" className="secondary" onClick={openAddresses}>
              {t('Sổ địa chỉ', 'Address book')}
            </button>
          </div>
        </form>
      )}
      <div className="actions">
        {!actor.seller && !actor.admin && (
          <button className="secondary" onClick={() => setShowShop(!showShop)}>
            {t('Mở gian hàng', 'Open a shop')}
          </button>
        )}
        <button className="flat" onClick={onLogout}>
          {t('Đăng xuất', 'Sign out')}
        </button>
      </div>
      {showShop && (
        <form
          className="panel form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void action.run(
              async () => {
                const {
                  phoneNumber,
                  detail,
                  provinceName,
                  districtName,
                  wardName,
                } = recipient(form);
                await api('shop/register', 'POST', {
                  name: text(form, 'shopName'),
                  phoneNumber,
                  detail,
                  provinceName,
                  districtName,
                  wardName,
                  provinceId: Number(text(form, 'provinceId')),
                  districtId: Number(text(form, 'districtId')),
                  wardCode: text(form, 'wardCode') || 'MANUAL',
                });
                await refreshActor();
                setShowShop(false);
              },
              t('Đã mở gian hàng.', 'Shop opened.'),
            );
          }}
        >
          <label>
            {t('Tên gian hàng', 'Shop name')}
            <input name="shopName" required />
          </label>
          <AddressFields lang={lang} />
          <button className="button" disabled={action.busy}>
            {t('Đăng ký gian hàng', 'Register shop')}
          </button>
        </form>
      )}
      {action.message && (
        <p role="status" className="status">
          {action.message}
        </p>
      )}
    </>
  );
}

export function Addresses({ lang }: { lang: Language }) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [version, revise] = useState(0);
  const [edit, setEdit] = useState<Address>();
  const resource = useResource<Address[]>('profile/addresses', version);
  const action = useAction();
  return (
    <>
      <h1>{t('Sổ địa chỉ', 'Address book')}</h1>
      {resource.error && <p role="alert">{resource.error}</p>}
      <ul className="records">
        {list(resource.data).map((address) => (
          <li key={address.id}>
            <div>
              <strong>{address.recipientName}</strong>
              <p>
                {address.detail}, {address.provinceName}
              </p>
            </div>
            <div className="actions">
              <button className="secondary" onClick={() => setEdit(address)}>
                {t('Sửa', 'Edit')}
              </button>
              <button
                className="flat"
                onClick={() =>
                  void action.run(async () => {
                    await api(`profile/addresses/${address.id}`, 'DELETE');
                    revise(version + 1);
                  })
                }
              >
                {t('Xóa', 'Delete')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="panel form-stack"
        key={edit?.id ?? version}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void action.run(
            async () => {
              await api(
                edit ? `profile/addresses/${edit.id}` : 'profile/addresses',
                edit ? 'PATCH' : 'POST',
                {
                  ...recipient(form),
                  provinceId: Number(text(form, 'provinceId')),
                  districtId: Number(text(form, 'districtId')),
                  wardCode: text(form, 'wardCode') || 'MANUAL',
                  isDefault: form.has('isDefault') || undefined,
                },
              );
              setEdit(undefined);
              revise(version + 1);
            },
            t('Đã lưu địa chỉ.', 'Address saved.'),
          );
        }}
      >
        <AddressFields lang={lang} value={edit} />
        <label className="check">
          <input
            name="isDefault"
            type="checkbox"
            defaultChecked={edit?.isDefault}
          />
          {t('Đặt làm mặc định', 'Set as default')}
        </label>
        <button className="button" disabled={action.busy}>
          {t('Lưu địa chỉ', 'Save address')}
        </button>
      </form>
      {action.message && (
        <p role="status" className="status">
          {action.message}
        </p>
      )}
    </>
  );
}

type CartItem = {
  id: number;
  quantity: number;
  sku: { price: number; stock: number; product: { name: string } };
};
export function Cart({
  lang,
  revision,
  onChange,
  orderPlaced,
}: {
  lang: Language;
  revision: number;
  onChange: () => void;
  orderPlaced: () => void;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const resource = useResource<{ items: CartItem[] }>('cart', revision);
  const addresses = useResource<Address[]>('profile/addresses', revision);
  const [savedId, setSavedId] = useState('');
  const action = useAction();
  const checkoutKey = useRef<string | undefined>(undefined);
  const items = resource.data?.items ?? [];
  return (
    <>
      <h1>{t('Giỏ hàng', 'Cart')}</h1>
      {resource.error && <p role="alert">{resource.error}</p>}
      {!items.length && !resource.loading && (
        <p className="empty">
          {t('Giỏ hàng đang trống.', 'Your cart is empty.')}
        </p>
      )}
      <ul className="records">
        {items.map((item) => (
          <li key={item.id}>
            <div>
              <strong>{item.sku.product.name}</strong>
              <p>{money(item.sku.price)}</p>
            </div>
            <form
              className="actions"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void action.run(async () => {
                  await api(`cart/items/${item.id}`, 'PATCH', {
                    quantity: Number(text(form, 'quantity')),
                  });
                  onChange();
                });
              }}
            >
              <label>
                {t('Số lượng', 'Quantity')}
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  max={Math.max(item.sku.stock, item.quantity)}
                  defaultValue={item.quantity}
                />
              </label>
              <button className="secondary" disabled={action.busy}>
                {t('Cập nhật', 'Update')}
              </button>
              <button
                type="button"
                className="flat"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`cart/items/${item.id}`, 'DELETE');
                    onChange();
                  })
                }
              >
                {t('Xóa', 'Remove')}
              </button>
            </form>
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <form
          className="panel form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void action.run(async () => {
              checkoutKey.current ??= crypto.randomUUID();
              await api('orders', 'POST', {
                cartItemIds: items.map(({ id }) => id),
                idempotencyKey: checkoutKey.current,
                ...(savedId
                  ? { shippingAddressId: Number(savedId) }
                  : { receiver: recipient(form) }),
                paymentMethod: text(form, 'paymentMethod'),
              });
              checkoutKey.current = undefined;
              onChange();
              orderPlaced();
            });
          }}
        >
          <h2>{t('Địa chỉ nhận hàng', 'Shipping address')}</h2>
          {list(addresses.data).length > 0 && (
            <label>
              {t('Địa chỉ đã lưu', 'Saved address')}
              <select
                value={savedId}
                onChange={(e) => setSavedId(e.target.value)}
              >
                <option value="">
                  {t('Nhập địa chỉ mới', 'Enter a new address')}
                </option>
                {list(addresses.data).map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.recipientName} · {address.detail}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!savedId && <AddressFields lang={lang} />}
          <label>
            {t('Thanh toán', 'Payment')}
            <select name="paymentMethod">
              <option value="BANK_TRANSFER">SePay</option>
              <option value="COD">
                {t('Khi nhận hàng', 'Cash on delivery')}
              </option>
            </select>
          </label>
          <p className="price">
            {t('Tổng', 'Total')}{' '}
            {money(
              items.reduce(
                (sum, item) => sum + item.quantity * item.sku.price,
                0,
              ),
            )}
          </p>
          <button className="button" disabled={action.busy}>
            {t('Đặt hàng', 'Place order')}
          </button>
        </form>
      )}
      {action.message && (
        <p role="status" className="status">
          {action.message}
        </p>
      )}
    </>
  );
}

type Instructions = {
  bankCode?: string;
  qrCodeUrl: string;
  transferContent: string;
  accountName: string;
  accountNumber: string;
  amount: number;
};
export function orderStatus(lang: Language, status: string) {
  const states: Record<string, [string, string]> = {
    PENDING_PAYMENT: ['Chờ thanh toán', 'Awaiting payment'],
    PENDING_PICKUP: ['Chờ giao hàng', 'Awaiting dispatch'],
    PENDING_DELIVERY: ['Đang giao', 'In transit'],
    DELIVERED: ['Đã giao', 'Delivered'],
    CANCELLED: ['Đã hủy', 'Cancelled'],
    RETURNED: ['Đã hoàn trả', 'Returned'],
  };
  return states[status]?.[lang === 'vi' ? 0 : 1] ?? status;
}

export function Orders({
  lang,
  onReorder,
}: {
  lang: Language;
  onReorder: () => void;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [version, revise] = useState(0);
  const [selected, select] = useState<number>();
  const [review, setReview] = useState<{
    orderId: number;
    productId: number;
  }>();
  const orders = useResource<Order[] | { items: Order[] }>('orders', version);
  const [orderPage, setOrderPage] = useState(1);
  const ordersPage = pageOf(list(orders.data), orderPage, 5);
  const [tick, setTick] = useState(0);
  const detail = useResource<{
    payment?: { status: string };
    instructions: Instructions | null;
  }>(selected ? `localtrade/orders/${selected}/payment` : null, version + tick);
  const [info, setInfo] = useState<Instructions>();
  const fresh = detail.data?.instructions;
  if (fresh && fresh !== info) setInfo(fresh);
  const paid = Boolean(info) && detail.data?.payment?.status === 'SUCCESS';
  const paidMessage = t('Thanh toán thành công.', 'Payment received.');
  useEffect(() => {
    if (!paid) return;
    toast(paidMessage);
  }, [paid, paidMessage]);
  const waiting = Boolean(selected && info && !paid);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), 4000);
    return () => window.clearInterval(timer);
  }, [waiting]);
  const closePayment = () => {
    select(undefined);
    setInfo(undefined);
    revise(version + 1);
  };
  const action = useAction();
  return (
    <>
      <h1>{t('Đơn hàng của tôi', 'My orders')}</h1>
      {orders.error && <p role="alert">{orders.error}</p>}
      {!orders.loading && !list(orders.data).length && (
        <p className="empty">{t('Chưa có đơn hàng.', 'No orders yet.')}</p>
      )}
      <ul className="records">
        {ordersPage.rows.map((order) => (
          <li key={order.id}>
            <div>
              <strong>{order.orderNumber}</strong>
              <p>
                {orderStatus(lang, order.status)} · {money(order.totalAmount)}
              </p>
              <ul>
                {order.items?.map((item) => (
                  <li key={item.id}>
                    {item.productName} ×{item.quantity}
                    {order.status === 'DELIVERED' && item.productId && (
                      <button
                        className="flat"
                        onClick={() =>
                          setReview({
                            orderId: order.id,
                            productId: item.productId!,
                          })
                        }
                      >
                        {t('Đánh giá', 'Review')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="actions">
              {order.status === 'PENDING_PAYMENT' && (
                <button
                  className="button"
                  onClick={() => {
                    setInfo(undefined);
                    select(order.id);
                    revise(version + 1);
                  }}
                >
                  {t('Thanh toán / thử lại', 'Pay / retry')}
                </button>
              )}
              {['PENDING_PAYMENT', 'PENDING_PICKUP'].includes(order.status) && (
                <button
                  className="flat"
                  onClick={() =>
                    void action.run(async () => {
                      await api(`orders/${order.id}/cancel`, 'PATCH', {});
                      revise(version + 1);
                    })
                  }
                >
                  {t('Hủy đơn', 'Cancel order')}
                </button>
              )}
              <button
                className="secondary"
                onClick={() =>
                  void action.run(async () => {
                    await api(`localtrade/orders/${order.id}/reorder`, 'POST');
                    onReorder();
                  })
                }
              >
                {t('Đặt lại', 'Order again')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Pager
        lang={lang}
        page={ordersPage.page}
        pages={ordersPage.pages}
        total={ordersPage.total}
        size={5}
        onPage={(page) => {
          setOrderPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      {detail.error && (
        <p className="status error" role="alert">
          {detail.error}
        </p>
      )}
      {selected && info && (
        <PaymentPanel
          lang={lang}
          info={info}
          paid={paid}
          onClose={closePayment}
        />
      )}
      {review && (
        <form
          className="panel form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void action.run(
              async () => {
                await api('reviews', 'POST', {
                  ...review,
                  rating: Number(text(form, 'rating')),
                  content: text(form, 'content'),
                });
                setReview(undefined);
              },
              t('Đã gửi đánh giá.', 'Review submitted.'),
            );
          }}
        >
          <h2>{t('Đánh giá sản phẩm', 'Product review')}</h2>
          <label>
            {t('Số sao', 'Rating')}
            <select name="rating">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            {t('Nhận xét', 'Review')}
            <textarea name="content" required maxLength={5000} />
          </label>
          <button className="button" disabled={action.busy}>
            {t('Gửi đánh giá', 'Submit review')}
          </button>
        </form>
      )}
      {action.message && (
        <p role="status" className="status">
          {action.message}
        </p>
      )}
    </>
  );
}

type Conversation = {
  id: number;
  title?: string;
  participants?: { user: { id: number; name: string } }[];
};
type Message = {
  id: number;
  senderId: number;
  content: string;
  createdAt: string;
};
export function Chat({
  lang,
  actorId,
  initial,
}: {
  lang: Language;
  actorId: number;
  initial?: number;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [selection, choose] = useState(initial);
  const [revision, refresh] = useState(0);
  const threads = useResource<Conversation[]>('conversations', revision);
  const current = selection ?? list(threads.data)[0]?.id;
  const messages = useResource<Message[] | { items: Message[] }>(
    current ? `conversations/${current}/messages` : null,
    revision,
  );
  const action = useAction();
  useEffect(() => {
    if (!current) return;
    const timer = window.setInterval(() => refresh((x) => x + 1), 8000);
    return () => clearInterval(timer);
  }, [current]);
  return (
    <>
      <h1>{t('Tin nhắn', 'Messages')}</h1>
      {threads.error && <p role="alert">{threads.error}</p>}
      {!threads.loading && !list(threads.data).length && (
        <p className="empty">
          {t(
            'Mở một sản phẩm và chọn “Nhắn người bán” để bắt đầu.',
            'Open a product and choose “Message seller” to start.',
          )}
        </p>
      )}
      <div className="inbox">
        <nav aria-label={t('Cuộc trò chuyện', 'Conversations')}>
          {list(threads.data).map((thread) => (
            <button
              className={thread.id === current ? 'button' : 'secondary'}
              key={thread.id}
              onClick={() => choose(thread.id)}
            >
              {thread.title ??
                thread.participants
                  ?.filter(({ user }) => user.id !== actorId)
                  .map(({ user }) => user.name)
                  .join(', ') ??
                t('Cuộc trò chuyện', 'Conversation')}
            </button>
          ))}
        </nav>
        {current && (
          <div className="panel">
            {messages.error && <p role="alert">{messages.error}</p>}
            <ol className="messages">
              {list(messages.data)
                .slice()
                .reverse()
                .map((message) => (
                  <li
                    className={message.senderId === actorId ? 'own' : ''}
                    key={message.id}
                  >
                    {message.content}
                  </li>
                ))}
            </ol>
            <form
              className="inline-field"
              onSubmit={(event) => {
                event.preventDefault();
                const element = event.currentTarget;
                const form = new FormData(element);
                void action.run(async () => {
                  await api(`conversations/${current}/messages`, 'POST', {
                    content: text(form, 'content'),
                  });
                  element.reset();
                  refresh((x) => x + 1);
                });
              }}
            >
              <label>
                {t('Tin nhắn mới', 'New message')}
                <input name="content" maxLength={5000} required />
              </label>
              <button className="button" disabled={action.busy}>
                {t('Gửi', 'Send')}
              </button>
            </form>
          </div>
        )}
      </div>
      {action.message && (
        <p role="status" className="status">
          {action.message}
        </p>
      )}
    </>
  );
}

function PaymentPanel({
  lang,
  info,
  paid,
  onClose,
}: {
  lang: Language;
  info: Instructions;
  paid: boolean;
  onClose: () => void;
}) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const copy = (value: string) =>
    void navigator.clipboard
      .writeText(value)
      .then(() => toast(t('Đã sao chép.', 'Copied.')))
      .catch(() => toast(t('Không sao chép được.', 'Copy failed.'), 'error'));
  const rows: { label: string; value: string; copy?: boolean }[] = [
    { label: t('Ngân hàng', 'Bank'), value: info.bankCode ?? '' },
    { label: t('Chủ tài khoản', 'Account name'), value: info.accountName },
    {
      label: t('Số tài khoản', 'Account number'),
      value: info.accountNumber,
      copy: true,
    },
    { label: t('Số tiền', 'Amount'), value: money(info.amount) },
  ];
  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="dialog payment-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="close flat"
          onClick={onClose}
          aria-label={t('Đóng', 'Close')}
        >
          ×
        </button>
        {paid ? (
          <div className="payment-success" role="status">
            <span className="payment-success-icon" aria-hidden="true">
              ✓
            </span>
            <h2 id="payment-title">
              {t('Thanh toán thành công', 'Payment successful')}
            </h2>
            <p>
              {t(
                `Đã nhận ${money(info.amount)} cho nội dung ${info.transferContent}. Đơn hàng đã được xác nhận và chuyển cho người bán chuẩn bị giao.`,
                `Received ${money(info.amount)} for ${info.transferContent}. The order is confirmed and sent to the seller.`,
              )}
            </p>
            <button className="button" onClick={onClose}>
              {t('Xem đơn hàng', 'View orders')}
            </button>
          </div>
        ) : (
          <>
            <header>
              <h2 id="payment-title">
                {t('Quét mã để thanh toán', 'Scan to pay')}
              </h2>
              <p>
                {t(
                  'Mở ứng dụng ngân hàng, quét mã VietQR bên dưới. Đơn hàng tự xác nhận sau khi SePay nhận được tiền.',
                  'Open your banking app and scan the VietQR code. The order is confirmed once SePay receives the transfer.',
                )}
              </p>
            </header>
            <img className="payment-qr" src={info.qrCodeUrl} alt="VietQR" />
            <dl className="payment-info">
              {rows
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>
                      {row.value}
                      {row.copy && (
                        <button
                          type="button"
                          className="flat"
                          onClick={() => copy(row.value)}
                        >
                          {t('Sao chép', 'Copy')}
                        </button>
                      )}
                    </dd>
                  </div>
                ))}
              <div className="payment-note">
                <dt>{t('Nội dung chuyển khoản', 'Transfer note')}</dt>
                <dd>
                  <code>{info.transferContent}</code>
                  <button
                    type="button"
                    className="flat"
                    onClick={() => copy(info.transferContent)}
                  >
                    {t('Sao chép', 'Copy')}
                  </button>
                </dd>
              </div>
            </dl>
            <p className="payment-hint">
              {t(
                'Giữ đúng nội dung chuyển khoản để hệ thống nhận diện đơn hàng.',
                'Keep the transfer note unchanged so the order can be matched.',
              )}
            </p>
            <p className="payment-wait" role="status">
              <span className="payment-spinner" aria-hidden="true" />
              {t(
                'Đang chờ xác nhận thanh toán, trang sẽ tự cập nhật…',
                'Waiting for the payment, this page updates by itself…',
              )}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
