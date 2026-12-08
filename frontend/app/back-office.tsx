'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  api,
  errorMessage,
  list,
  money,
  text,
  useResource,
  type Facets,
  type Language,
  type Listing,
} from './api-client';
import {
  CategoryDetail,
  labels,
  nextStep,
  OrderDetail,
  ProductDetail,
  UserDetail,
  type SellerOrder,
  type User,
} from './back-office-detail';
import {
  chipsFor,
  pageOf,
  Pager,
  SortHeader,
  sortItems,
  Toolbar,
  useTableState,
} from './table-tools';
import { toast } from './toast';
import { ColumnChart, DonutChart, RankBars, SERIES } from './charts';

export type Tab =
  'products' | 'orders' | 'statistics' | 'users' | 'categories' | 'shop';
type Statistics = {
  orders: number;
  paidOrders: number;
  revenue: number;
  statuses: { status: string; count: number }[];
};
type Shop = { name: string; phoneNumber: string; email?: string };

export function BackOffice({
  admin,
  lang,
  facets,
  refreshFacets,
  section,
  detail,
  openDetail,
}: {
  admin: boolean;
  lang: Language;
  facets: Facets;
  refreshFacets: () => void;
  section?: Tab;
  detail?: number;
  openDetail?: (tab: Tab, id?: number) => void;
}) {
  const l = labels(lang);
  const { t } = l;
  const [chosen, choose] = useState<Tab>('products');
  const [localDetail, setLocalDetail] = useState<number>();
  const tab = section ?? chosen;
  const shownDetail = openDetail ? detail : localDetail;
  const open = (target: Tab, id?: number) => {
    if (openDetail) openDetail(target, id);
    else {
      choose(target);
      setLocalDetail(id);
    }
    window.scrollTo(0, 0);
  };
  const [version, setVersion] = useState(0);
  const [editing, edit] = useState<Listing | 'new'>();
  const showForm = useCallback(
    (node: HTMLFormElement | null) =>
      node?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    [],
  );
  const [busy, setBusy] = useState(false);
  const [today] = useState(() => new Date().setHours(0, 0, 0, 0));
  const productTable = useTableState({ key: 'updated', dir: 'desc' });
  const orderTable = useTableState({ key: 'date', dir: 'desc' });
  const userTable = useTableState({ key: 'joined', dir: 'desc' });
  const categoryTable = useTableState({ key: 'name', dir: 'asc' });
  const products = useResource<Listing[]>(
    tab === 'products'
      ? admin
        ? 'localtrade/admin/reviews'
        : 'localtrade/seller/products'
      : null,
    version,
    true,
    true,
  );
  const orders = useResource<SellerOrder[]>(
    tab === 'orders' || tab === 'statistics'
      ? 'localtrade/seller/orders'
      : null,
    version,
    true,
    true,
  );
  const stats = useResource<Statistics>(
    tab === 'statistics' ? 'localtrade/statistics' : null,
    version,
  );
  const users = useResource<User[] | { items: User[] }>(
    tab === 'users' ? 'users?size=100' : null,
    version,
    true,
    true,
  );
  const shop = useResource<Shop>(tab === 'shop' ? 'shop/me' : null, version);
  const run = async (
    action: () => Promise<void>,
    success = t('Đã lưu.', 'Saved.'),
  ) => {
    setBusy(true);
    try {
      await action();
      setVersion((v) => v + 1);
      refreshFacets();
      if (success) toast(success);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };
  const selectTab = (next: Tab) => {
    choose(next);
    setLocalDetail(undefined);
    edit(undefined);
  };
  const tabs: [Tab, string][] = [
    [
      'products',
      admin
        ? t('Kiểm duyệt', 'Moderation')
        : t('Sản phẩm và kho', 'Products and inventory'),
    ],
    ['orders', t('Đơn hàng', 'Orders')],
    ['statistics', t('Thống kê', 'Statistics')],
    ...(admin
      ? ([
          ['users', t('Người dùng', 'Users')],
          ['categories', t('Danh mục', 'Categories')],
        ] as [Tab, string][])
      : ([['shop', t('Thông tin gian hàng', 'Shop details')]] as [
          Tab,
          string,
        ][])),
  ];
  const selected = editing && editing !== 'new' ? editing : undefined;
  const existingImage = selected?.product.images[0];
  const noMatch = (columns: number) => (
    <tr>
      <td colSpan={columns} className="no-match">
        {t('Không có kết quả phù hợp.', 'Nothing matches your filters.')}
      </td>
    </tr>
  );
  const rowLink = (target: Tab, id: number, label: string) => ({
    className: 'row-link',
    tabIndex: 0,
    role: 'link',
    'aria-label': label,
    onClick: () => open(target, id),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter') open(target, id);
    },
  });
  const options = (values: string[]) =>
    values.map((value) => [value, value] as [string, string]);

  const productList = products.data ?? [];
  const pf = productTable.filters;
  const shownProducts = sortItems(
    productList.filter(
      (item) =>
        (!productTable.status ||
          (item.status ?? 'PENDING') === productTable.status) &&
        (!pf.province || item.province === pf.province) &&
        (!pf.stars || String(item.stars) === pf.stars) &&
        (!pf.category ||
          item.product.categories.some(
            (category) => String(category.id) === pf.category,
          )) &&
        (!pf.stock ||
          (pf.stock === 'out'
            ? (item.product.skus[0]?.stock ?? 0) === 0
            : (item.product.skus[0]?.stock ?? 0) > 0)) &&
        productTable.matches(
          item.product.name,
          item.producer,
          item.province,
          item.certificate,
          item.product.createdBy?.shop?.name,
        ),
    ),
    productTable.sort,
    {
      name: (item) => item.product.name,
      province: (item) => item.province,
      stars: (item) => item.stars,
      price: (item) => item.product.basePrice,
      stock: (item) => item.product.skus[0]?.stock ?? 0,
      status: (item) => item.status,
      updated: (item) => item.updatedAt ?? item.reviewedAt,
    },
  );
  const shownProductsPage = pageOf(shownProducts, productTable.page);
  const orderList = orders.data ?? [];
  const of = orderTable.filters;
  const STATUS_ORDER = [
    'PENDING_PAYMENT',
    'PENDING_PICKUP',
    'PENDING_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'RETURNED',
  ];
  const revenueByDay = Array.from({ length: 7 }, (_, index) => {
    const start = today - (6 - index) * 86_400_000;
    const date = new Date(start);
    return {
      key: String(start),
      label: `${date.getDate()}/${date.getMonth() + 1}`,
      detail: date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'numeric',
      }),
      value: orderList
        .filter(
          (order) =>
            order.payment?.status === 'SUCCESS' &&
            order.createdAt &&
            new Date(order.createdAt).getTime() >= start &&
            new Date(order.createdAt).getTime() < start + 86_400_000,
        )
        .reduce((sum, order) => sum + order.totalAmount, 0),
    };
  });
  const topProducts = [
    ...orderList
      .filter((order) => order.status !== 'CANCELLED')
      .flatMap((order) => order.items)
      .reduce(
        (totals, line) =>
          totals.set(
            line.productName,
            (totals.get(line.productName) ?? 0) + line.quantity,
          ),
        new Map<string, number>(),
      ),
  ]
    .map(([label, value]) => ({ key: label, label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const shownOrders = sortItems(
    orderList.filter(
      (order) =>
        (!orderTable.status || order.status === orderTable.status) &&
        (!of.payment || (order.payment?.status ?? '') === of.payment) &&
        (!of.method || order.payment?.method === of.method) &&
        (!of.period ||
          (order.createdAt &&
            new Date(order.createdAt).getTime() >=
              today - (Number(of.period) - 1) * 86_400_000)) &&
        orderTable.matches(
          order.orderNumber,
          order.receiver?.recipientName,
          order.receiver?.phoneNumber,
          order.user?.email,
          ...order.items.map((line) => line.productName),
        ),
    ),
    orderTable.sort,
    {
      code: (order) => order.orderNumber,
      date: (order) => order.createdAt,
      recipient: (order) => order.receiver?.recipientName,
      items: (order) =>
        order.items.reduce((sum, line) => sum + line.quantity, 0),
      payment: (order) => order.payment?.status,
      status: (order) => order.status,
      total: (order) => order.totalAmount,
    },
  );
  const shownOrdersPage = pageOf(shownOrders, orderTable.page);
  const orderStates: [string, string][] = [
    'PENDING_PAYMENT',
    'PENDING_PICKUP',
    'PENDING_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ].map((state) => [state, l.order(state)]);
  const userList = list(users.data);
  const uf = userTable.filters;
  const shownUsers = sortItems(
    userList.filter(
      (user) =>
        (!userTable.status || user.status === userTable.status) &&
        (!uf.role || user.role?.name === uf.role) &&
        userTable.matches(user.name, user.email, user.phoneNumber),
    ),
    userTable.sort,
    {
      name: (user) => user.name,
      email: (user) => user.email,
      role: (user) => l.role(user.role?.name),
      joined: (user) => user.createdAt,
      status: (user) => user.status,
    },
  );
  const shownUsersPage = pageOf(shownUsers, userTable.page);
  const cf = categoryTable.filters;
  const shownCategories = sortItems(
    facets.categories.filter(
      (category) =>
        categoryTable.matches(category.name) &&
        (!cf.used ||
          (cf.used === 'empty'
            ? !category.productCount
            : (category.productCount ?? 0) > 0)),
    ),
    categoryTable.sort,
    {
      name: (category) => category.name,
      count: (category) => category.productCount ?? 0,
    },
  );
  const shownCategoriesPage = pageOf(shownCategories, categoryTable.page);

  const apiError =
    products.error ?? orders.error ?? stats.error ?? users.error ?? shop.error;
  const backToList = () => open(tab);
  const productForm = editing && (
    <form
      key={editing === 'new' ? 'new' : editing.productId}
      ref={showForm}
      className="table-card form-stack form-card"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!text(data, 'image')) data.delete('image');
        if ((data.get('photo') as File | null)?.size === 0)
          data.delete('photo');
        if ((data.get('evidence') as File | null)?.size === 0)
          data.delete('evidence');
        void run(
          async () => {
            await api(
              selected
                ? `localtrade/seller/products/${selected.productId}`
                : 'localtrade/seller/products',
              selected ? 'PATCH' : 'POST',
              data,
            );
            edit(undefined);
          },
          t('Đã gửi hồ sơ chờ duyệt.', 'Submission sent for review.'),
        );
      }}
    >
      <header className="card-head">
        <h2>
          {selected
            ? t('Sửa hồ sơ sản phẩm', 'Edit product submission')
            : t('Đăng sản phẩm OCOP mới', 'New OCOP product')}
        </h2>
      </header>
      <div className="form-grid">
        <label>
          {t('Tên sản phẩm', 'Product name')}
          <input
            name="name"
            defaultValue={selected?.product.name}
            required
            maxLength={200}
          />
        </label>
        <label>
          {t('Chủ thể sản xuất', 'Producer')}
          <input
            name="producer"
            defaultValue={selected?.producer}
            required
            maxLength={200}
          />
        </label>
        <label>
          {t('Tỉnh/thành', 'Province')}
          <input
            name="province"
            defaultValue={selected?.province}
            required
            maxLength={120}
          />
        </label>
        <label>
          {t('Số chứng nhận OCOP', 'OCOP certificate number')}
          <input
            name="certificate"
            defaultValue={selected?.certificate}
            required
            maxLength={120}
          />
        </label>
        <label>
          {t('Hạng sao OCOP', 'OCOP rating')}
          <select name="stars" defaultValue={selected?.stars ?? 3}>
            {[3, 4, 5].map((star) => (
              <option key={star}>{star}</option>
            ))}
          </select>
        </label>
        <label>
          {t('Danh mục', 'Category')}
          <select
            name="categoryId"
            defaultValue={selected?.product.categories[0]?.id ?? ''}
            required
          >
            <option value="">{t('Chọn danh mục', 'Select a category')}</option>
            {facets.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('Giá bán (VND)', 'Price (VND)')}
          <input
            name="price"
            type="number"
            min="1000"
            max="100000000"
            defaultValue={selected?.product.basePrice}
            required
          />
        </label>
        {selected ? (
          <input
            type="hidden"
            name="stock"
            value={selected.product.skus[0]?.stock ?? 0}
          />
        ) : (
          <label>
            {t('Tồn kho đầu kỳ', 'Starting inventory')}
            <input
              name="stock"
              type="number"
              min="0"
              max="1000000"
              defaultValue="0"
              required
            />
          </label>
        )}
        <PhotoPicker current={existingImage} lang={lang} />
        <label>
          {t(
            'Minh chứng (PDF, PNG, JPEG, tối đa 5 MB)',
            'Evidence (PDF, PNG, JPEG, up to 5 MB)',
          )}
          <input
            name="evidence"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            required={!selected}
          />
        </label>
      </div>
      <label>
        {t('Mô tả sản phẩm', 'Product description')}
        <textarea
          name="description"
          defaultValue={selected?.description}
          required
          minLength={5}
          maxLength={5000}
        />
      </label>
      <div className="actions">
        <button className="button" disabled={busy}>
          {t('Gửi duyệt', 'Submit for review')}
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => edit(undefined)}
        >
          {t('Đóng', 'Close')}
        </button>
      </div>
    </form>
  );

  const body = () => {
    if (tab === 'products' && shownDetail !== undefined) {
      const item = productList.find((entry) => entry.productId === shownDetail);
      return (
        <>
          {productForm}
          <ProductDetail
            item={item}
            loading={products.loading && !item}
            lang={lang}
            admin={admin}
            busy={busy}
            run={run}
            onBack={backToList}
            onEdit={() => item && edit(item)}
          />
        </>
      );
    }
    if (tab === 'orders' && shownDetail !== undefined) {
      const order = orderList.find((entry) => entry.id === shownDetail);
      return (
        <OrderDetail
          order={order}
          loading={orders.loading && !order}
          lang={lang}
          busy={busy}
          run={run}
          onBack={backToList}
        />
      );
    }
    if (tab === 'users' && shownDetail !== undefined) {
      const user = userList.find((entry) => entry.id === shownDetail);
      return (
        <UserDetail
          user={user}
          loading={users.loading && !user}
          lang={lang}
          busy={busy}
          run={run}
          onBack={backToList}
        />
      );
    }
    if (tab === 'categories' && shownDetail !== undefined) {
      return (
        <CategoryDetail
          category={facets.categories.find((entry) => entry.id === shownDetail)}
          lang={lang}
          busy={busy}
          run={run}
          onBack={backToList}
        />
      );
    }
    switch (tab) {
      case 'products':
        return (
          <>
            {productForm}
            {!products.loading && !productList.length && (
              <p className="empty">
                {t('Chưa có hồ sơ sản phẩm.', 'No product submissions yet.')}
              </p>
            )}
            {(!!productList.length || !admin) && (
              <section className="table-card">
                <Toolbar
                  lang={lang}
                  table={productTable}
                  shown={shownProducts.length}
                  total={productList.length}
                  placeholder={t(
                    'Tìm tên, chủ thể, số chứng nhận…',
                    'Search name, producer, certificate…',
                  )}
                  chips={chipsFor(
                    lang,
                    productList,
                    (item) => item.status ?? 'PENDING',
                    [
                      ['PENDING', l.productState('PENDING')],
                      ['VERIFIED', l.productState('VERIFIED')],
                      ['REJECTED', l.productState('REJECTED')],
                    ],
                    productTable.status,
                  )}
                  selects={[
                    {
                      key: 'category',
                      label: t('Danh mục', 'Category'),
                      options: facets.categories.map((category) => [
                        String(category.id),
                        category.name,
                      ]),
                    },
                    {
                      key: 'province',
                      label: t('Tỉnh', 'Province'),
                      options: options(
                        [
                          ...new Set(productList.map((item) => item.province)),
                        ].sort((a, b) => a.localeCompare(b, 'vi')),
                      ),
                    },
                    {
                      key: 'stars',
                      label: t('Hạng', 'Rating'),
                      options: [
                        ['3', '3 ★'],
                        ['4', '4 ★'],
                        ['5', '5 ★'],
                      ],
                    },
                    {
                      key: 'stock',
                      label: t('Kho', 'Stock'),
                      options: [
                        ['in', t('Còn hàng', 'In stock')],
                        ['out', t('Hết hàng', 'Out of stock')],
                      ],
                    },
                  ]}
                >
                  {!admin && (
                    <button
                      className="button small"
                      onClick={() => edit('new')}
                    >
                      + {t('Đăng sản phẩm', 'New product')}
                    </button>
                  )}
                </Toolbar>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <SortHeader
                          table={productTable}
                          column="name"
                          label={t('Sản phẩm', 'Product')}
                        />
                        <SortHeader
                          table={productTable}
                          column="province"
                          label={t('Tỉnh/thành', 'Province')}
                        />
                        <SortHeader
                          table={productTable}
                          column="stars"
                          label={t('Hạng', 'Rating')}
                        />
                        <SortHeader
                          table={productTable}
                          column="price"
                          label={t('Giá', 'Price')}
                          className="num"
                        />
                        <SortHeader
                          table={productTable}
                          column="stock"
                          label={t('Tồn kho', 'Stock')}
                          className="num"
                        />
                        <SortHeader
                          table={productTable}
                          column="status"
                          label={t('Trạng thái', 'Status')}
                        />
                        <SortHeader
                          table={productTable}
                          column="updated"
                          label={t('Cập nhật', 'Updated')}
                        />
                        <th className="end" aria-label={t('Mở', 'Open')} />
                      </tr>
                    </thead>
                    <tbody>
                      {shownProducts.length
                        ? shownProductsPage.rows.map((item) => (
                            <tr
                              key={item.productId}
                              {...rowLink(
                                'products',
                                item.productId,
                                item.product.name,
                              )}
                            >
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
                                  <div>
                                    <strong>{item.product.name}</strong>
                                    <small>
                                      {item.producer} · {item.certificate}
                                    </small>
                                  </div>
                                </div>
                              </td>
                              <td>{item.province}</td>
                              <td>{item.stars} ★</td>
                              <td className="num">
                                {money(item.product.basePrice)}
                              </td>
                              <td className="num">
                                <b
                                  className={
                                    (item.product.skus[0]?.stock ?? 0) === 0
                                      ? 'out-of-stock'
                                      : ''
                                  }
                                >
                                  {item.product.skus[0]?.stock ?? 0}
                                </b>
                              </td>
                              <td>
                                <span
                                  className={`pill ${l.productTone(item.status)}`}
                                >
                                  {l.productState(item.status)}
                                </span>
                              </td>
                              <td>
                                {l.date(item.updatedAt ?? item.reviewedAt)}
                              </td>
                              <td className="end">
                                <span className="row-go" aria-hidden>
                                  {item.status === 'PENDING' && admin
                                    ? t('Duyệt', 'Review')
                                    : t('Chi tiết', 'Details')}{' '}
                                  ›
                                </span>
                              </td>
                            </tr>
                          ))
                        : noMatch(8)}
                    </tbody>
                  </table>
                </div>
                <Pager
                  lang={lang}
                  page={shownProductsPage.page}
                  pages={shownProductsPage.pages}
                  total={shownProductsPage.total}
                  onPage={productTable.setPage}
                />
              </section>
            )}
          </>
        );
      case 'orders':
        return (
          <>
            {!orders.loading && !orderList.length && (
              <p className="empty">
                {t('Chưa có đơn hàng.', 'No orders yet.')}
              </p>
            )}
            {!!orderList.length && (
              <section className="table-card">
                <Toolbar
                  lang={lang}
                  table={orderTable}
                  shown={shownOrders.length}
                  total={orderList.length}
                  placeholder={t(
                    'Tìm mã đơn, người nhận, sản phẩm…',
                    'Search order, recipient, product…',
                  )}
                  chips={chipsFor(
                    lang,
                    orderList,
                    (order) => order.status,
                    orderStates,
                    orderTable.status,
                  )}
                  selects={[
                    {
                      key: 'payment',
                      label: t('Thanh toán', 'Payment'),
                      options: [
                        'SUCCESS',
                        'PENDING',
                        'FAILED',
                        'CANCELLED',
                      ].map((state) => [state, l.payment(state)]),
                    },
                    {
                      key: 'method',
                      label: t('Phương thức', 'Method'),
                      options: [
                        ...new Set(
                          orderList
                            .map((order) => order.payment?.method)
                            .filter((method): method is string =>
                              Boolean(method),
                            ),
                        ),
                      ].map((value) => [value, l.method(value)]),
                    },
                    {
                      key: 'period',
                      label: t('Thời gian', 'Period'),
                      options: [
                        ['1', t('Hôm nay', 'Today')],
                        ['7', t('7 ngày qua', 'Last 7 days')],
                        ['30', t('30 ngày qua', 'Last 30 days')],
                      ],
                    },
                  ]}
                />
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <SortHeader
                          table={orderTable}
                          column="code"
                          label={t('Mã đơn', 'Order')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="date"
                          label={t('Ngày đặt', 'Date')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="recipient"
                          label={t('Người nhận', 'Recipient')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="items"
                          label={t('Sản phẩm', 'Items')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="payment"
                          label={t('Thanh toán', 'Payment')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="status"
                          label={t('Trạng thái', 'Status')}
                        />
                        <SortHeader
                          table={orderTable}
                          column="total"
                          label={t('Tổng tiền', 'Total')}
                          className="num"
                        />
                        <th className="end" aria-label={t('Mở', 'Open')} />
                      </tr>
                    </thead>
                    <tbody>
                      {shownOrders.length
                        ? shownOrdersPage.rows.map((order) => (
                            <tr
                              key={order.id}
                              {...rowLink(
                                'orders',
                                order.id,
                                order.orderNumber,
                              )}
                            >
                              <td>
                                <strong className="mono">
                                  {order.orderNumber}
                                </strong>
                              </td>
                              <td>{l.date(order.createdAt)}</td>
                              <td>
                                {order.receiver?.recipientName ?? '—'}
                                {order.receiver?.phoneNumber && (
                                  <small>{order.receiver.phoneNumber}</small>
                                )}
                              </td>
                              <td className="wrap">
                                {order.items[0]?.productName}
                                {order.items.length > 1 && (
                                  <small>
                                    {t(
                                      `+${order.items.length - 1} sản phẩm khác`,
                                      `+${order.items.length - 1} more`,
                                    )}
                                  </small>
                                )}
                              </td>
                              <td>
                                <span
                                  className={`pill ${order.payment?.status === 'SUCCESS' ? 'ok' : 'wait'}`}
                                >
                                  {l.payment(order.payment?.status)}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`pill ${l.orderTone(order.status)}`}
                                >
                                  {l.order(order.status)}
                                </span>
                              </td>
                              <td className="num">
                                <strong>{money(order.totalAmount)}</strong>
                              </td>
                              <td className="end">
                                <span className="row-go" aria-hidden>
                                  {nextStep(order)
                                    ? t('Xử lý', 'Handle')
                                    : t('Chi tiết', 'Details')}{' '}
                                  ›
                                </span>
                              </td>
                            </tr>
                          ))
                        : noMatch(8)}
                    </tbody>
                  </table>
                </div>
                <Pager
                  lang={lang}
                  page={shownOrdersPage.page}
                  pages={shownOrdersPage.pages}
                  total={shownOrdersPage.total}
                  onPage={orderTable.setPage}
                />
              </section>
            )}
          </>
        );
      case 'statistics':
        return (
          stats.data && (
            <>
              <div className="kpis">
                <div className="kpi">
                  <span className="kpi-icon" aria-hidden>
                    ▤
                  </span>
                  <div>
                    <small>{t('Tổng số đơn', 'Total orders')}</small>
                    <strong>{stats.data.orders}</strong>
                  </div>
                </div>
                <div className="kpi">
                  <span className="kpi-icon" aria-hidden>
                    ✓
                  </span>
                  <div>
                    <small>{t('Đơn đã thanh toán', 'Paid orders')}</small>
                    <strong>{stats.data.paidOrders}</strong>
                  </div>
                </div>
                <div className="kpi">
                  <span className="kpi-icon gold" aria-hidden>
                    ⧗
                  </span>
                  <div>
                    <small>{t('Đơn cần xử lý', 'Orders to handle')}</small>
                    <strong>
                      {stats.data.statuses
                        .filter(
                          ({ status }) =>
                            status === 'PENDING_PICKUP' ||
                            status === 'PENDING_DELIVERY',
                        )
                        .reduce((sum, { count }) => sum + count, 0)}
                    </strong>
                  </div>
                </div>
                <div className="kpi">
                  <span className="kpi-icon" aria-hidden>
                    ₫
                  </span>
                  <div>
                    <small>
                      {t('Doanh thu đã thanh toán', 'Paid revenue')}
                    </small>
                    <strong>{money(stats.data.revenue)}</strong>
                  </div>
                </div>
              </div>
              <div className="chart-grid">
                <section className="table-card chart-card">
                  <header className="card-head">
                    <h2>
                      {t('Doanh thu 7 ngày gần nhất', 'Revenue, last 7 days')}
                    </h2>
                    <small>{t('Đơn đã thanh toán', 'Paid orders')}</small>
                  </header>
                  <ColumnChart
                    title={t('Doanh thu theo ngày', 'Revenue by day')}
                    bars={revenueByDay}
                    format={(value) =>
                      value >= 1_000_000
                        ? `${(value / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`
                        : value >= 1000
                          ? `${Math.round(value / 1000)}k`
                          : String(value)
                    }
                  />
                </section>
                <section className="table-card chart-card">
                  <header className="card-head">
                    <h2>
                      {t('Tỷ lệ đơn theo trạng thái', 'Orders by status')}
                    </h2>
                  </header>
                  <DonutChart
                    title={t('Đơn theo trạng thái', 'Orders by status')}
                    totalLabel={t('đơn hàng', 'orders')}
                    slices={STATUS_ORDER.map((status, index) => ({
                      key: status,
                      label: l.order(status),
                      color: SERIES[index],
                      value:
                        stats.data?.statuses.find(
                          (row) => row.status === status,
                        )?.count ?? 0,
                    })).filter((slice) => slice.value > 0)}
                  />
                </section>
              </div>
              <div className="dash-grid">
                <section className="table-card">
                  <header className="card-head">
                    <h2>{t('Đơn hàng gần đây', 'Recent orders')}</h2>
                    <button
                      className="flat small"
                      onClick={() => open('orders')}
                    >
                      {t('Xem tất cả', 'View all')} ›
                    </button>
                  </header>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>{t('Mã đơn', 'Order')}</th>
                          <th>{t('Người nhận', 'Recipient')}</th>
                          <th>{t('Trạng thái', 'Status')}</th>
                          <th className="num">{t('Tổng tiền', 'Total')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderList.length
                          ? orderList.slice(0, 6).map((order) => (
                              <tr
                                key={order.id}
                                {...rowLink(
                                  'orders',
                                  order.id,
                                  order.orderNumber,
                                )}
                              >
                                <td>
                                  <strong className="mono">
                                    {order.orderNumber}
                                  </strong>
                                  <small>{l.date(order.createdAt)}</small>
                                </td>
                                <td>{order.receiver?.recipientName ?? '—'}</td>
                                <td>
                                  <span
                                    className={`pill ${l.orderTone(order.status)}`}
                                  >
                                    {l.order(order.status)}
                                  </span>
                                </td>
                                <td className="num">
                                  <strong>{money(order.totalAmount)}</strong>
                                </td>
                              </tr>
                            ))
                          : noMatch(4)}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="table-card">
                  <header className="card-head">
                    <h2>{t('Sản phẩm bán chạy', 'Best sellers')}</h2>
                    <small>{t('Theo số lượng', 'By quantity')}</small>
                  </header>
                  {topProducts.length ? (
                    <RankBars
                      rows={topProducts}
                      format={(value) => t(`${value} sp`, `${value} pcs`)}
                    />
                  ) : (
                    <p className="muted chart-empty">
                      {t('Chưa có đơn hàng.', 'No orders yet.')}
                    </p>
                  )}
                </section>
              </div>
            </>
          )
        );
      case 'users':
        return (
          <section className="table-card">
            <Toolbar
              lang={lang}
              table={userTable}
              shown={shownUsers.length}
              total={userList.length}
              placeholder={t(
                'Tìm tên, email, số điện thoại…',
                'Search name, email, phone…',
              )}
              chips={chipsFor(
                lang,
                userList,
                (user) => user.status,
                [
                  ['ACTIVE', l.user('ACTIVE')],
                  ['BLOCKED', l.user('BLOCKED')],
                  ['INACTIVE', l.user('INACTIVE')],
                ],
                userTable.status,
              )}
              selects={[
                {
                  key: 'role',
                  label: t('Vai trò', 'Role'),
                  options: [
                    ...new Set(
                      userList
                        .map((user) => user.role?.name)
                        .filter((role): role is string => Boolean(role)),
                    ),
                  ].map((role) => [role, l.role(role)]),
                },
              ]}
            />
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader
                      table={userTable}
                      column="name"
                      label={t('Họ tên', 'Name')}
                    />
                    <SortHeader
                      table={userTable}
                      column="email"
                      label="Email"
                    />
                    <th>{t('Điện thoại', 'Phone')}</th>
                    <SortHeader
                      table={userTable}
                      column="role"
                      label={t('Vai trò', 'Role')}
                    />
                    <SortHeader
                      table={userTable}
                      column="joined"
                      label={t('Ngày tạo', 'Joined')}
                    />
                    <SortHeader
                      table={userTable}
                      column="status"
                      label={t('Trạng thái', 'Status')}
                    />
                    <th className="end" aria-label={t('Mở', 'Open')} />
                  </tr>
                </thead>
                <tbody>
                  {shownUsers.length
                    ? shownUsersPage.rows.map((user) => (
                        <tr
                          key={user.id}
                          {...rowLink('users', user.id, user.name)}
                        >
                          <td>
                            <strong>{user.name}</strong>
                          </td>
                          <td>{user.email}</td>
                          <td>{user.phoneNumber || '—'}</td>
                          <td>{l.role(user.role?.name)}</td>
                          <td>{l.date(user.createdAt)}</td>
                          <td>
                            <span className={`pill ${l.userTone(user.status)}`}>
                              {l.user(user.status)}
                            </span>
                          </td>
                          <td className="end">
                            <span className="row-go" aria-hidden>
                              {t('Chi tiết', 'Details')} ›
                            </span>
                          </td>
                        </tr>
                      ))
                    : noMatch(7)}
                </tbody>
              </table>
            </div>
            <Pager
              lang={lang}
              page={shownUsersPage.page}
              pages={shownUsersPage.pages}
              total={shownUsersPage.total}
              onPage={userTable.setPage}
            />
          </section>
        );
      case 'categories':
        return (
          <section className="table-card">
            <Toolbar
              lang={lang}
              table={categoryTable}
              shown={shownCategories.length}
              total={facets.categories.length}
              placeholder={t('Tìm danh mục…', 'Search categories…')}
              selects={[
                {
                  key: 'used',
                  label: t('Sản phẩm', 'Products'),
                  options: [
                    ['used', t('Có sản phẩm', 'Has products')],
                    ['empty', t('Chưa có sản phẩm', 'Empty')],
                  ],
                },
              ]}
            />
            <form
              className="add-row"
              onSubmit={(event) => {
                event.preventDefault();
                const element = event.currentTarget;
                const form = new FormData(element);
                void run(
                  async () => {
                    await api('categories', 'POST', {
                      name: text(form, 'name'),
                    });
                    element.reset();
                  },
                  t('Đã thêm danh mục.', 'Category added.'),
                );
              }}
            >
              <input
                name="name"
                required
                placeholder={t(
                  'Tên danh mục mới, ví dụ: Trà & thảo mộc',
                  'New category, e.g. Tea & herbs',
                )}
                aria-label={t('Danh mục mới', 'New category')}
              />
              <button className="button small" disabled={busy}>
                + {t('Thêm danh mục', 'Add category')}
              </button>
            </form>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader
                      table={categoryTable}
                      column="name"
                      label={t('Tên danh mục', 'Category name')}
                    />
                    <SortHeader
                      table={categoryTable}
                      column="count"
                      label={t('Số sản phẩm', 'Products')}
                      className="num"
                    />
                    <th className="end" aria-label={t('Mở', 'Open')} />
                  </tr>
                </thead>
                <tbody>
                  {shownCategories.length
                    ? shownCategoriesPage.rows.map((category) => (
                        <tr
                          key={category.id}
                          {...rowLink('categories', category.id, category.name)}
                        >
                          <td>
                            <div className="cell-product">
                              {category.logo ? (
                                <img
                                  src={category.logo}
                                  alt=""
                                  loading="lazy"
                                />
                              ) : (
                                <span aria-hidden>☰</span>
                              )}
                              <strong>{category.name}</strong>
                            </div>
                          </td>
                          <td className="num">{category.productCount ?? 0}</td>
                          <td className="end">
                            <span className="row-go" aria-hidden>
                              {t('Sửa', 'Edit')} ›
                            </span>
                          </td>
                        </tr>
                      ))
                    : noMatch(3)}
                </tbody>
              </table>
            </div>
            <Pager
              lang={lang}
              page={shownCategoriesPage.page}
              pages={shownCategoriesPage.pages}
              total={shownCategoriesPage.total}
              onPage={categoryTable.setPage}
            />
          </section>
        );
      case 'shop':
        return (
          shop.data && (
            <form
              className="table-card form-stack form-card"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(async () => {
                  await api('shop/me', 'PATCH', {
                    name: text(form, 'name'),
                    phoneNumber: text(form, 'phoneNumber'),
                    email: text(form, 'email') || undefined,
                  });
                });
              }}
            >
              <label>
                {t('Tên gian hàng', 'Shop name')}
                <input name="name" defaultValue={shop.data.name} required />
              </label>
              <label>
                {t('Điện thoại', 'Phone')}
                <input
                  name="phoneNumber"
                  type="tel"
                  defaultValue={shop.data.phoneNumber}
                  required
                />
              </label>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  defaultValue={shop.data.email}
                />
              </label>
              <button className="button" disabled={busy}>
                {t('Lưu gian hàng', 'Save shop')}
              </button>
            </form>
          )
        );
    }
  };

  return (
    <>
      {!section && (
        <>
          <h1>
            {admin
              ? t('Quản trị LocalTrade', 'LocalTrade admin')
              : t('Gian hàng của tôi', 'My shop')}
          </h1>
          <nav className="tabs" aria-label={t('Trang làm việc', 'Workspace')}>
            {tabs.map(([name, title]) => (
              <button
                key={name}
                className={name === tab ? 'active' : ''}
                aria-current={name === tab ? 'page' : undefined}
                onClick={() => selectTab(name)}
              >
                {title}
              </button>
            ))}
          </nav>
        </>
      )}
      {apiError && (
        <p className="status error" role="alert">
          {apiError}
        </p>
      )}
      {body()}
    </>
  );
}

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

function PhotoPicker({ current, lang }: { current?: string; lang: Language }) {
  const t = (vi: string, en: string) => (lang === 'en' ? en : vi);
  const [preview, setPreview] = useState<string>();
  const [name, setName] = useState('');
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const shown = preview ?? current;
  return (
    <div className="photo-picker span">
      <div className="photo-preview">
        {shown ? <img src={shown} alt="" /> : <span aria-hidden>🖼</span>}
      </div>
      <div className="photo-fields">
        <label className="photo-upload">
          {t(
            'Ảnh sản phẩm (PNG, JPEG, WEBP, tối đa 3 MB)',
            'Product photo (PNG, JPEG, WEBP, up to 3 MB)',
          )}
          <input
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              input.setCustomValidity(
                file && file.size > MAX_PHOTO_BYTES
                  ? t('Ảnh tối đa 3 MB.', 'Photo must be 3 MB or less.')
                  : '',
              );
              input.reportValidity();
              setName(file?.name ?? '');
              setPreview(
                file && file.size <= MAX_PHOTO_BYTES
                  ? URL.createObjectURL(file)
                  : undefined,
              );
            }}
          />
        </label>
        <small className="muted">
          {name
            ? t(`Đã chọn: ${name}`, `Selected: ${name}`)
            : current
              ? t(
                  'Để trống nếu giữ ảnh hiện tại.',
                  'Leave empty to keep the current photo.',
                )
              : t(
                  'Chọn ảnh từ máy để khách xem rõ sản phẩm.',
                  'Pick a photo from your device.',
                )}
        </small>
        <label>
          {t('Hoặc dán đường dẫn ảnh', 'Or paste an image link')}
          <input
            name="image"
            type="url"
            placeholder="https://…"
            defaultValue={current?.startsWith('http') ? current : undefined}
          />
        </label>
      </div>
    </div>
  );
}
