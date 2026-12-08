'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import {
  api,
  getTokens,
  saveTokens,
  setApiLanguage,
  translate,
  useResource,
  useSessionEnded,
  type Actor,
  type Facets,
  type Language,
  type Listing,
  type Tokens,
} from '../api-client';
import { BackOffice } from '../back-office';
import { SignIn } from '../customer';
import {
  ADMIN_SECTIONS,
  DETAIL_SLUGS,
  isAdminSlug,
  slugFor,
  type AdminSlug,
} from './sections';
import { toast } from '../toast';
import { LanguageSelect } from '../language-select';
import { SettingsPanel } from './settings-panel';

const NAV: { slug: AdminSlug; icon: string; vi: string; en: string }[] = [
  { slug: '', icon: '▦', vi: 'Tổng quan', en: 'Overview' },
  {
    slug: 'kiem-duyet',
    icon: '✓',
    vi: 'Kiểm duyệt OCOP',
    en: 'OCOP moderation',
  },
  { slug: 'don-hang', icon: '▤', vi: 'Đơn hàng', en: 'Orders' },
  { slug: 'nguoi-dung', icon: '◉', vi: 'Người dùng', en: 'Users' },
  { slug: 'danh-muc', icon: '☰', vi: 'Danh mục', en: 'Categories' },
  { slug: 'cai-dat', icon: '⚙', vi: 'Cài đặt', en: 'Settings' },
];

type Session =
  | { state: 'checking' }
  | { state: 'signed-out' }
  | { state: 'offline' }
  | { state: 'ready'; actor: Actor };

function parsePath(
  pathname: string,
): { slug: AdminSlug; detail?: number } | null {
  const [slug = '', id, ...rest] = pathname
    .replace(/^\/admin\/?/, '')
    .split('/')
    .filter(Boolean);
  if (rest.length || !isAdminSlug(slug)) return null;
  if (id === undefined) return { slug };
  return DETAIL_SLUGS.has(slug) && /^\d{1,9}$/.test(id)
    ? { slug, detail: Number(id) }
    : null;
}

