'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  api,
  errorMessage,
  getTokens,
  list,
  money,
  saveTokens,
  setApiLanguage,
  slugify,
  translate,
  useResource,
  useSessionEnded,
  type Actor,
  type Facets,
  type Language,
  type Listing,
  type Tokens,
} from './api-client';
import { Account, Addresses, Cart, Chat, Orders, SignIn } from './customer';
import { BackOffice } from './back-office';
import { toast } from './toast';
import { LanguageSelect } from './language-select';
import { ProductPage, type Review } from './product-page';

type View =
  | 'catalog'
  | 'products'
  | 'lookup'
  | 'account'
  | 'addresses'
  | 'cart'
  | 'orders'
  | 'seller'
  | 'chat';
const PUBLIC_VIEWS: readonly View[] = ['catalog', 'products', 'lookup'];
const VIEW_PATHS: Partial<Record<View, string>> = {
  catalog: '/',
  lookup: '/lookup',
  account: '/account',
  addresses: '/account/addresses',
  cart: '/cart',
  orders: '/orders',
  chat: '/messages',
  seller: '/my-shop',
};
type Filters = {
  q: string;
  category: string;
  province: string;
  stars: string;
  price: string;
  sort: string;
  page: number;
};
const NO_FILTERS: Filters = {
  q: '',
  category: '',
  province: '',
  stars: '',
  price: '',
  sort: 'newest',
  page: 1,
};
type Screen = {
  view: View;
  selected?: number;
  slug?: string;
  filters?: Filters;
  needsSignIn?: View;
};