export function AdminConsole() {
  const router = useRouter();
  const route = parsePath(usePathname());
  const slug = route?.slug ?? '';
  const detail = route?.detail;
  const [lang, setLang] = useState<Language>('vi');
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [session, setSession] = useState<Session>({ state: 'checking' });
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((value) => value + 1);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (localStorage.getItem('localtrade-language') === 'en') {
      setApiLanguage('en');
      document.documentElement.lang = 'en';
      queueMicrotask(() => setLang('en'));
    }
    if (!getTokens()) {
      queueMicrotask(() => setSession({ state: 'signed-out' }));
      return;
    }
    let alive = true;
    api<Actor>('localtrade/session')
      .then((actor) => {
        if (alive) setSession({ state: 'ready', actor });
      })
      .catch(() => {
        if (alive)
          setSession({ state: getTokens() ? 'offline' : 'signed-out' });
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  useSessionEnded(() => {
    setSession({ state: 'signed-out' });
    toast(
      t(
        'Phiên quản trị đã kết thúc. Vui lòng đăng nhập lại.',
        'Your admin session has ended. Please sign in again.',
      ),
      'info',
    );
  });

  const isAdmin = session.state === 'ready' && session.actor.admin;
  const facets = useResource<Facets>(
    isAdmin ? 'localtrade/facets' : null,
    revision,
    false,
  );
  const queue = useResource<Listing[]>(
    isAdmin ? 'localtrade/admin/reviews' : null,
    revision,
  );
  const pending = (queue.data ?? []).filter(
    ({ status }) => status === 'PENDING',
  ).length;

  const changeLanguage = (next: Language) => {
    setLang(next);
    setApiLanguage(next);
    document.documentElement.lang = next;
    localStorage.setItem('localtrade-language', next);
  };
  const login = async (tokens: Tokens) => {
    saveTokens(tokens);
    setSession({
      state: 'ready',
      actor: await api<Actor>('localtrade/session'),
    });
  };
  const logout = async () => {
    const tokens = getTokens();
    try {
      if (tokens)
        await api('auth/logout', 'POST', { refreshToken: tokens.refreshToken });
    } finally {
      saveTokens(null);
      router.push('/');
    }
  };

  if (!route) return null;
  if (session.state === 'checking') {
    return (
      <main className="admin-gate">
        <p role="status">
          {t('Đang kiểm tra phiên đăng nhập…', 'Checking your session…')}
        </p>
      </main>
    );
  }
  if (session.state === 'offline') {
    return (
      <main className="admin-gate">
        <h1>{t('Không kết nối được máy chủ', 'Cannot reach the server')}</h1>
        <p>
          {t(
            'Phiên đăng nhập vẫn được giữ. Kiểm tra máy chủ rồi thử lại.',
            'You are still signed in. Check the server and try again.',
          )}
        </p>
        <button
          className="button"
          onClick={() => {
            setSession({ state: 'checking' });
            setAttempt((value) => value + 1);
          }}
        >
          {t('Thử lại', 'Try again')}
        </button>
      </main>
    );
  }
  if (session.state === 'signed-out') {
    return (
      <main className="admin-gate">
        <p>
          {t(
            'Đăng nhập bằng tài khoản quản trị để vào trang quản trị.',
            'Sign in with an administrator account to continue.',
          )}
        </p>
        <SignIn lang={lang} close={() => router.push('/')} login={login} />
      </main>
    );
  }
  if (!session.actor.admin) {
    return (
      <main className="admin-gate">
        <h1>{t('Không có quyền truy cập', 'Access denied')}</h1>
        <p>
          {t(
            'Tài khoản này không phải quản trị viên.',
            'This account is not an administrator.',
          )}
        </p>
        <div className="actions">
          <Link className="button" href="/">
            {t('Về cửa hàng', 'Back to shop')}
          </Link>
          <button className="secondary" onClick={() => void logout()}>
            {t('Đăng xuất', 'Sign out')}
          </button>
        </div>
      </main>
    );
  }

  const current = NAV.find((item) => item.slug === slug) ?? NAV[0];
  const section = ADMIN_SECTIONS[slug];
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="brand">
          <span className="store-logo" aria-hidden>
            ✳
          </span>
          <span>
            <b>Local</b>Trade
          </span>
        </Link>
        <span className="admin-badge">{t('Quản trị', 'Admin')}</span>
        <nav aria-label={t('Menu quản trị', 'Admin menu')}>
          {NAV.map((item) => (
            <Link
              key={item.slug}
              href={item.slug ? `/admin/${item.slug}` : '/admin'}
              aria-current={item.slug === slug ? 'page' : undefined}
            >
              <span className="admin-icon" aria-hidden>
                {item.icon}
              </span>
              {t(item.vi, item.en)}
              {item.slug === 'kiem-duyet' && pending > 0 && (
                <span
                  className="admin-count"
                  aria-label={t(
                    `${pending} hồ sơ chờ duyệt`,
                    `${pending} pending`,
                  )}
                >
                  {pending}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <Link className="admin-back" href="/">
          ← {t('Về cửa hàng', 'Back to shop')}
        </Link>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <h1>{t(current.vi, current.en)}</h1>
          <div className="actions">
            <LanguageSelect lang={lang} onChange={changeLanguage} />
            <button className="secondary small" onClick={() => void logout()}>
              {t('Đăng xuất', 'Sign out')}
            </button>
          </div>
        </header>
        <main id="main" className="admin-content workspace">
          {section === 'settings' ? (
            <SettingsPanel lang={lang} />
          ) : (
            <BackOffice
              key={slug}
              admin
              section={section}
              lang={lang}
              detail={detail}
              openDetail={(tab, id) => {
                const target = slugFor(tab);
                router.push(
                  `/admin${target ? `/${target}` : ''}${id === undefined ? '' : `/${id}`}`,
                );
              }}
              facets={facets.data ?? { categories: [], provinces: [] }}
              refreshFacets={refresh}
            />
          )}
        </main>
      </div>
    </div>
  );
}