function filtersFromUrl(category = ''): Filters {
  const query = new URLSearchParams(window.location.search);
  const page = Number(query.get('page'));
  return {
    q: query.get('q') ?? '',
    category,
    province: query.get('province') ?? '',
    stars: query.get('stars') ?? '',
    price: query.get('price') ?? '',
    sort: query.get('sort') ?? 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
function listUrl(filters: Filters) {
  const query = new URLSearchParams();
  for (const key of ['q', 'province', 'stars', 'price'] as const)
    if (filters[key]) query.set(key, filters[key]);
  if (filters.sort !== 'newest') query.set('sort', filters.sort);
  if (filters.page > 1) query.set('page', String(filters.page));
  const path = filters.category
    ? `/categories/${filters.category}`
    : '/products';
  return query.size ? `${path}?${query}` : path;
}
function screenFromUrl(): Screen {
  const [first = '', second] = window.location.pathname
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);
  if (first === 'products' && second) {
    const id = Number(second.match(/(\d+)$/)?.[1]);
    return Number.isInteger(id) && id > 0
      ? { view: 'catalog', selected: id, slug: second }
      : { view: 'products', filters: filtersFromUrl() };
  }
  if (first === 'products')
    return { view: 'products', filters: filtersFromUrl() };
  if (first === 'categories' && second)
    return { view: 'products', filters: filtersFromUrl(second) };
  const path = `/${[first, second].filter(Boolean).join('/')}`;
  const view =
    (Object.keys(VIEW_PATHS) as View[]).find(
      (name) => VIEW_PATHS[name] === path,
    ) ?? 'catalog';
  return PUBLIC_VIEWS.includes(view) || getTokens()
    ? { view }
    : { view: 'catalog', needsSignIn: view };
}
function screenUrl({ view, selected, slug, filters }: Screen) {
  if (selected) return `/products/${slug ?? selected}`;
  if (view === 'products') return listUrl(filters ?? NO_FILTERS);
  return VIEW_PATHS[view] ?? '/';
}
type Catalog = {
  items: Listing[];
  total: number;
  page: number;
  pageSize: number;
};

export function Marketplace({ code }: { code?: string }) {
  const router = useRouter();
  const [lang, setLang] = useState<Language>('vi');
  const tr = (vi: string, en: string) => translate(lang, vi, en);
  const [actor, setActor] = useState<Actor | null>(null);
  const [view, setView] = useState<View>('catalog');
  const [selected, setSelected] = useState<number>();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [draftSearch, setDraftSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [thread, setThread] = useState<number>();
  const [addingSku, setAddingSku] = useState<number>();
  const [qr, setQr] = useState('');
  const refresh = () => setRevision((value) => value + 1);
  const [cartRevision, setCartRevision] = useState(0);
  const [showSignIn, setShowSignIn] = useState(false);
  const afterSignIn = useRef<View | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !(event.target as Element).closest('.category-dropdown')
      )
        setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen]);
  useEffect(() => {
    if (code) return;
    const restore = () => {
      const screen = screenFromUrl();
      setView(screen.view);
      setSelected(screen.selected);
      if (screen.filters) {
        setFilters(screen.filters);
        setDraftSearch(screen.filters.q);
      }
      if (screen.needsSignIn) {
        afterSignIn.current = screen.needsSignIn;
        setShowSignIn(true);
      }
    };
    queueMicrotask(restore);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [code]);
  useEffect(() => {
    const savedLang = localStorage.getItem('localtrade-language');
    if (savedLang === 'en') {
      setApiLanguage('en');
      document.documentElement.lang = 'en';
      queueMicrotask(() => setLang('en'));
    }
    if (!getTokens()) return;
    let alive = true;
    api<Actor>('localtrade/session')
      .then((result) => {
        if (alive) setActor(result);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const facets = useResource<Facets>('localtrade/facets', revision, false);
  const categoryId = filters.category
    ? facets.data?.categories.find(
        (item) => slugify(item.name) === filters.category,
      )?.id
    : undefined;
  const unknownCategory = Boolean(
    filters.category && facets.data && categoryId === undefined,
  );
  const params = new URLSearchParams({ page: String(filters.page) });
  if (filters.q) params.set('search', filters.q);
  if (filters.province) params.set('province', filters.province);
  if (categoryId) params.set('categoryId', String(categoryId));
  if (filters.stars) params.set('stars', filters.stars);
  const [minPrice, maxPrice] = filters.price.split('-');
  if (minPrice) params.set('minPrice', minPrice);
  if (maxPrice) params.set('maxPrice', maxPrice);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  const catalogPath =
    code || selected
      ? null
      : view === 'products'
        ? filters.category && !categoryId
          ? null
          : `localtrade/catalog?${params}`
        : view === 'catalog'
          ? 'localtrade/catalog'
          : null;
  const catalog = useResource<Catalog>(catalogPath, revision, false, true);
  const cartCount = useResource<{ totalItems: number }>(
    actor && !code ? 'cart' : null,
    revision + cartRevision,
    true,
    true,
  );
  const detail = useResource<Listing & { related?: Listing[] }>(
    code
      ? `localtrade/verify/${encodeURIComponent(code)}`
      : selected
        ? `localtrade/catalog/${selected}`
        : null,
    revision,
    false,
  );
  const reviews = useResource<Review[] | { items: Review[] }>(
    !code && selected && detail.data ? `reviews/products/${selected}` : null,
    revision,
    false,
  );
  const lookupSamples = useResource<Catalog>(
    !code ? 'localtrade/catalog?sort=stars' : null,
    0,
    false,
  );
  const listAddress = facets.data ?? { categories: [], provinces: [] };
  const samples = (lookupSamples.data?.items ?? [])
    .filter((item) => item.publicCode)
    .slice(0, 3);
  const PRICE_RANGES: [string, string][] = [
    ['0-100000', tr('Dưới 100.000đ', 'Under 100,000₫')],
    ['100000-200000', tr('100.000đ – 200.000đ', '100,000₫ – 200,000₫')],
    ['200000-500000', tr('200.000đ – 500.000đ', '200,000₫ – 500,000₫')],
    ['500000-', tr('Trên 500.000đ', 'Over 500,000₫')],
  ];
  const STAR_FILTERS: [string, string][] = [
    ['3', tr('Từ 3 sao', '3 stars and up')],
    ['4', tr('Từ 4 sao', '4 stars and up')],
    ['5', tr('5 sao', '5 stars')],
  ];
  const storeCategories = listAddress.categories.filter(
    ({ productCount }) => productCount !== 0,
  );
  const go = (screen: Screen) => {
    setView(screen.view);
    setSelected(screen.selected);
    const url = screenUrl(screen);
    if (!code && url !== window.location.pathname + window.location.search)
      window.history.pushState(null, '', url);
    window.scrollTo(0, 0);
  };
  const choose = (next: View) => {
    if (!PUBLIC_VIEWS.includes(next) && !actor) {
      afterSignIn.current = next;
      setShowSignIn(true);
      return;
    }
    go({ view: next });
  };
  useSessionEnded(() => {
    setActor(null);
    toast(
      tr(
        'Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.',
        'Your session has ended. Please sign in again.',
      ),
      'info',
    );
    if (!PUBLIC_VIEWS.includes(view)) {
      go({ view: 'catalog' });
      setShowSignIn(true);
    }
  });
  const openProducts = (patch: Partial<Filters> = {}) => {
    const next = { ...NO_FILTERS, ...patch };
    setFilters(next);
    setDraftSearch(next.q);
    setMenuOpen(false);
    go({ view: 'products', filters: next });
  };
  const updateFilters = (patch: Partial<Filters>) => {
    const next = { ...filters, page: 1, ...patch };
    setFilters(next);
    window.history.replaceState(null, '', listUrl(next));
  };
  const openList = (patch: Partial<Filters>) => {
    const next = { ...filters, page: 1, ...patch };
    setFilters(next);
    window.history.pushState(null, '', listUrl(next));
  };
  const turnPage = (page: number) => {
    updateFilters({ page });
    document
      .getElementById('product-results')
      ?.scrollIntoView({ block: 'start' });
  };
  const categoryName = (slug: string) =>
    storeCategories.find((item) => slugify(item.name) === slug)?.name;
  const activeFilters: [string, () => void][] = [
    ...(filters.q
      ? ([
          [
            `“${filters.q}”`,
            () => {
              setDraftSearch('');
              updateFilters({ q: '' });
            },
          ],
        ] as [string, () => void][])
      : []),
    ...(filters.category
      ? ([
          [
            categoryName(filters.category) ?? tr('Danh mục', 'Category'),
            () => openList({ category: '' }),
          ],
        ] as [string, () => void][])
      : []),
    ...(filters.province
      ? ([[filters.province, () => updateFilters({ province: '' })]] as [
          string,
          () => void,
        ][])
      : []),
    ...(filters.stars
      ? ([
          [
            STAR_FILTERS.find(([value]) => value === filters.stars)?.[1] ?? '',
            () => updateFilters({ stars: '' }),
          ],
        ] as [string, () => void][])
      : []),
    ...(filters.price
      ? ([
          [
            PRICE_RANGES.find(([value]) => value === filters.price)?.[1] ?? '',
            () => updateFilters({ price: '' }),
          ],
        ] as [string, () => void][])
      : []),
  ];
  const clearFilters = () => {
    setDraftSearch('');
    updateFilters({ q: '', category: '', province: '', stars: '', price: '' });
  };
  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };
  const login = async (tokens: Tokens) => {
    saveTokens(tokens);
    const current = await api<Actor>('localtrade/session');
    setActor(current);
    setShowSignIn(false);
    refresh();
    const next = afterSignIn.current;
    afterSignIn.current = null;
    if (next && (next !== 'seller' || current.seller)) go({ view: next });
  };
  const refreshActor = async () => {
    const tokens = getTokens();
    if (tokens) {
      const renewed = await api<Tokens>(
        'auth/refresh-token',
        'POST',
        { refreshToken: tokens.refreshToken },
        false,
      );
      saveTokens(renewed);
    }
    setActor(await api<Actor>('localtrade/session'));
  };
  const logout = async () => {
    const tokens = getTokens();
    try {
      if (tokens)
        await api('auth/logout', 'POST', { refreshToken: tokens.refreshToken });
    } finally {
      saveTokens(null);
      setActor(null);
      go({ view: 'catalog' });
    }
  };
  const changeLanguage = (next: Language) => {
    setLang(next);
    setApiLanguage(next);
    document.documentElement.lang = next;
    localStorage.setItem('localtrade-language', next);
  };
  const showItem = (item: Listing) =>
    go({
      view: 'catalog',
      selected: item.productId,
      slug: `${slugify(item.product.name)}-${item.productId}`,
    });
  const add = (skuId: number, quantity = 1, then?: () => void) => {
    if (!actor) return setShowSignIn(true);
    if (addingSku) return;
    setAddingSku(skuId);
    void run(async () => {
      await api('cart/items', 'POST', { skuId, quantity });
      toast(tr('Đã thêm vào giỏ hàng.', 'Added to your cart.'));
      setCartRevision((value) => value + 1);
      then?.();
    }).finally(() => setAddingSku(undefined));
  };
  const messageSeller = (sellerId: number) => {
    if (!actor) return setShowSignIn(true);
    void run(async () => {
      const conversation = await api<{ id: number }>('conversations', 'POST', {
        type: 'DIRECT',
        participantIds: [sellerId],
      });
      setThread(conversation.id);
      go({ view: 'chat' });
    });
  };
  const product = detail.data;
  const qrForm = (
    <form
      className="origin-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (qr.trim())
          router.push(
            `/verify/${encodeURIComponent(qr.trim().split('/').filter(Boolean).at(-1) ?? '')}`,
          );
      }}
    >
      <label htmlFor="qr">
        {tr('Mã trên tem sản phẩm', 'Code from the product label')}
      </label>
      <div className="lookup">
        <input
          id="qr"
          value={qr}
          onChange={(event) => setQr(event.target.value)}
          required
          autoComplete="off"
          placeholder={tr('Nhập mã trên tem…', 'Label code…')}
        />
        <button type="submit" aria-label={tr('Tra cứu mã', 'Look up code')}>
          <i className="search-icon" aria-hidden />
        </button>
      </div>
      {samples.length > 0 && (
        <div className="code-hints">
          <span>{tr('Thử mã mẫu:', 'Try a sample:')}</span>
          {samples.map((item) => (
            <button
              key={item.productId}
              type="button"
              title={item.product.name}
              onClick={() => setQr(item.publicCode ?? '')}
            >
              {item.publicCode?.slice(0, 8)}…
            </button>
          ))}
        </div>
      )}
    </form>
  );
  const sample = samples[0];
  const sampleCard = sample?.publicCode ? (
    <figure className="origin-sample">
      <div className="origin-sample-photo">
        {sample.product.images[0] ? (
          <img src={sample.product.images[0]} alt="" loading="lazy" />
        ) : (
          <Image src="/products/lotus-tea.jpg" alt="" fill sizes="280px" />
        )}
        <span className="origin-sample-badge">
          ✓ {tr('Đã xác thực', 'Verified')}
        </span>
      </div>
      <figcaption>
        <small>{tr('Tem mẫu', 'Sample label')}</small>
        <strong>{sample.product.name}</strong>
        <span>
          {sample.province} · {'★'.repeat(sample.stars)}
        </span>
        <button
          type="button"
          onClick={() =>
            router.push(
              `/verify/${encodeURIComponent(sample.publicCode ?? '')}`,
            )
          }
        >
          {tr('Xem kết quả tra cứu', 'See the lookup result')} ↗
        </button>
      </figcaption>
    </figure>
  ) : (
    <div className="origin-art" aria-hidden>
      <Image src="/products/lotus-tea.jpg" alt="" fill sizes="260px" />
    </div>
  );

  return (
    <>
      <header className="header nav market-header">
        <div className="market-top">
          <div className="wrap top-inner">
            <a className="skip" href="#main">
              {tr('Đến nội dung', 'Skip to content')}
            </a>
            <span>
              {tr(
                'Chợ đặc sản theo tỉnh thành',
                'Shop Vietnamese specialties by province',
              )}
            </span>
            <LanguageSelect lang={lang} onChange={changeLanguage} tone="dark" />
          </div>
        </div>
        <div className={`wrap store-masthead${code ? ' compact' : ''}`}>
          <Link href="/" className="brand" onClick={() => choose('catalog')}>
            <span className="store-logo" aria-hidden>
              ✳
            </span>
            <span>
              <b>Local</b>Trade
            </span>
          </Link>
          {!code && (
            <form
              className="store-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                openProducts({ q: draftSearch.trim() });
              }}
            >
              <label className="visually-hidden" htmlFor="store-search">
                {tr('Tìm sản phẩm', 'Search products')}
              </label>
              <input
                id="store-search"
                type="search"
                placeholder={tr(
                  'Tìm trà sen, cà phê, mứt trái cây…',
                  'Search tea, coffee, fruit preserves…',
                )}
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
              />
              <button
                type="submit"
                aria-label={tr('Tìm sản phẩm', 'Search products')}
              >
                <i className="search-icon" aria-hidden />
              </button>
            </form>
          )}
          <div className="store-actions">
            {!code && (
              <>
                <button
                  className="store-account"
                  onClick={() => choose('account')}
                >
                  {actor
                    ? tr('Tài khoản', 'Account')
                    : tr('Đăng nhập', 'Sign in')}
                </button>
                <button className="store-cart" onClick={() => choose('cart')}>
                  <i className="bag-icon" aria-hidden />
                  {tr('Giỏ hàng', 'Cart')}
                  {!!cartCount.data?.totalItems && (
                    <span className="cart-count">
                      {cartCount.data.totalItems}
                    </span>
                  )}
                </button>
              </>
            )}
            {code && (
              <Link className="store-account" href="/">
                {tr('Về cửa hàng', 'Back to shop')}
              </Link>
            )}
          </div>
        </div>
        {!code && (
          <div className="store-menu">
            <div className="wrap store-menu-row">
              <div className="category-dropdown">
                <button
                  className="store-categories"
                  aria-expanded={menuOpen}
                  aria-controls="category-menu"
                  onClick={() => setMenuOpen(!menuOpen)}
                >
                  <i className="menu-icon" aria-hidden />
                  {tr('Danh mục sản phẩm', 'Product categories')}
                  <span className="caret" aria-hidden>
                    ▾
                  </span>
                </button>
                {menuOpen && (
                  <ul className="category-menu" id="category-menu">
                    {[
                      {
                        id: '',
                        name: tr('Tất cả sản phẩm', 'All products'),
                        logo: undefined as string | null | undefined,
                        productCount: facets.data?.categories.reduce(
                          (sum, item) => sum + (item.productCount ?? 0),
                          0,
                        ),
                      },
                      ...storeCategories.map((item) => ({
                        ...item,
                        id: slugify(item.name),
                      })),
                    ].map((item) => (
                      <li key={item.id || 'all'}>
                        <button
                          aria-current={
                            view === 'products' && filters.category === item.id
                              ? 'true'
                              : undefined
                          }
                          onClick={() => openProducts({ category: item.id })}
                        >
                          <span className="category-menu-art" aria-hidden>
                            {item.logo ? <img src={item.logo} alt="" /> : '✳'}
                          </span>
                          <span>{item.name}</span>
                          {item.productCount !== undefined && (
                            <small>{item.productCount}</small>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <nav aria-label={tr('Điều hướng chính', 'Main navigation')}>
                <button
                  aria-current={
                    view === 'catalog' && !selected ? 'page' : undefined
                  }
                  onClick={() => choose('catalog')}
                >
                  {tr('Trang chủ', 'Home')}
                </button>
                <button
                  aria-current={
                    view === 'products' && !selected ? 'page' : undefined
                  }
                  onClick={() => openProducts()}
                >
                  {tr('Sản phẩm', 'Products')}
                </button>
                <button
                  aria-current={view === 'lookup' ? 'page' : undefined}
                  onClick={() => choose('lookup')}
                >
                  {tr('Tra cứu QR', 'QR lookup')}
                </button>
                {actor && (
                  <button onClick={() => choose('orders')}>
                    {tr('Đơn hàng', 'Orders')}
                  </button>
                )}
                {actor && (
                  <button onClick={() => choose('chat')}>
                    {tr('Tin nhắn', 'Messages')}
                  </button>
                )}
                {actor?.seller && (
                  <button onClick={() => choose('seller')}>
                    {tr('Gian hàng', 'My shop')}
                  </button>
                )}
                {actor?.admin && (
                  <button onClick={() => router.push('/admin')}>
                    {tr('Quản trị', 'Admin')}
                  </button>
                )}
              </nav>
            </div>
          </div>
        )}
      </header>
      <main id="main">
        {!code && view === 'catalog' && !selected && (
          <>
            <section className="hero market-hero" data-enter>
              <div className="wrap">
                <div className="market-banner">
                  <div className="market-banner-art" data-visual>
                    <Image
                      src="/home/localtrade-market.png"
                      alt={tr(
                        'Cà phê, trà sen và mứt trái cây',
                        'Vietnamese coffee, lotus tea and fruit preserves',
                      )}
                      fill
                      preload
                      sizes="(max-width: 620px) 100vw, 1520px"
                    />
                  </div>
                  <div className="market-banner-copy">
                    <h1>
                      {tr(
                        'Đặc sản OCOP\nkhắp miền Việt',
                        'OCOP goods from\nacross Vietnam',
                      )}
                    </h1>
                    <p>
                      {tr(
                        'Chọn theo tỉnh thành, xem chủ thể sản xuất và tra cứu tem OCOP trước khi đặt mua.',
                        'Shop by region, meet the producers and check OCOP labels before ordering.',
                      )}
                    </p>
                    <button className="button" onClick={() => openProducts()}>
                      {tr('Khám phá sản phẩm', 'Browse products')}{' '}
                      <span aria-hidden>↗</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
            <section
              className="category-section"
              aria-labelledby="category-title"
              id="danh-muc"
            >
              <div className="wrap">
                <div className="section-title">
                  <h2 id="category-title">
                    {tr('Danh mục đặc sản', 'Shop by category')}
                  </h2>
                </div>
                <div className="category-tiles">
                  <button
                    className="category-tile all-categories"
                    onClick={() => openProducts()}
                  >
                    <span className="category-art" aria-hidden>
                      ✳
                    </span>
                    <strong>{tr('Tất cả sản phẩm', 'All products')}</strong>
                  </button>
                  {storeCategories.map((item) => (
                    <button
                      className="category-tile"
                      key={item.id}
                      onClick={() =>
                        openProducts({ category: slugify(item.name) })
                      }
                    >
                      <span className="category-art" aria-hidden>
                        {item.logo ? (
                          <img alt="" src={item.logo} loading="lazy" />
                        ) : (
                          item.name.slice(0, 1)
                        )}
                      </span>
                      <strong>{item.name}</strong>
                    </button>
                  ))}
                </div>
              </div>
            </section>
            <section className="catalog-section" id="san-pham">
              <div className="wrap market-shelf">
                <aside className="market-origin">
                  <div className="origin-symbol" aria-hidden>
                    ✳
                  </div>
                  <h2>{tr('Tra cứu tem OCOP', 'Check an OCOP label')}</h2>
                  <p>
                    {tr(
                      'Xem chủ thể sản xuất, tỉnh thành và trạng thái xác thực.',
                      'Check the producer, province and verification status.',
                    )}
                  </p>
                  {qrForm}
                  <ol className="origin-steps">
                    <li>
                      {tr(
                        'Tìm tem QR trên bao bì sản phẩm',
                        'Find the QR label on the package',
                      )}
                    </li>
                    <li>
                      {tr(
                        'Quét mã hoặc nhập mã in dưới tem',
                        'Scan it or type the printed code',
                      )}
                    </li>
                    <li>
                      {tr(
                        'Đối chiếu chủ thể, tỉnh thành và hạng sao',
                        'Compare the producer, province and rating',
                      )}
                    </li>
                  </ol>
                  <dl className="origin-stars">
                    <div>
                      <dt>3 ★</dt>
                      <dd>
                        {tr(
                          'Đạt chuẩn, có thể nâng lên 4 sao',
                          'Meets the standard, can reach 4 stars',
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>4 ★</dt>
                      <dd>
                        {tr(
                          'Đạt chuẩn, có thể nâng lên 5 sao',
                          'Meets the standard, can reach 5 stars',
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>5 ★</dt>
                      <dd>
                        {tr(
                          'Đạt chuẩn, cạnh tranh quốc tế',
                          'Meets the standard, competes internationally',
                        )}
                      </dd>
                    </div>
                  </dl>
                  {sampleCard}
                </aside>
                <div className="market-list">
                  <div className="section-title">
                    <h2>{tr('Sản phẩm mới', 'New arrivals')}</h2>
                    <button className="see-all" onClick={() => openProducts()}>
                      {tr('Xem tất cả', 'View all')}{' '}
                      {catalog.data ? `(${catalog.data.total})` : ''} ›
                    </button>
                  </div>
                  {catalog.error && (
                    <p role="alert" className="status error">
                      {catalog.error}
                    </p>
                  )}
                  {catalog.loading && !catalog.data && (
                    <p role="status">
                      {tr('Đang tải sản phẩm…', 'Loading products…')}
                    </p>
                  )}
                  <ProductGrid
                    items={(catalog.data?.items ?? []).slice(0, 8)}
                    choose={showItem}
                    add={add}
                    adding={addingSku}
                    language={lang}
                  />
                  <div className="shelf-more">
                    <button
                      className="secondary"
                      onClick={() => openProducts()}
                    >
                      {tr(
                        'Xem tất cả sản phẩm OCOP',
                        'Browse every OCOP product',
                      )}{' '}
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
        {!code && view === 'products' && !selected && (
          <section className="wrap section products-page">
            <nav
              className="breadcrumb"
              aria-label={tr('Đường dẫn', 'Breadcrumb')}
            >
              <button onClick={() => choose('catalog')}>
                {tr('Trang chủ', 'Home')}
              </button>
              <span aria-hidden>›</span>
              {filters.category ? (
                <>
                  <button onClick={() => openList({ category: '' })}>
                    {tr('Sản phẩm', 'Products')}
                  </button>
                  <span aria-hidden>›</span>
                  <span aria-current="page">
                    {categoryName(filters.category)}
                  </span>
                </>
              ) : (
                <span aria-current="page">
                  {tr('Tất cả sản phẩm', 'All products')}
                </span>
              )}
            </nav>
            <div className="products-layout">
              <aside
                className="filter-panel"
                aria-label={tr('Bộ lọc sản phẩm', 'Product filters')}
              >
                <div className="filter-panel-head">
                  <h2>{tr('Bộ lọc', 'Filters')}</h2>
                  {activeFilters.length > 0 && (
                    <button
                      type="button"
                      className="clear-filters"
                      onClick={clearFilters}
                    >
                      {tr('Xóa tất cả', 'Clear all')}
                    </button>
                  )}
                </div>
                <details className="filter-group" open>
                  <summary>{tr('Danh mục', 'Category')}</summary>
                  <ul className="filter-options">
                    {[
                      [
                        '',
                        tr('Tất cả sản phẩm', 'All products'),
                        facets.data?.categories.reduce(
                          (sum, item) => sum + (item.productCount ?? 0),
                          0,
                        ),
                      ] as const,
                      ...storeCategories.map(
                        (item) =>
                          [
                            slugify(item.name),
                            item.name,
                            item.productCount,
                          ] as const,
                      ),
                    ].map(([id, name, count]) => (
                      <li key={id || 'all'}>
                        <button
                          type="button"
                          aria-pressed={filters.category === id}
                          onClick={() => openList({ category: id })}
                        >
                          <i aria-hidden />
                          <span>{name}</span>
                          {count !== undefined && <small>{count}</small>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
                <details className="filter-group" open>
                  <summary>{tr('Tỉnh/thành', 'Province')}</summary>
                  <ul className="filter-options">
                    {[
                      ['', tr('Tất cả tỉnh/thành', 'All provinces')],
                      ...listAddress.provinces.map((item) => [item, item]),
                    ].map(([value, label]) => (
                      <li key={value || 'all'}>
                        <button
                          type="button"
                          aria-pressed={filters.province === value}
                          onClick={() => updateFilters({ province: value })}
                        >
                          <i aria-hidden />
                          <span>{label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
                <details className="filter-group" open>
                  <summary>{tr('Hạng OCOP', 'OCOP rating')}</summary>
                  <ul className="filter-options">
                    {[
                      ['', tr('Mọi hạng sao', 'Any rating')],
                      ...STAR_FILTERS,
                    ].map(([value, label]) => (
                      <li key={value || 'all'}>
                        <button
                          type="button"
                          aria-pressed={filters.stars === value}
                          onClick={() => updateFilters({ stars: value })}
                        >
                          <i aria-hidden />
                          <span>{label}</span>
                          {value && (
                            <span className="option-stars" aria-hidden>
                              {'★'.repeat(Number(value))}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
                <details className="filter-group" open>
                  <summary>{tr('Khoảng giá', 'Price')}</summary>
                  <ul className="filter-options">
                    {[
                      ['', tr('Mọi mức giá', 'Any price')],
                      ...PRICE_RANGES,
                    ].map(([value, label]) => (
                      <li key={value || 'all'}>
                        <button
                          type="button"
                          aria-pressed={filters.price === value}
                          onClick={() => updateFilters({ price: value })}
                        >
                          <i aria-hidden />
                          <span>{label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              </aside>
              <div className="products-main" id="product-results">
                <header className="products-head">
                  <h1>
                    {filters.q
                      ? tr(
                          `Kết quả cho “${filters.q}”`,
                          `Results for “${filters.q}”`,
                        )
                      : (categoryName(filters.category) ??
                        tr('Tất cả sản phẩm', 'All products'))}
                  </h1>
                  <span>
                    {catalog.data?.total ?? 0} {tr('sản phẩm', 'products')}
                  </span>
                </header>
                <form
                  className="products-search"
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    updateFilters({ q: draftSearch.trim() });
                  }}
                >
                  <label className="visually-hidden" htmlFor="products-search">
                    {tr('Tìm trong danh sách', 'Search this list')}
                  </label>
                  <input
                    id="products-search"
                    type="search"
                    value={draftSearch}
                    onChange={(event) => setDraftSearch(event.target.value)}
                    placeholder={tr(
                      'Tìm theo tên sản phẩm…',
                      'Search by product name…',
                    )}
                  />
                  <button className="button">{tr('Tìm', 'Search')}</button>
                </form>
                <div className="catalog-bar">
                  <div className="active-filters" aria-live="polite">
                    {activeFilters.length ? (
                      <>
                        {activeFilters.map(([label, remove]) => (
                          <button
                            key={label}
                            type="button"
                            className="filter-tag"
                            onClick={remove}
                            aria-label={tr(
                              `Bỏ lọc ${label}`,
                              `Remove filter ${label}`,
                            )}
                          >
                            {label} <span aria-hidden>×</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          className="clear-filters"
                          onClick={clearFilters}
                        >
                          {tr('Xóa tất cả', 'Clear all')}
                        </button>
                      </>
                    ) : (
                      <span className="muted">
                        {tr(
                          'Đang xem tất cả sản phẩm OCOP đã xác thực',
                          'Showing every verified OCOP product',
                        )}
                      </span>
                    )}
                  </div>
                  <label className="sort-select">
                    {tr('Sắp xếp', 'Sort by')}
                    <select
                      value={filters.sort}
                      onChange={(event) =>
                        updateFilters({ sort: event.target.value })
                      }
                    >
                      <option value="newest">{tr('Mới nhất', 'Newest')}</option>
                      <option value="price-asc">
                        {tr('Giá thấp → cao', 'Price: low to high')}
                      </option>
                      <option value="price-desc">
                        {tr('Giá cao → thấp', 'Price: high to low')}
                      </option>
                      <option value="stars">
                        {tr('Hạng sao cao nhất', 'Highest rating')}
                      </option>
                      <option value="name">
                        {tr('Tên A → Z', 'Name A → Z')}
                      </option>
                    </select>
                  </label>
                </div>
                {catalog.error && (
                  <p role="alert" className="status error">
                    {catalog.error}
                  </p>
                )}
                {catalog.loading && !catalog.data && (
                  <p role="status">
                    {tr('Đang tải sản phẩm…', 'Loading products…')}
                  </p>
                )}
                {unknownCategory && (
                  <div className="empty">
                    <p>
                      {tr(
                        'Không tìm thấy danh mục này.',
                        'This category does not exist.',
                      )}
                    </p>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => openProducts()}
                    >
                      {tr('Xem tất cả sản phẩm', 'See all products')}
                    </button>
                  </div>
                )}
                {!unknownCategory &&
                  !catalog.loading &&
                  catalog.data &&
                  catalog.data.items.length === 0 && (
                    <div className="empty">
                      <p>
                        {tr(
                          'Không có sản phẩm phù hợp với bộ lọc.',
                          'No products match these filters.',
                        )}
                      </p>
                      {activeFilters.length > 0 && (
                        <button
                          type="button"
                          className="secondary"
                          onClick={clearFilters}
                        >
                          {tr('Xóa bộ lọc', 'Clear filters')}
                        </button>
                      )}
                    </div>
                  )}
                <ProductGrid
                  items={catalog.data?.items ?? []}
                  choose={showItem}
                  add={add}
                  adding={addingSku}
                  language={lang}
                  busy={catalog.loading}
                />
                {catalog.data && catalog.data.total > catalog.data.pageSize && (
                  <nav className="pager" aria-label={tr('Phân trang', 'Pages')}>
                    <button
                      className="secondary"
                      disabled={filters.page === 1}
                      onClick={() => turnPage(filters.page - 1)}
                    >
                      ‹ {tr('Trước', 'Previous')}
                    </button>
                    {Array.from(
                      {
                        length: Math.ceil(
                          catalog.data.total / catalog.data.pageSize,
                        ),
                      },
                      (_, index) => index + 1,
                    ).map((number) => (
                      <button
                        key={number}
                        className={
                          number === filters.page ? 'button' : 'secondary'
                        }
                        aria-current={
                          number === filters.page ? 'page' : undefined
                        }
                        onClick={() => turnPage(number)}
                      >
                        {number}
                      </button>
                    ))}
                    <button
                      className="secondary"
                      disabled={
                        filters.page * catalog.data.pageSize >=
                        catalog.data.total
                      }
                      onClick={() => turnPage(filters.page + 1)}
                    >
                      {tr('Sau', 'Next')} ›
                    </button>
                  </nav>
                )}
              </div>
            </div>
          </section>
        )}
        {!code && view === 'lookup' && (
          <>
            <section className="lookup-hero">
              <div className="wrap lookup-hero-inner">
                <div className="lookup-copy">
                  <span className="lookup-eyebrow">
                    ▦ {tr('Truy xuất nguồn gốc', 'Traceability')}
                  </span>
                  <h1>{tr('Tra cứu tem OCOP', 'Check an OCOP label')}</h1>
                  <p>
                    {tr(
                      'Quét mã QR trên bao bì hoặc nhập mã in dưới tem để xem chủ thể sản xuất, tỉnh thành và hạng sao đã được LocalTrade kiểm duyệt.',
                      'Scan the QR code on the package or type the code printed under it to see the producer, province and star rating reviewed by LocalTrade.',
                    )}
                  </p>
                  {qrForm}
                </div>
                {sampleCard}
              </div>
            </section>
            <section className="wrap lookup-info" aria-labelledby="lookup-how">
              <h2 id="lookup-how">{tr('Cách tra cứu', 'How it works')}</h2>
              <ol className="lookup-steps">
                <li>
                  <span aria-hidden>▦</span>
                  <strong>{tr('Quét mã QR', 'Scan the QR code')}</strong>
                  <p>
                    {tr(
                      'Dùng camera điện thoại quét mã trên tem, trang kết quả sẽ tự mở.',
                      'Point your phone camera at the label; the result page opens by itself.',
                    )}
                  </p>
                </li>
                <li>
                  <span aria-hidden>⌨</span>
                  <strong>{tr('Hoặc nhập mã', 'Or type the code')}</strong>
                  <p>
                    {tr(
                      'Nhập mã in dưới tem, hoặc dán đường dẫn đã mở khi quét, vào ô tra cứu.',
                      'Type the code printed under the label, or paste the link the QR opened.',
                    )}
                  </p>
                </li>
                <li>
                  <span aria-hidden>✓</span>
                  <strong>
                    {tr('Đối chiếu thông tin', 'Compare the details')}
                  </strong>
                  <p>
                    {tr(
                      'So chủ thể, tỉnh thành và hạng sao với bao bì. Không khớp thì đừng mua.',
                      'Match the producer, province and stars with the package. If they differ, do not buy.',
                    )}
                  </p>
                </li>
              </ol>
              <h2>{tr('Ý nghĩa hạng sao OCOP', 'What OCOP stars mean')}</h2>
              <dl className="lookup-stars">
                <div>
                  <dt>★★★</dt>
                  <dd>
                    <strong>{tr('3 sao', '3 stars')}</strong>
                    {tr(
                      'Đạt tiêu chuẩn, có thể nâng cấp.',
                      'Meets the standard and can be upgraded.',
                    )}
                  </dd>
                </div>
                <div>
                  <dt>★★★★</dt>
                  <dd>
                    <strong>{tr('4 sao', '4 stars')}</strong>
                    {tr(
                      'Đạt tiêu chuẩn cấp tỉnh, có thể nâng lên 5 sao.',
                      'Meets the provincial standard; can reach 5 stars.',
                    )}
                  </dd>
                </div>
                <div>
                  <dt>★★★★★</dt>
                  <dd>
                    <strong>{tr('5 sao', '5 stars')}</strong>
                    {tr(
                      'Đạt tiêu chuẩn quốc gia, đặc trưng của Việt Nam.',
                      'Meets the national standard; a signature Vietnamese product.',
                    )}
                  </dd>
                </div>
              </dl>
            </section>
            {(lookupSamples.data?.items.length ?? 0) > 0 && (
              <section
                className="wrap lookup-recent"
                aria-labelledby="lookup-recent"
              >
                <div className="section-title">
                  <h2 id="lookup-recent">
                    {tr('Sản phẩm OCOP đã xác thực', 'Verified OCOP products')}
                  </h2>
                  <button
                    className="see-all"
                    onClick={() => openProducts({ sort: 'stars' })}
                  >
                    {tr('Xem tất cả', 'See all')} ›
                  </button>
                </div>
                <ProductGrid
                  items={(lookupSamples.data?.items ?? []).slice(0, 4)}
                  choose={showItem}
                  add={add}
                  adding={addingSku}
                  language={lang}
                />
              </section>
            )}
          </>
        )}
        {(code || selected) && (
          <section className="wrap section product-section">
            {detail.loading && !product && (
              <p role="status">
                {tr('Đang kiểm tra sản phẩm…', 'Checking product…')}
              </p>
            )}
            {detail.error && code && (
              <div className="verify-warning" role="alert">
                <span className="verify-warning-icon" aria-hidden>
                  !
                </span>
                <div>
                  <h2>
                    {tr(
                      'Không xác thực được tem này',
                      'This label could not be verified',
                    )}
                  </h2>
                  <p>
                    {tr('Mã', 'Code')} <code>{code}</code>{' '}
                    {tr(
                      'không có trong danh sách sản phẩm OCOP đã được LocalTrade kiểm duyệt. Tem có thể bị in sai, đã bị gỡ hoặc là hàng giả — hãy cân nhắc trước khi mua.',
                      'is not on LocalTrade’s list of reviewed OCOP products. The label may be misprinted, withdrawn or counterfeit — think twice before buying.',
                    )}
                  </p>
                  <div className="verify-warning-actions">
                    <Link className="button" href="/lookup">
                      {tr('Nhập lại mã', 'Try another code')}
                    </Link>
                    <Link className="button secondary" href="/products">
                      {tr(
                        'Xem sản phẩm đã xác thực',
                        'Browse verified products',
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            )}
            {detail.error && !code && (
              <div className="empty">
                <p role="alert">{detail.error}</p>
                <button
                  className="secondary"
                  onClick={() => go({ view: 'products', filters })}
                >
                  {tr('Quay lại danh sách', 'Back to products')}
                </button>
              </div>
            )}
            {product && (
              <>
                <ProductPage
                  key={product.productId}
                  item={product}
                  lang={lang}
                  verifying={Boolean(code)}
                  reviews={list(reviews.data)}
                  reviewsLoading={reviews.loading}
                  canMessage={actor?.id !== product.product.createdById}
                  adding={addingSku}
                  onAdd={(skuId, quantity) => add(skuId, quantity)}
                  onBuy={(skuId, quantity) =>
                    add(skuId, quantity, () => choose('cart'))
                  }
                  onMessage={() => messageSeller(product.product.createdById)}
                  onHome={() => choose('catalog')}
                  onProducts={() => go({ view: 'products', filters })}
                  onCategory={(category) => openProducts({ category })}
                />
                {!code && (product.related?.length ?? 0) > 0 && (
                  <section className="pd-related">
                    <h2>{tr('Sản phẩm liên quan', 'Related products')}</h2>
                    <ProductGrid
                      items={product.related ?? []}
                      choose={showItem}
                      add={add}
                      adding={addingSku}
                      language={lang}
                    />
                  </section>
                )}
              </>
            )}
          </section>
        )}
        {!code && actor && !selected && !PUBLIC_VIEWS.includes(view) && (
          <section className="wrap section workspace">
            {view === 'account' && (
              <Account
                actor={actor}
                lang={lang}
                onLogout={() => run(logout)}
                openAddresses={() => choose('addresses')}
                refreshActor={refreshActor}
              />
            )}
            {view === 'addresses' && <Addresses lang={lang} />}
            {view === 'cart' && (
              <Cart
                lang={lang}
                revision={revision}
                onChange={refresh}
                orderPlaced={() => choose('orders')}
              />
            )}
            {view === 'orders' && (
              <Orders
                lang={lang}
                onReorder={() => {
                  refresh();
                  choose('cart');
                }}
              />
            )}
            {view === 'chat' && (
              <Chat lang={lang} actorId={actor.id} initial={thread} />
            )}
            {view === 'seller' && (
              <BackOffice
                admin={false}
                lang={lang}
                facets={listAddress}
                refreshFacets={refresh}
              />
            )}
          </section>
        )}
      </main>
      <footer className="closing">
        {!code && (
          <ul className="wrap store-promises">
            <li>
              <span aria-hidden>✓</span>
              <div>
                <strong>
                  {tr('Sản phẩm OCOP xác thực', 'Verified OCOP goods')}
                </strong>
                <small>
                  {tr(
                    'Hồ sơ được quản trị viên kiểm duyệt',
                    'Every listing is reviewed by an admin',
                  )}
                </small>
              </div>
            </li>
            <li>
              <span aria-hidden>▦</span>
              <div>
                <strong>{tr('Tra cứu bằng mã QR', 'QR traceability')}</strong>
                <small>
                  {tr(
                    'Xem chủ thể và tỉnh thành sản xuất',
                    'See the producer and province',
                  )}
                </small>
              </div>
            </li>
            <li>
              <span aria-hidden>₫</span>
              <div>
                <strong>
                  {tr('Chuyển khoản tự động', 'Automatic bank transfer')}
                </strong>
                <small>
                  {tr(
                    'Xác nhận thanh toán qua SePay',
                    'Payments confirmed via SePay',
                  )}
                </small>
              </div>
            </li>
            <li>
              <span aria-hidden>✉</span>
              <div>
                <strong>
                  {tr('Nhắn tin với người bán', 'Chat with sellers')}
                </strong>
                <small>
                  {tr('Hỏi trực tiếp trước khi mua', 'Ask before you buy')}
                </small>
              </div>
            </li>
          </ul>
        )}
        <div className="footer-main">
          <div className="wrap footer-columns">
            <div>
              <Link className="brand" href="/">
                <span className="store-logo" aria-hidden>
                  ✳
                </span>
                <span>
                  <b>Local</b>Trade
                </span>
              </Link>
              <p>
                {tr(
                  'Chợ đặc sản OCOP theo tỉnh thành: chọn sản phẩm, xem nguồn gốc và đặt mua trực tuyến.',
                  'A marketplace for OCOP specialties by province: browse, check the origin and order online.',
                )}
              </p>
            </div>
            {!code && (
              <nav aria-label={tr('Mua sắm', 'Shopping')}>
                <h2>{tr('Mua sắm', 'Shopping')}</h2>
                <button onClick={() => openProducts()}>
                  {tr('Danh mục', 'Categories')}
                </button>
                <button onClick={() => openProducts()}>
                  {tr('Sản phẩm OCOP', 'OCOP products')}
                </button>
                <button onClick={() => choose('cart')}>
                  {tr('Giỏ hàng', 'Cart')}
                </button>
              </nav>
            )}
            {!code && (
              <nav aria-label={tr('Hỗ trợ', 'Support')}>
                <h2>{tr('Hỗ trợ', 'Support')}</h2>
                <button onClick={() => choose('lookup')}>
                  {tr('Tra cứu tem OCOP', 'Check an OCOP label')}
                </button>
                <button onClick={() => choose('account')}>
                  {tr('Tài khoản của tôi', 'My account')}
                </button>
                <a href="/products/credits.txt">
                  {tr('Nguồn ảnh minh họa', 'Photo credits')}
                </a>
              </nav>
            )}
          </div>
        </div>
        <p className="copyright">
          © {new Date().getFullYear()} LocalTrade ·{' '}
          {tr('Đặc sản OCOP Việt Nam', 'Vietnamese OCOP specialties')}
        </p>
      </footer>
      {showSignIn && (
        <SignIn
          lang={lang}
          close={() => {
            afterSignIn.current = null;
            setShowSignIn(false);
          }}
          login={login}
        />
      )}
    </>
  );
}

function ProductImage({ item }: { item: Listing }) {
  const image = item.product.images[0];
  return (
    <div className="product-visual">
      {image ? (
        <img src={image} alt={item.product.name} loading="lazy" />
      ) : (
        <div className="origin-visual" aria-hidden="true">
          <span>✳</span>
          <small>{item.province}</small>
        </div>
      )}
    </div>
  );
}

function ProductGrid({
  items,
  choose,
  add,
  adding,
  language,
  busy = false,
}: {
  items: Listing[];
  choose: (item: Listing) => void;
  add: (skuId: number) => void;
  adding?: number;
  language: Language;
  busy?: boolean;
}) {
  return (
    <div className="products" aria-busy={busy}>
      {items.map((item) => {
        const inStock = item.product.skus.find(({ stock }) => stock > 0);
        return (
          <article className="product-card" key={item.productId}>
            <button className="product-open" onClick={() => choose(item)}>
              <ProductImage item={item} />
              <span className="product-meta">
                {item.province} <span>{item.stars} ★</span>
              </span>
              <strong>{item.product.name}</strong>
              <span className="price">{money(item.product.basePrice)}</span>
            </button>
            <button
              className="quick-add"
              disabled={!inStock || Boolean(adding)}
              onClick={() => inStock && add(inStock.id)}
            >
              {!inStock
                ? translate(language, 'Hết hàng', 'Out of stock')
                : inStock.id === adding
                  ? translate(language, 'Đang thêm…', 'Adding…')
                  : translate(language, 'Thêm vào giỏ', 'Add to cart')}
            </button>
          </article>
        );
      })}
    </div>
  );
}
